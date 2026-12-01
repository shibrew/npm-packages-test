# npm-packages-test

A small npm workspaces example that publishes multiple public packages to GitHub Packages.

## Packages

- `@shibrew/todo-core` provides the task model and local JSON persistence.
- `@shibrew/todo-cli` provides the `todo` command and depends on `@shibrew/todo-core`.
- The existing `@shibrew/npm-hello-world-test` package keeps its identity and source; the release
  workflow only publishes the two To-Do workspaces.

The CLI uses Commander for command parsing and Chalk for terminal status colors; both are public
npmjs packages.

## Install and run

GitHub Packages' npm registry requires authentication, including for public npm packages. Create a
GitHub personal access token (classic) with `read:packages` and add the following to your user-level
`.npmrc`. Never commit the token.

```ini
@shibrew:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

Set `GITHUB_TOKEN` in your shell to the token, then install and use the CLI:

```sh
npm install --global @shibrew/todo-cli
todo create "Plan release" --description "Prepare release notes"
todo list
todo list --status in-progress
todo move <task-id> completed
todo delete <task-id>
```

Statuses are `todo`, `in-progress`, `blocked`, and `completed`.

## Local data

The CLI stores tasks in `tasks.json` under the user's standard application-data directory:

- Windows: `%APPDATA%\todo-cli\tasks.json`
- macOS: `~/Library/Application Support/todo-cli/tasks.json`
- Linux: `$XDG_DATA_HOME/todo-cli/tasks.json`, or `~/.local/share/todo-cli/tasks.json`

Set `TODO_DATA_FILE` to override the file location.

## Publishing

The GitHub Actions workflow runs on pushes to `main`. It tests the workspaces, detects changed
packages, bumps patch versions for those packages and their dependents, publishes them to GitHub
Packages, and commits the version updates. Documentation-only changes do not publish packages.

The workflow requires `contents: write` and `packages: write`. After the first publish, set each
package's visibility to **Public** in its GitHub Packages settings if it was created as private.
