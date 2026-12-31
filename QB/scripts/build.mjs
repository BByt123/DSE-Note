import {cp, lstat, mkdir, readdir, readFile, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const destination = path.resolve(projectRoot, 'dist');
const previousBuild = await lstat(destination).catch(error => {
  if (error.code !== 'ENOENT') throw error;
});
if (previousBuild && !previousBuild.isDirectory()) {
  throw new Error(`Expected a build directory at ${destination}`);
}

// Keep the published layout identical to the source so document-relative URLs work.
const siteEntries = [
  'index.html', 'hub.html', 'hub.mjs', 'styles.css', 'workspace.mjs',
  'biology-index.html', 'app.mjs', 'biology',
  'economics.html', 'economics-app.mjs', 'economics',
  'lib.mjs', 'questions.mjs', 'practice.mjs', 'question-ink.mjs', 'rendering.mjs', 'word-preview.mjs', 'exports.mjs',
  'preferences.mjs', 'taxonomy.mjs', 'deepseek.mjs', 'assets', 'vendor', 'bank',
];

// Some virtual filesystems do not implement the native copyfile operation.
async function copyContents(source, target) {
  const stat = await lstat(source);
  if (stat.isFile()) return writeFile(target, await readFile(source));
  if (!stat.isDirectory()) throw new Error(`Unsupported site entry: ${source}`);
  await mkdir(target, {recursive: true});
  for (const name of await readdir(source)) {
    await copyContents(path.join(source, name), path.join(target, name));
  }
}

await rm(destination, {recursive: true, force: true});
await mkdir(destination);
for (const entry of siteEntries) {
  const source = path.join(projectRoot, entry), target = path.join(destination, entry);
  try {
    await cp(source, target, {recursive: true});
  } catch (error) {
    if (error.code !== 'ENOSYS') throw error;
    await copyContents(source, target);
  }
}
await writeFile(path.join(destination, '.nojekyll'), '');
console.log('Built DSE Study Library in QB/dist.');
