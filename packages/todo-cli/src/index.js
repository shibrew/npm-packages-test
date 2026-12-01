#!/usr/bin/env node

import chalk from 'chalk';
import { TaskStore } from '@shibrew/todo-core';
import { createProgram } from './cli.js';

const program = createProgram({ store: new TaskStore() });

program.parseAsync(process.argv).catch((error) => {
  console.error(chalk.red(error.message));
  process.exitCode = 1;
});
