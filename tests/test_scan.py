#!/usr/bin/env python3
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1] / 'luci-app-nightfall-doctor'
LIB = ROOT / 'root/usr/libexec'

class ScanTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.base = Path(self.tmp.name)
        self.bin = self.base / 'bin'
        self.bin.mkdir()
        self.busybox = shutil.which('busybox')
        if not self.busybox:
            self.fail('BusyBox is required')
        for app in ('awk',):
            (self.bin / app).symlink_to(self.busybox)
        self.mounts = self.base / 'mounts'
        self.memory = self.base / 'meminfo'
        self.mounts.write_text('/dev/test /overlay ext4 rw 0 0\n')
        self.memory.write_text('MemAvailable: 65536 kB\n')
        self.script = self.base / 'scan'
        self.checks_file = self.base / 'checks'
        self.checks_file.write_text((LIB / 'nightfall-doctor-checks').read_text()
            .replace('/proc/mounts', str(self.mounts)).replace('/proc/meminfo', str(self.memory)))
        # Only test copies are rewritten; no production environment overrides.
        self.script.write_text((LIB / 'nightfall-doctor').read_text()
            .replace('PATH=/usr/sbin:/usr/bin:/sbin:/bin', 'PATH=' + str(self.bin))
            .replace('/usr/libexec/nightfall-doctor-checks', str(self.checks_file)))
        self.stub('df', "printf 'Filesystem 1024-blocks Used Available Capacity Mounted on\\n/dev/test 10000 2000 8000 20%% /overlay\\n'")
        self.stub('ip', 'if [ "$1" = -4 ]; then echo "default via SECRET"; fi')
        self.stub('apk', 'exit 0')
        self.stub('ubus', 'exit 0')
        self.stub('timeout', 'shift; exec "$@"')
        self.stub('ping', f'echo ping >> "{self.base}/calls"; echo SECRET; exit 0')
        self.stub('nslookup', f'echo dns >> "{self.base}/calls"; echo SECRET; exit 1')

    def stub(self, name, body):
        path = self.bin / name
        path.write_text('#!/bin/sh\n' + body + '\n')
        path.chmod(0o755)

    def scan(self, *args):
        p = subprocess.run([self.busybox, 'ash', str(self.script), *args], capture_output=True, text=True, timeout=5, check=True)
        self.assertNotIn('SECRET', p.stdout)
        result = json.loads(p.stdout)
        self.assertEqual(result['schema'], 1)
        self.assertEqual(len(result['checks']), 8)
        checks = {c['id']: c for c in result['checks']}
        self.assertEqual(len(checks), 8)
        return result, checks

    def test_local(self):
        result, c = self.scan()
        self.assertFalse(result['active'])
        self.assertEqual(c['storage']['value'], 8000)
        self.assertEqual(c['storage']['status'], 'ok')
        self.assertEqual(c['memory']['status'], 'ok')
        self.assertEqual(c['route4']['status'], 'ok')
        self.assertEqual(c['route6']['status'], 'warning')
        self.assertEqual(c['packages']['code'], 'apk_present')
        self.assertEqual(c['dns']['status'], 'skipped')
        self.assertFalse((self.base / 'calls').exists())

    def test_active(self):
        result, c = self.scan('--network')
        self.assertTrue(result['active'])
        self.assertEqual(c['ping']['code'], 'ping_reply')
        self.assertEqual(c['dns']['code'], 'dns_no_reply')
        self.assertEqual((self.base / 'calls').read_text(), 'ping\ndns\n')

    def test_missing(self):
        self.mounts.write_text('')
        self.memory.write_text('MemFree: 64 kB\n')
        for name in ('ip', 'apk', 'ubus', 'timeout'):
            (self.bin / name).unlink()
        _, c = self.scan('--network')
        for name in ('storage', 'memory', 'route4', 'route6', 'packages', 'ubus', 'ping', 'dns'):
            self.assertEqual(c[name]['status'], 'unknown', name)

    def test_opkg_and_thresholds(self):
        (self.bin / 'apk').unlink()
        self.stub('opkg', 'exit 0')
        self.memory.write_text('MemAvailable: 8191 kB\n')
        for free, status in ((0, 'critical'), (2047, 'critical'), (2048, 'warning'), (5119, 'warning'), (5120, 'ok')):
            self.stub('df', f"printf 'header\\n/dev/test 10000 2000 {free} 20%% /overlay\\n'")
            _, c = self.scan()
            self.assertEqual(c['storage']['status'], status)
            self.assertEqual(c['memory']['status'], 'critical')
            self.assertEqual(c['packages']['code'], 'opkg_present')
        for free, status in ((8192, 'warning'), (16383, 'warning'), (16384, 'ok')):
            self.memory.write_text(f'MemAvailable: {free} kB\n')
            _, c = self.scan()
            self.assertEqual(c['memory']['status'], status)

    def test_df_failure_with_partial_output(self):
        self.stub('df', "printf 'header\\n/dev/test 10000 2000 8000 20%% /overlay\\n'; exit 1")
        _, c = self.scan()
        self.assertEqual(c['storage']['status'], 'unknown')
        self.assertIsNone(c['storage']['value'])

    def test_non_forwarding_default_routes(self):
        self.stub('ip', 'printf "blackhole default\\nunreachable default\\nprohibit default\\nthrow default\\n"')
        _, c = self.scan()
        self.assertEqual(c['route4']['status'], 'warning')
        self.assertEqual(c['route6']['status'], 'warning')
        self.stub('ip', 'echo "unicast default dev SECRET"')
        _, c = self.scan()
        self.assertEqual(c['route4']['status'], 'ok')
        self.assertEqual(c['route6']['status'], 'ok')

    def test_bad_values(self):
        self.memory.write_text('MemAvailable: 0001 kB\n')
        self.stub('df', "printf 'header\\n/dev/test 10000 2000 invalid 20%% /overlay\\n'")
        _, c = self.scan()
        self.assertEqual(c['memory']['status'], 'unknown')
        self.assertIsNone(c['storage']['value'])

    def test_reject_arguments(self):
        for args in (['--help'], ['--network', 'evil'], [';touch /tmp/evil']):
            p = subprocess.run([self.busybox, 'ash', str(self.script), *args], capture_output=True, timeout=5)
            self.assertEqual(p.returncode, 2)
            self.assertEqual(p.stdout, b'')

    def test_rpc_contract(self):
        plugin = LIB / 'rpcd/luci.nightfall-doctor'
        r = subprocess.check_output([self.busybox, 'ash', str(plugin), 'list'], text=True)
        self.assertEqual(json.loads(r), {'scan': {}, 'scan_network': {}})
        for args in (['call', 'evil'], ['call', 'scan', 'evil'], ['list', 'evil']):
            p = subprocess.run([self.busybox, 'ash', str(plugin), *args], capture_output=True)
            self.assertEqual(p.returncode, 1)
        acl = json.loads((ROOT / 'root/usr/share/rpcd/acl.d/luci-app-nightfall-doctor.json').read_text())
        self.assertEqual(acl, {'luci-app-nightfall-doctor': {'description': 'Read-only Nightfall Doctor checks', 'read': {'ubus': {'luci.nightfall-doctor': ['scan', 'scan_network']}}}})

if __name__ == '__main__':
    unittest.main(verbosity=2)
