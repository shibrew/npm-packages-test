import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { getTaskStatusLabel, TASK_STATUSES, TaskStore } from '../src/index.js';

async function createStore(t) {
  const directory = await mkdtemp(join(tmpdir(), 'todo-core-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return new TaskStore({ filePath: join(directory, 'nested', 'tasks.json') });
}

test('persists tasks and supports filtering, status changes, and deletion', async (t) => {
  const store = await createStore(t);
  const first = await store.createTask({ title: '  Plan release  ', description: '  Write notes  ' });
  const second = await store.createTask({ title: 'Review changes' });

  assert.equal(first.title, 'Plan release');
  assert.equal(first.description, 'Write notes');
  assert.equal(first.status, TASK_STATUSES.TODO);
  assert.match(first.id, /^[0-9a-f-]{36}$/);
  assert.equal(first.createdAt, first.updatedAt);
  const restartedStore = new TaskStore({ filePath: store.filePath });
  assert.equal((await restartedStore.listTasks()).length, 2);

  await restartedStore.updateTaskStatus(first.id, TASK_STATUSES.IN_PROGRESS);
  assert.deepEqual(
    (await restartedStore.listTasks({ status: TASK_STATUSES.IN_PROGRESS })).map((task) => task.id),
    [first.id],
  );

  await restartedStore.deleteTask(second.id);
  assert.deepEqual((await restartedStore.listTasks()).map((task) => task.id), [first.id]);
});

test('rejects invalid titles, statuses, and unknown task IDs', async (t) => {
  const store = await createStore(t);

  await assert.rejects(store.createTask({ title: '   ' }), /title must be a non-empty string/i);
  await assert.rejects(store.listTasks({ status: 'started' }), /Invalid task status/);
  await assert.rejects(store.updateTaskStatus('missing', TASK_STATUSES.BLOCKED), /No task found/);
  await assert.rejects(store.deleteTask('missing'), /No task found/);
});

test('returns readable labels for valid task statuses', () => {
  assert.deepEqual(
    Object.values(TASK_STATUSES).map(getTaskStatusLabel),
    ['To-Do', 'In Progress', 'Blocked', 'Completed'],
  );
  assert.throws(() => getTaskStatusLabel('started'), /Invalid task status/);
});

test('reports malformed task data instead of treating it as an empty list', async (t) => {
  const store = await createStore(t);
  await mkdir(dirname(store.filePath), { recursive: true });
  await writeFile(store.filePath, '{invalid', 'utf8');

  await assert.rejects(store.listTasks(), /contains invalid JSON/);
  assert.equal(await readFile(store.filePath, 'utf8'), '{invalid');
});
