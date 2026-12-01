import { appendFile, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const packages = {
  core: '@shibrew/todo-core',
  cli: '@shibrew/todo-cli',
};

const baseSha = process.env.BASE_SHA;
const headSha = process.env.HEAD_SHA;
if (!headSha) {
  throw new Error('HEAD_SHA must be set to the commit being released.');
}

const allZeroSha = baseSha && /^0+$/.test(baseSha);
const changedFiles = !baseSha || allZeroSha
  ? ['package.json', 'packages/todo-core/src/index.js', 'packages/todo-cli/src/index.js']
  : execFileSync('git', ['diff', '--name-only', baseSha, headSha], { encoding: 'utf8' })
      .split(/\r?\n/)
      .filter(Boolean);

const sourceChanges = changedFiles.filter((file) => !/\.(md|mdx)$/i.test(file));
const rootConfigurationChanged = sourceChanges.some((file) =>
  ['package.json', 'package-lock.json', '.npmrc'].includes(file),
);

let coreChanged = rootConfigurationChanged
  || sourceChanges.some((file) => file.startsWith('packages/todo-core/'));
let cliChanged = rootConfigurationChanged
  || sourceChanges.some((file) => file.startsWith('packages/todo-cli/'));

if (coreChanged) {
  cliChanged = true;
}

const selected = [];
if (coreChanged) {
  selected.push(packages.core);
}
if (cliChanged) {
  selected.push(packages.cli);
}

for (const packageName of selected) {
  execFileSync(
    'npm',
    ['version', 'patch', '--no-git-tag-version', '--workspace', packageName],
    { stdio: 'inherit' },
  );
}

const outputs = [
  `core=${coreChanged}`,
  `cli=${cliChanged}`,
  `packages=${selected.join(',')}`,
];
console.log(`Packages selected for release: ${selected.join(', ') || 'none'}`);
if (process.env.GITHUB_OUTPUT) {
  await appendFile(process.env.GITHUB_OUTPUT, `${outputs.join('\n')}\n`, 'utf8');
}

for (const [key, packageName] of Object.entries(packages)) {
  const packageDirectory = key === 'core' ? 'packages/todo-core' : 'packages/todo-cli';
  const manifest = JSON.parse(await readFile(`${packageDirectory}/package.json`, 'utf8'));
  if (manifest.name !== packageName) {
    throw new Error(`Unexpected package name in ${packageDirectory}/package.json.`);
  }
}
