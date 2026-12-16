// Crea el APK instalable: npm run apk
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWindows = process.platform === 'win32';
const env = { ...process.env };

// Si Android Studio está en su sitio habitual, no hace falta configurar nada más
function useDefault(name, folders) {
  if (env[name] && fs.existsSync(env[name])) return;
  const found = folders.find((folder) => folder && fs.existsSync(folder));
  if (found) env[name] = found;
}
if (isWindows) {
  useDefault('ANDROID_HOME', [env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'Android', 'Sdk')]);
  useDefault('JAVA_HOME', ['C:\\Program Files\\Android\\Android Studio\\jbr']);
  // Windows corta las rutas de más de 260 caracteres y aquí se generan muchas muy largas
  if (root.length > 40 || root.includes(' ')) {
    console.error(`La carpeta del proyecto tiene una ruta larga o con espacios:\n  ${root}\nMuévela a C:\\AEOLfork-Android y vuelve a probar.`);
    process.exit(1);
  }
}
if (!env.ANDROID_HOME) {
  console.error('No encuentro el SDK de Android. Instala Android Studio y ábrelo una vez para que lo descargue.');
  process.exit(1);
}

const result = spawnSync(
  isWindows ? '.\\gradlew.bat' : './gradlew',
  // Solo procesadores de móvil: sin los del emulador, el APK pesa menos
  ['assembleRelease', '-PreactNativeArchitectures=armeabi-v7a,arm64-v8a'],
  { cwd: path.join(root, 'android'), env, stdio: 'inherit', shell: isWindows }
);
if (result.status !== 0) process.exit(result.status ?? 1);

const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const target = path.join(root, `AEOLfork-${version}.apk`);
fs.copyFileSync(path.join(root, 'android/app/build/outputs/apk/release/app-release.apk'), target);
console.log(`\nAPK listo: ${target}`);
