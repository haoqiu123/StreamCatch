"""Per-user installation shared by the Mac and Windows launchers."""
from pathlib import Path
import base64
import hashlib
import html
import json
import os
import shlex
import shutil
import struct
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
NAME = 'com.streamcatch.helper'
WINDOWS = sys.platform == 'win32'
BROWSERS = ['Google/Chrome', 'Microsoft Edge', 'BraveSoftware/Brave-Browser', 'Chromium']
KEYS = ['Google\\Chrome', 'Microsoft\\Edge', 'BraveSoftware\\Brave-Browser', 'Chromium']


def manifest(launcher):
    extension = json.loads((ROOT / 'extension/manifest.json').read_text(encoding='utf-8'))
    digest = hashlib.sha256(base64.b64decode(extension['key'])).hexdigest()[:32]
    identifier = ''.join(chr(ord('a') + int(x, 16)) for x in digest)
    return json.dumps({'name': NAME, 'description': 'StreamCatch local video downloader',
                       'path': str(launcher), 'type': 'stdio',
                       'allowed_origins': ['chrome-extension://' + identifier + '/']}, indent=2)


def register(base, launcher):
    content = manifest(launcher)
    if WINDOWS:
        import winreg
        file = launcher.parent / (NAME + '.json')
        file.write_text(content, encoding='utf-8')
        for browser in KEYS:
            key = f'Software\\{browser}\\NativeMessagingHosts\\{NAME}'
            with winreg.CreateKey(winreg.HKEY_CURRENT_USER, key) as handle:
                winreg.SetValueEx(handle, '', 0, winreg.REG_SZ, str(file))
    else:
        for browser in BROWSERS:
            folder = base.parent / browser / 'NativeMessagingHosts'
            folder.mkdir(parents=True, exist_ok=True)
            temp = folder / (NAME + '.tmp')
            temp.write_text(content, encoding='utf-8')
            temp.replace(folder / (NAME + '.json'))


def prepare(engine):
    print('StreamCatch  2/3  yt-dlp · FFmpeg · Node.js', flush=True)
    subprocess.run([sys.executable, '-I', '-m', 'pip', '--isolated', 'install',
                    '--disable-pip-version-check', '--only-binary=:all:', '--require-hashes',
                    '--no-compile', '-r', ROOT / 'native/runtime.lock'], check=True)
    import sysconfig
    packages = Path(sysconfig.get_path('purelib'))
    binaries = Path(sys.executable).parent
    ffmpeg, = (packages / 'imageio_ffmpeg/binaries').glob('ffmpeg-*')
    node = packages / 'nodejs_wheel' / ('node.exe' if WINDOWS else 'bin/node')
    for source, name in ((ffmpeg, 'ffmpeg'), (node, 'node')):
        target = binaries / (name + ('.exe' if WINDOWS else ''))
        try:
            os.link(source, target)
        except OSError:
            shutil.copyfile(source, target)
        target.chmod(0o755)
        subprocess.run([target, '-version' if name == 'ffmpeg' else '--version'],
                       stdout=subprocess.DEVNULL, check=True, timeout=30)
    subprocess.run([sys.executable, '-I', '-c', 'import curl_cffi, yt_dlp, yt_dlp_ejs'], check=True)
    shutil.copyfile(ROOT / 'native/host.py', engine / 'host.py')
    if WINDOWS:
        launcher = engine / 'StreamCatchHost.exe'
        shutil.copyfile(sys.argv[2], launcher)
    else:
        launcher = engine / 'launch.sh'
        launcher.write_text('#!/bin/sh\nexec ' + shlex.join([sys.executable, '-I', str(engine / 'host.py')]) + '\n')
        launcher.chmod(0o700)
    request = b'{"cmd":"status"}'
    reply = subprocess.run([launcher], input=struct.pack('<I',len(request)) + request,
                           stdout=subprocess.PIPE, timeout=30, check=True).stdout
    status = json.loads(reply[4:])
    if not all(status.get(key) for key in ('ytdlp','ffmpeg','browserImpersonation','browserManifest')):
        raise RuntimeError('Helper self-test failed')
    return launcher


def welcome(target):
    table = (target / 'core/languages.js').read_text(encoding='utf-8')
    names = json.loads(table.split('=',1)[1].strip().rstrip(';'))
    messages = {}
    for key,name in names.items():
        rows = json.loads((target / '_locales' / key / 'messages.json').read_text(encoding='utf-8'))
        messages[key] = {k: rows[k]['message'] for k in ('install','tagline','load','play','switchLang','copy')}
        messages[key]['name'] = name
    template = (ROOT / 'native/welcome.html').read_text(encoding='utf-8')
    page = target.parent / 'Start.html'
    translations = json.dumps(messages,ensure_ascii=False).replace('<',r'\u003c')
    page.write_text(template.replace('__TRANSLATIONS__',translations).replace('__EXTENSION_PATH__',html.escape(str(target))), encoding='utf-8')
    return page


def install(engine):
    base = engine.parent
    if not Path(sys.executable).resolve().is_relative_to(engine / 'python'):
        raise RuntimeError('Run the StreamCatch installer with the isolated Python runtime')
    launcher = prepare(engine)
    print('StreamCatch  3/3  Chrome · Edge · Brave', flush=True)
    new = engine / 'new-extension'
    shutil.copytree(ROOT / 'extension', new, ignore=shutil.ignore_patterns('.DS_Store'))
    target, old = base / 'extension', engine / 'previous-extension'
    if target.exists():
        if not (base / 'installed-engine').exists():
            raise RuntimeError(f'Unmanaged folder: {target}')
        target.rename(old)
    try:
        new.rename(target)
        (engine / 'installed').touch()
        register(base, launcher)
        (base / 'installed-engine').write_text(engine.name, encoding='utf-8')
    except Exception:
        if target.exists():
            target.rename(new)
        if old.exists():
            old.rename(target)
        raise
    if old.exists():
        shutil.rmtree(old)
    # Preserve legacy installations and engines still in use by a browser.
    for other in base.glob('engine-*'):
        if other != engine and not other.is_symlink() and (other / 'installed').is_file():
            shutil.rmtree(other, ignore_errors=True)
    page = welcome(target)
    print('chrome://extensions  →  Developer mode  →  Load unpacked')
    print(target)
    if WINDOWS:
        uninstall = base / 'Uninstall.cmd'
        lines = ['@echo off', 'setlocal', 'cd /d "%~dp0"', 'if not exist installed-engine exit /b 1']
        for browser in KEYS:
            key = f'HKCU\\Software\\{browser}\\NativeMessagingHosts\\{NAME}'
            lines += [f'"%SystemRoot%\\System32\\reg.exe" delete "{key}" /f']
        lines += ['for /d %%D in (engine-*) do if exist "%%D\\installed" rmdir /s /q "%%D"',
                  'rmdir /s /q "extension"', 'del "installed-engine" "Start.html"', 'echo StreamCatch removed.', 'pause']
        uninstall.write_text('\n'.join(lines), encoding='ascii')
    if os.environ.get('STREAMCATCH_NO_OPEN') != '1':
        if WINDOWS:
            os.startfile(page)
            subprocess.Popen([str(Path(os.environ['SystemRoot']) / 'explorer.exe'), '/select,', str(target)])
        else:
            subprocess.run(['/usr/bin/open', str(page)])
            subprocess.Popen(['/usr/bin/open', '-R', str(target)])


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    install(Path(sys.argv[1]).resolve())
