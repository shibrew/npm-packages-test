# @shibrew/todo-cli

A command-line To-Do manager backed by `@shibrew/todo-core`.

```text
todo create "Plan release" --description "Prepare notes"
todo list
todo list --status in-progress
todo move <task-id> completed
todo delete <task-id>
```

Valid statuses are `todo`, `in-progress`, `blocked`, and `completed`. Task data is local and persists
between runs. See the repository README for GitHub Packages installation instructions.
