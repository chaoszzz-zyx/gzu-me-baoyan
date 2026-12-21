import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFile, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Next's browser router requests flattened segment files. Windows exports
// some of them as nested directories, while Linux already emits flat names.
async function copySegments(directory, prefix, destination) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const source = join(directory, entry.name);
    const flatName = prefix + '.' + entry.name;
    if (entry.isDirectory()) await copySegments(source, flatName, destination);
    else if (entry.isFile() && entry.name.endsWith('.txt')) await copyFile(source, join(destination, flatName));
  }
}

async function prepareRoutes(directory, root = false) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (!entry.isDirectory() || (root && ['_next', 'images', 'files'].includes(entry.name))) continue;
    const path = join(directory, entry.name);
    if (entry.name.startsWith('__next.')) await copySegments(path, entry.name, directory);
    else await prepareRoutes(path);
  }
}

const next = spawn(process.execPath, [fileURLToPath(import.meta.resolve('next/dist/bin/next')), 'build'], {
  stdio: 'inherit', windowsHide: true,
});
const [code] = await once(next, 'exit');
if (code !== 0) process.exitCode = code ?? 1;
else {
  const out = resolve('out');
  await prepareRoutes(out, true);
  await writeFile(join(out, '.nojekyll'), '');
}
