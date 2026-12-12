#!/usr/bin/env python3
"""Build distributable installers from a clean allowlist. Dependencies are fetched on first run."""
from pathlib import Path
import hashlib
import json
import os
import stat
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
COMMON = ['LICENSE', 'native/host.py', 'native/setup.py', 'native/runtime.lock', 'native/welcome.html']


def archive(target, prefix, files, extension_only=False, append=False):
    with zipfile.ZipFile(target, 'a' if append else 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as out:
        for relative in sorted(files, key=str):
            source = ROOT / relative
            if not source.is_file() or source.is_symlink():
                raise ValueError(f'Missing or symbolic public file: {relative}')
            member = relative.relative_to('extension') if extension_only and relative.parts[0] == 'extension' else relative
            info = zipfile.ZipInfo((Path(prefix) / member).as_posix(), date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | (0o755 if source.suffix == '.command' else 0o644)) << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            out.writestr(info, source.read_bytes())


def main():
    manifest = json.loads((ROOT / 'extension/manifest.json').read_text(encoding='utf-8'))
    assert manifest['version'] == json.loads((ROOT / 'package.json').read_text())['version']
    DIST.mkdir(exist_ok=True)
    files = [p.relative_to(ROOT) for p in (ROOT / 'extension').rglob('*')
             if p.is_file() and p.suffix in ('.js','.css','.html','.png','.json') and not p.name.startswith('.')]
    extension = DIST / 'StreamCatch-extension.zip'
    mac = DIST / 'StreamCatch-macOS.zip'
    win = DIST / 'StreamCatch-Windows-x64.exe'
    archive(extension, 'StreamCatch-extension', files + [Path('LICENSE')], extension_only=True)
    payload = files + [Path(p) for p in COMMON]
    archive(mac, 'StreamCatch', payload + [Path('Install StreamCatch.command'),Path('Uninstall StreamCatch.command')])
    subprocess.run(['go','build','-trimpath','-buildvcs=false','-ldflags=-s -w -buildid=',
                    '-o',win,ROOT/'installer/windows.go'], check=True, cwd=ROOT,
                   env={**os.environ,'GOOS':'windows','GOARCH':'amd64','CGO_ENABLED':'0'})
    archive(win, '', payload, append=True)
    sums = []
    for asset in (extension,mac,win):
        with zipfile.ZipFile(asset) as package:
            assert package.testzip() is None
        sums.append(f'{hashlib.sha256(asset.read_bytes()).hexdigest()}  {asset.name}\n')
        print(f'{asset.name}: {asset.stat().st_size:,} bytes / {manifest["version"]}')
    (DIST / 'SHA256SUMS.txt').write_bytes(''.join(sums).encode())


if __name__ == '__main__':
    main()
