import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { TaskStore, TASK_STATUSES } from '@shibrew/todo-core';
import { createProgram } from '../src/cli.js';

test('CLI creates, filters, moves, and deletes persisted tasks', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'todo-cli-'));
  t.after(() => rm(directory, { recursive: true, force: true }));

  const store = new TaskStore({ filePath: join(directory, 'tasks.json') });
  const output = [];
  const run = async (...args) => {
    const program = createProgram({ store, writeLine: (line) => output.push(line) });
    await program.parseAsync(['node', 'todo', ...args]);
  };

  await run('create', 'Plan release', '--description', 'Prepare notes');
  const [task] = await store.listTasks();
  assert.equal(task.title, 'Plan release');
  assert.match(output[0], /To-Do/);

  await run('move', task.id, TASK_STATUSES.BLOCKED);
  assert.match(output.at(-1), /Blocked/);

  await run('list', '--status', TASK_STATUSES.BLOCKED);
  assert.ok(output.some((line) => line.includes('Plan release')));

  await run('delete', task.id);
  assert.deepEqual(await store.listTasks(), []);
});
