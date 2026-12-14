'use strict';

const prisma = require('../config/prisma');

/**
 * Runs `fn` in a transaction with the acting employee exposed to database
 * triggers via the `tema_nexus.actor_employee_id` setting – the existing
 * trg_tasks_status_history trigger records it as `changed_by`.
 *
 * Side effects registered with `tx.afterCommit(fn)` (e.g. email/WhatsApp
 * delivery) run only once the transaction has committed.
 */
async function withActor(user, fn) {
  const after = [];
  const result = await prisma.$transaction(async (tx) => {
    if (user?.id) await tx.$executeRaw`SELECT set_config('tema_nexus.actor_employee_id', ${user.id}, true)`;
    tx.afterCommit = (cb) => after.push(cb);
    return fn(tx);
  });
  for (const cb of after) {
    Promise.resolve()
      .then(cb)
      .catch(() => {});
  }
  return result;
}

module.exports = { withActor };
