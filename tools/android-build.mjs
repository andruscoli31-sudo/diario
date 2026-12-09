/**
 * Compila l'app Android e copia i risultati in dist/android/.
 *   node tools/android-build.mjs debug     → APK di debug
 *   node tools/android-build.mjs release   → APK firmato + AAB (se esiste secrets/keystore.properties)
 * Richiede ANDROID_HOME (o android/local.properties) e Node ≥ 24 per la CLI di Capacitor.
 */
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';

const mode = process.argv[2] ?? 'debug';
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const run = (cmd, cwd = '.') => execSync(cmd, { stdio: 'inherit', cwd, env: process.env });

run('npm run build');
run('npx cap sync android');
const tasks = mode === 'release' ? 'assembleRelease bundleRelease' : 'assembleDebug';
run(`./gradlew ${tasks} --no-daemon`, 'android');

mkdirSync('dist/android', { recursive: true });
const out = [];
const copy = (from, to) => {
  if (!existsSync(from)) return;
  copyFileSync(from, to);
  out.push([to, (statSync(to).size / 1048576).toFixed(2) + ' MB']);
};
const v = pkg.version;
if (mode === 'release') {
  copy('android/app/build/outputs/apk/release/app-release.apk', `dist/android/diario-${v}-release.apk`);
  copy(
    'android/app/build/outputs/apk/release/app-release-unsigned.apk',
    `dist/android/diario-${v}-release-unsigned.apk`,
  );
  copy('android/app/build/outputs/bundle/release/app-release.aab', `dist/android/diario-${v}-release.aab`);
} else {
  copy('android/app/build/outputs/apk/debug/app-debug.apk', `dist/android/diario-${v}-debug.apk`);
}
for (const [f, s] of out) console.log(`${f}  ${s}`);
