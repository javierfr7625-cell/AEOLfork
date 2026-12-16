// Crea «release/AEOLfork (portable).exe» con la web ya compilada en dist/
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const isWindows = process.platform === 'win32';
const run = (command) => execSync(command, { cwd: ROOT, stdio: 'inherit' });

/** electron-builder descarga NSIS en su caché: se usa ese para no instalar nada más. */
function findNsis() {
  const cache =
    process.env.ELECTRON_BUILDER_CACHE ||
    (isWindows
      ? path.join(process.env.LOCALAPPDATA, 'electron-builder', 'Cache')
      : path.join(os.homedir(), '.cache', 'electron-builder'));
  if (!existsSync(cache)) return null;
  const relative = isWindows ? ['Bin', 'makensis.exe'] : ['linux', 'makensis'];
  const search = (dir, depth) => {
    if (existsSync(path.join(dir, ...relative)) && existsSync(path.join(dir, 'Stubs'))) return dir;
    if (depth === 0) return null;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const found = entry.isDirectory() && search(path.join(dir, entry.name), depth - 1);
      if (found) return found;
    }
    return null;
  };
  const dir = search(cache, 4);
  return dir && { dir, exe: path.join(dir, ...relative) };
}

rmSync(path.join(ROOT, 'release'), { recursive: true, force: true });

let nsis = findNsis();
if (nsis) {
  run('npx electron-builder --win --x64 --dir');
} else {
  // La primera vez se crea también el instalador, que es lo que descarga NSIS
  run('npx electron-builder --win --x64');
  nsis = findNsis();
}
if (!nsis) throw new Error('No se ha encontrado NSIS en la caché de electron-builder.');

const out = path.join(ROOT, 'release', 'AEOLfork (portable).exe');
execFileSync(
  nsis.exe,
  ['-V2', '-INPUTCHARSET', 'UTF8', `-DROOT=${ROOT}`, `-DOUT=${out}`, `-DVER=${version}`, path.join(ROOT, 'build', 'portable.nsi')],
  { stdio: 'inherit', env: { ...process.env, NSISDIR: nsis.dir } }
);
console.log(`Creado: ${out}`);
