import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { homedir } from 'node:os';

export const TASK_STATUSES = Object.freeze({
  TODO: 'todo',
  IN_PROGRESS: 'in-progress',
  BLOCKED: 'blocked',
  COMPLETED: 'completed',
});

export const TASK_STATUS_LABELS = Object.freeze({
  [TASK_STATUSES.TODO]: 'To-Do',
  [TASK_STATUSES.IN_PROGRESS]: 'In Progress',
  [TASK_STATUSES.BLOCKED]: 'Blocked',
  [TASK_STATUSES.COMPLETED]: 'Completed',
});

const VALID_STATUSES = new Set(Object.values(TASK_STATUSES));

export function getTaskStatusLabel(status) {
  validateTaskStatus(status);
  return TASK_STATUS_LABELS[status];
}

export function getDefaultDataFilePath(env = process.env) {
  if (env.TODO_DATA_FILE) {
    return resolve(env.TODO_DATA_FILE);
  }

  let dataDirectory;
  if (process.platform === 'win32') {
    dataDirectory = env.APPDATA || join(homedir(), 'AppData', 'Roaming');
  } else if (process.platform === 'darwin') {
    dataDirectory = join(homedir(), 'Library', 'Application Support');
  } else {
    dataDirectory = env.XDG_DATA_HOME || join(homedir(), '.local', 'share');
  }

  return join(dataDirectory, 'todo-cli', 'tasks.json');
}

export class TaskStore {
  constructor({ filePath = getDefaultDataFilePath() } = {}) {
    if (typeof filePath !== 'string' || filePath.trim() === '') {
      throw new TypeError('filePath must be a non-empty string.');
    }
    this.filePath = resolve(filePath);
  }

  async createTask({ title, description = '' } = {}) {
    if (typeof title !== 'string' || title.trim() === '') {
      throw new TypeError('Task title must be a non-empty string.');
    }
    if (typeof description !== 'string') {
      throw new TypeError('Task description must be a string.');
    }

    const now = new Date().toISOString();
    const task = {
      id: randomUUID(),
      title: title.trim(),
      description: description.trim(),
      status: TASK_STATUSES.TODO,
      createdAt: now,
      updatedAt: now,
    };
    const tasks = await this.#readTasks();
    tasks.push(task);
    await this.#writeTasks(tasks);
    return task;
  }

  async listTasks({ status } = {}) {
    if (status !== undefined) {
      this.#validateStatus(status);
    }

    const tasks = await this.#readTasks();
    return status === undefined ? tasks : tasks.filter((task) => task.status === status);
  }

  async updateTaskStatus(id, status) {
    this.#validateStatus(status);
    const tasks = await this.#readTasks();
    const task = tasks.find((candidate) => candidate.id === id);
    if (!task) {
      throw new Error(`No task found with ID "${id}".`);
    }

    task.status = status;
    task.updatedAt = new Date().toISOString();
    await this.#writeTasks(tasks);
    return task;
  }

  async deleteTask(id) {
    const tasks = await this.#readTasks();
    const index = tasks.findIndex((candidate) => candidate.id === id);
    if (index === -1) {
      throw new Error(`No task found with ID "${id}".`);
    }

    const [task] = tasks.splice(index, 1);
    await this.#writeTasks(tasks);
    return task;
  }

  async #readTasks() {
    let content;
    try {
      content = await readFile(this.filePath, 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT') {
        return [];
      }
      throw error;
    }

    let tasks;
    try {
      tasks = JSON.parse(content);
    } catch (error) {
      throw new Error(`Task data file "${this.filePath}" contains invalid JSON.`, { cause: error });
    }
    if (!Array.isArray(tasks) || !tasks.every(isTaskRecord)) {
      throw new Error(`Task data file "${this.filePath}" does not contain valid task records.`);
    }
    return tasks;
  }

  async #writeTasks(tasks) {
    await mkdir(dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, `${JSON.stringify(tasks, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o600,
    });
  }

  #validateStatus(status) {
    validateTaskStatus(status);
  }
}

function validateTaskStatus(status) {
  if (!VALID_STATUSES.has(status)) {
    throw new TypeError(`Invalid task status "${status}". Choose: ${[...VALID_STATUSES].join(', ')}.`);
  }
}

function isTaskRecord(value) {
  return value !== null
    && typeof value === 'object'
    && typeof value.id === 'string'
    && typeof value.title === 'string'
    && typeof value.description === 'string'
    && VALID_STATUSES.has(value.status)
    && typeof value.createdAt === 'string'
    && typeof value.updatedAt === 'string';
}
