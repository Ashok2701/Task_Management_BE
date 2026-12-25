'use strict';

// Runs in a thread of its own, see password.js
const { parentPort } = require('worker_threads');
const bcrypt = require('bcryptjs');

parentPort.on('message', ({ id, method, args }) => {
  try {
    parentPort.postMessage({ id, result: bcrypt[method](...args) });
  } catch (e) {
    parentPort.postMessage({ id, error: e.message });
  }
});
