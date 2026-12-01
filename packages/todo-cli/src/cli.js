import { Argument, Command, Option } from 'commander';
import chalk from 'chalk';
import { getTaskStatusLabel, TASK_STATUSES } from '@shibrew/todo-core';

const statusChoices = Object.values(TASK_STATUSES);

export function createProgram({ store, writeLine = console.log } = {}) {
  if (!store) {
    throw new TypeError('A task store is required.');
  }

  const program = new Command()
    .name('todo')
    .description('Manage a local To-Do list')
    .showHelpAfterError();

  program
    .command('create')
    .description('Create a task')
    .argument('<title>', 'task title')
    .option('-d, --description <text>', 'task description')
    .action(async (title, options) => {
      const task = await store.createTask({ title, description: options.description });
      writeLine(`Created task "${task.title}" (${task.id}) with status ${getTaskStatusLabel(task.status)}.`);
    });

  program
    .command('list')
    .description('List tasks')
    .addOption(new Option('-s, --status <status>', 'filter by status').choices(statusChoices))
    .action(async (options) => {
      const tasks = await store.listTasks({ status: options.status });
      if (tasks.length === 0) {
        writeLine('No tasks found.');
        return;
      }

      for (const task of tasks) {
        writeLine(`${formatStatus(task.status)}  ${task.title} (${task.id})`);
        if (task.description) {
          writeLine(`  ${task.description}`);
        }
      }
    });

  program
    .command('move')
    .description('Change a task status')
    .addArgument(new Argument('<id>', 'task ID'))
    .addArgument(new Argument('<status>', 'new status').choices(statusChoices))
    .action(async (id, status) => {
      const task = await store.updateTaskStatus(id, status);
      writeLine(`Moved "${task.title}" to ${getTaskStatusLabel(task.status)}.`);
    });

  program
    .command('delete')
    .description('Delete a task')
    .argument('<id>', 'task ID')
    .action(async (id) => {
      const task = await store.deleteTask(id);
      writeLine(`Deleted "${task.title}" (${task.id}).`);
    });

  return program;
}

function formatStatus(status) {
  const label = getTaskStatusLabel(status);
  if (status === TASK_STATUSES.COMPLETED) {
    return chalk.green(label);
  }
  if (status === TASK_STATUSES.BLOCKED) {
    return chalk.red(label);
  }
  if (status === TASK_STATUSES.IN_PROGRESS) {
    return chalk.yellow(label);
  }
  return chalk.gray(label);
}
