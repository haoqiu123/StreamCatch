"""Exercise an installed helper with synthetic, local media only. Run on disposable CI accounts."""
from pathlib import Path
import functools
import http.server
import json
import os
import struct
import subprocess
import sys
import tempfile
import threading

WINDOWS = sys.platform == 'win32'
ROOT = Path(os.environ['LOCALAPPDATA']) if WINDOWS else Path.home() / 'Library/Application Support'
BASE = ROOT / 'StreamCatch'
ENGINE = BASE / (BASE / 'installed-engine').read_text(encoding='utf-8')
if WINDOWS:
    import winreg
    key = r'Software\Google\Chrome\NativeMessagingHosts\com.streamcatch.helper'
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, key) as handle:
        config = Path(winreg.QueryValueEx(handle, '')[0])
else:
    config = ROOT / 'Google/Chrome/NativeMessagingHosts/com.streamcatch.helper.json'
manifest = json.loads(config.read_text(encoding='utf-8'))
assert manifest['allowed_origins'] == ['chrome-extension://gcpaabkcinijmofeajbedgfbacnkhhmf/']
assert (BASE / 'extension/manifest.json').exists()
assert (BASE / 'Start.html').is_file()
ffmpeg = ENGINE / 'python' / ('ffmpeg.exe' if WINDOWS else 'bin/ffmpeg')


def request(url, title):
    with subprocess.Popen([manifest['path']], stdin=subprocess.PIPE, stdout=subprocess.PIPE) as proc:
        data = json.dumps(dict(cmd='download', url=url, pageUrl=url, title=title)).encode()
        proc.stdin.write(struct.pack('<I',len(data)) + data)
        proc.stdin.flush()
        while True:
            size, = struct.unpack('<I',proc.stdout.read(4))
            reply = json.loads(proc.stdout.read(size))
            if reply['type'] in ('done','error','cancelled'):
                assert reply['type'] == 'done', reply
                result = Path(reply['files'][0])
                assert result.is_file() and result.name.startswith(title or 'example'), result
                assert result.parent.resolve() == (Path.home() / 'Downloads/StreamCatch').resolve()
                proc.stdin.close()
                proc.wait(timeout=20)
                print('Verified MP4 and title', result.name.encode('ascii','backslashreplace'))
                return


with tempfile.TemporaryDirectory() as tmp:
    subprocess.run([ffmpeg,'-v','error','-y','-f','lavfi','-i','color=c=teal:s=320x240:d=1',
                    '-f','lavfi','-i','sine=frequency=330:duration=1','-c:v','libx264','-pix_fmt',
                    'yuv420p','-c:a','aac',Path(tmp) / 'example.mp4'], check=True)
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=tmp)
    with http.server.ThreadingHTTPServer(('127.0.0.1',0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        for name in ['多语言 測試 100%', '']:
            request('http://127.0.0.1:%s/example.mp4' % server.server_port, name)
        server.shutdown()
