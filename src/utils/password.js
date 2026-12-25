'use strict';

/**
 * bcrypt outside the main thread. One check takes about a third of a second of pure calculation; done
 * in the main thread, fifty people signing in at nine o'clock would stop the API for everybody. A few
 * threads work through the checks in the order they came in, while all other requests go on.
 */
const os = require('os');
const path = require('path');
const { Worker } = require('worker_threads');
const bcrypt = require('bcryptjs');
const logger = require('../config/logger');

const SIZE = Math.min(4, Math.max(1, os.cpus().length - 1));
const FILE = path.join(__dirname, 'password.worker.js');
const threads = []; // { worker, job }
const queue = [];
let lastId = 0;

function next(thread) {
  thread.job = queue.shift();
  if (thread.job) {
    thread.worker.ref(); // the process waits for a running check, but not for an idle thread
    thread.worker.postMessage({ id: thread.job.id, method: thread.job.method, args: thread.job.args });
  } else thread.worker.unref();
}

/** Without a thread the check still works, only slower for the others. */
const here = (job) => bcrypt[job.method.replace('Sync', '')](...job.args).then(job.resolve, job.reject);

/** The thread is gone: do its job here, and start a new thread with the next check. */
function lost(thread, reason) {
  const at = threads.indexOf(thread);
  if (at < 0) return;
  threads.splice(at, 1);
  logger.warn('Password thread stopped', { reason });
  const jobs = [thread.job, ...(threads.length ? [] : queue.splice(0))].filter(Boolean);
  jobs.forEach(here);
}

function open() {
  const thread = { worker: new Worker(FILE), job: null };
  thread.worker.on('message', ({ id, result, error }) => {
    const { job } = thread;
    if (job?.id !== id) return;
    if (error) job.reject(new Error(error));
    else job.resolve(result);
    next(thread);
  });
  thread.worker.on('error', (e) => lost(thread, e.message));
  thread.worker.on('exit', (code) => lost(thread, `exit ${code}`));
  threads.push(thread);
  return thread;
}

function run(method, ...args) {
  return new Promise((resolve, reject) => {
    queue.push({ id: (lastId += 1), method, args, resolve, reject });
    let idle = threads.find((t) => !t.job);
    try {
      if (!idle && threads.length < SIZE) idle = open();
    } catch (e) {
      logger.warn('Password thread not available', { reason: e.message });
      if (!threads.length) for (const j of queue.splice(0)) here(j);
    }
    if (idle) next(idle);
  });
}

module.exports = {
  hash: (plain, rounds) => run('hashSync', plain, rounds),
  compare: (plain, hash) => run('compareSync', plain, hash),
  _threads: threads,
};
