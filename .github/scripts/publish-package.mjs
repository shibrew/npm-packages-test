import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const packageName = process.argv[2];
const packageDirectories = new Map([
  ['@shibrew/todo-core', 'packages/todo-core'],
  ['@shibrew/todo-cli', 'packages/todo-cli'],
]);

const packageDirectory = packageDirectories.get(packageName);
if (!packageDirectory) {
  throw new Error(`Unsupported package: ${packageName ?? '(missing)'}`);
}

const manifest = JSON.parse(await readFile(`${packageDirectory}/package.json`, 'utf8'));
if (manifest.name !== packageName) {
  throw new Error(`Package name mismatch in ${packageDirectory}/package.json.`);
}

const version = manifest.version;
const lookup = spawnSync('npm', ['view', `${packageName}@${version}`, 'version', '--json'], {
  encoding: 'utf8',
});

if (lookup.error) {
  throw lookup.error;
}

if (lookup.status === 0) {
  const publishedVersion = JSON.parse(lookup.stdout);
  if (publishedVersion !== version) {
    throw new Error(`Registry returned ${publishedVersion} while checking ${packageName}@${version}.`);
  }
  console.log(`${packageName}@${version} is already published; skipping.`);
} else {
  const registryError = `${lookup.stdout}\n${lookup.stderr}`;
  if (!/\bE404\b/.test(registryError)) {
    throw new Error(`Unable to check ${packageName}@${version} in the registry:\n${registryError}`);
  }

  const publish = spawnSync('npm', ['publish', '--workspace', packageName], { stdio: 'inherit' });
  if (publish.error) {
    throw publish.error;
  }
  if (publish.status !== 0) {
    throw new Error(`Publishing ${packageName}@${version} failed with exit code ${publish.status}.`);
  }
}
