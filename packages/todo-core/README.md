# @shibrew/todo-core

Task model and local JSON persistence used by `@shibrew/todo-cli`.

```js
import { getTaskStatusLabel, TASK_STATUSES, TaskStore } from '@shibrew/todo-core';

const store = new TaskStore();
const task = await store.createTask({ title: 'Plan release', description: 'Prepare notes' });
await store.updateTaskStatus(task.id, TASK_STATUSES.IN_PROGRESS);
console.log(getTaskStatusLabel(task.status));
```

By default, data is stored in the user's OS-specific application-data directory. Set
`TODO_DATA_FILE` to use a specific JSON file. See the repository README for GitHub Packages
installation instructions.
