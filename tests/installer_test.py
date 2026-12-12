"""Exercise current installers without network access or writes to real browser profiles."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch, MagicMock

from native import setup

ROOT = Path(__file__).resolve().parents[1]


class InstallerTests(unittest.TestCase):
    def test_welcome_page_and_registration_are_scoped(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp) / 'A&B' / 'StreamCatch'
            target = base / 'extension'
            shutil.copytree(ROOT / 'extension', target)
            helper = base / 'engine-test/launch.sh'
            with patch.object(setup,'WINDOWS',False):
                setup.register(base, helper)
            for browser in setup.BROWSERS:
                file = base.parent / browser / 'NativeMessagingHosts/com.streamcatch.helper.json'
                content = json.loads(file.read_text())
                self.assertEqual(content['allowed_origins'],['chrome-extension://gcpaabkcinijmofeajbedgfbacnkhhmf/'])
                self.assertEqual(content['path'],str(helper))
            html = setup.welcome(target).read_text(encoding='utf-8')
            self.assertIn('A&amp;B',html)
            self.assertNotIn('__TRANSLATIONS__',html)
            self.assertIn('繁體中文',html)

    def test_registry_is_per_user_and_points_to_real_manifest(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            launcher = base / 'StreamCatchHost.exe'
            reg = MagicMock()
            with patch.dict(sys.modules,winreg=reg),patch.object(setup,'WINDOWS',True):
                setup.register(base, launcher)
            self.assertEqual(len(setup.KEYS), reg.CreateKey.call_count)
            reg.CreateKey.assert_any_call(reg.HKEY_CURRENT_USER,r'Software\Google\Chrome\NativeMessagingHosts\com.streamcatch.helper')
            file = Path(reg.SetValueEx.call_args.args[-1])
            self.assertEqual(json.loads(file.read_text())['path'],str(launcher))

    def test_requires_private_runtime(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(RuntimeError):
                setup.install(Path(tmp) / 'engine-do-not-run')

    @unittest.skipUnless(shutil.which('zsh'),'macOS shell')
    def test_uninstall_preserves_downloads_and_unrelated_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp) / 'Library/Application Support/StreamCatch'
            base.mkdir(parents=True)
            (base / 'installed-engine').write_text('engine-first')
            for folder in ['extension','engine-first','engine-personal']:
                (base / folder).mkdir()
            (base / 'engine-first/installed').touch()
            output = Path(tmp) / 'Downloads/StreamCatch/keep.mp4'
            output.parent.mkdir(parents=True)
            output.touch()
            with patch.object(setup,'WINDOWS',False):
                setup.register(base,base / 'engine-first/launch.sh')
            subprocess.run(['zsh',ROOT / 'Uninstall StreamCatch.command'],env={**os.environ,'HOME':tmp},check=True)
            self.assertTrue(output.exists())
            self.assertTrue((base / 'engine-personal').is_dir())
            self.assertFalse((base / 'engine-first').exists())
            self.assertFalse((base / 'extension').exists())
            self.assertFalse((base.parent / 'Google/Chrome/NativeMessagingHosts/com.streamcatch.helper.json').exists())

    def test_every_wheel_is_pinned(self):
        lines = (ROOT / 'native/runtime.lock').read_text().splitlines()
        self.assertGreater(len(lines),10)
        for line in lines:
            self.assertRegex(line,r'^[\w-]+==[\w.]+( --hash=sha256:[a-f0-9]{64})+$')
