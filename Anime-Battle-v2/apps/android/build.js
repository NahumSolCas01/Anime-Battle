// Compila el APK solo con el SDK de Android y un JDK (sin Gradle). Uso: node apps/android/build.js
const { execFileSync } = require('child_process'); const fs = require('fs'), path = require('path'), os = require('os');
const root = path.join(__dirname, '..', '..'), out = path.join(root, 'dist', 'android'), tmp = path.join(out, 'tmp');
const win = process.platform === 'win32', exe = win ? '.exe' : '';
const sdk = process.env.ANDROID_HOME || (win ? path.join(os.homedir(), 'AppData', 'Local', 'Android', 'Sdk') : path.join(os.homedir(), 'Android', 'Sdk'));
const bt = path.join(sdk, 'build-tools', fs.readdirSync(path.join(sdk, 'build-tools')).sort().pop()), jar = path.join(sdk, 'platforms', 'android-35', 'android.jar');
const java = (t) => (process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin', t) : t), run = (c, a) => execFileSync(c, a, { stdio: 'inherit' });
const version = /versionName="([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, 'AndroidManifest.xml'), 'utf8'))[1];
// Firma: por omisión, la clave de depuración de este equipo. Para una clave propia: ANIMEBATTLE_KEYSTORE, ANIMEBATTLE_KEYALIAS y ANIMEBATTLE_KEYPASS
const ks = process.env.ANIMEBATTLE_KEYSTORE || path.join(os.homedir(), '.android', 'debug.keystore'), alias = process.env.ANIMEBATTLE_KEYALIAS || 'androiddebugkey';
process.env.ANIMEBATTLE_KEYPASS = process.env.ANIMEBATTLE_KEYPASS || 'android';
if (!fs.existsSync(ks)) { // primera vez en este equipo: crea la clave de depuración
  fs.mkdirSync(path.dirname(ks), { recursive: true });
  run(java('keytool'), ['-genkeypair', '-keystore', ks, '-alias', alias, '-storepass:env', 'ANIMEBATTLE_KEYPASS', '-keypass:env', 'ANIMEBATTLE_KEYPASS', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-dname', 'CN=Android Debug,O=Android,C=US']);
}
fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(path.join(tmp, 'classes'), { recursive: true });
for (const f of ['index.html', 'js', 'css', 'lib', 'img']) fs.cpSync(path.join(root, f), path.join(tmp, 'assets', 'game', f), { recursive: true });
const p = (f) => path.join(tmp, f);
run(path.join(bt, 'aapt2' + exe), ['compile', '--dir', path.join(__dirname, 'res'), '-o', p('res.zip')]);
run(path.join(bt, 'aapt2' + exe), ['link', '-o', p('base.apk'), '-I', jar, '--manifest', path.join(__dirname, 'AndroidManifest.xml'), p('res.zip')]);
run(java('javac'), ['-nowarn', '-Xlint:-options', '-source', '8', '-target', '8', '-encoding', 'UTF-8', '-classpath', jar, '-d', p('classes'), path.join(__dirname, 'src', 'com', 'nahumsolcas', 'animebattle', 'MainActivity.java')]);
const cls = path.join(tmp, 'classes', 'com', 'nahumsolcas', 'animebattle');
run(java('java'), ['-cp', path.join(bt, 'lib', 'd8.jar'), 'com.android.tools.r8.D8', '--release', '--min-api', '24', '--lib', jar, '--output', tmp, ...fs.readdirSync(cls).map((f) => path.join(cls, f))]);
// jar escribe las rutas con «/». aapt2 en Windows las guarda con «\\» y Android no encontraría el juego
run(java('jar'), ['uf0', p('base.apk'), '-C', tmp, 'classes.dex', '-C', tmp, 'assets/game']);
const apk = path.join(out, `AnimeBattle-v${version}-android.apk`);
run(path.join(bt, 'zipalign' + exe), ['-f', '4', p('base.apk'), p('aligned.apk')]);
run(java('java'), ['-jar', path.join(bt, 'lib', 'apksigner.jar'), 'sign', '--ks', ks, '--ks-key-alias', alias, '--ks-pass', 'env:ANIMEBATTLE_KEYPASS', '--out', apk, p('aligned.apk')]);
run(java('java'), ['-jar', path.join(bt, 'lib', 'apksigner.jar'), 'verify', '--print-certs', apk]);
const names = execFileSync(java('jar'), ['tf', apk], { encoding: 'utf8' }).split(/\r?\n/);
if (names.some((n) => n.includes('\\')) || !names.includes('assets/game/index.html')) throw new Error('Rutas de assets incorrectas en el APK');
fs.rmSync(tmp, { recursive: true, force: true }); console.log(apk, (fs.statSync(apk).size / 1e6).toFixed(1) + ' MB');
