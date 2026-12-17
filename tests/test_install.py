#!/usr/bin/env python3
"""Offline installer regression checks; never touch the host package manager."""
import pathlib, subprocess, tempfile, unittest, shutil
ROOT=pathlib.Path(__file__).resolve().parents[1]
class InstallerTest(unittest.TestCase):
    def test_invalid_tag_and_help(self):
        busybox=shutil.which("busybox")
        self.assertIsNotNone(busybox)
        for tag in ("../main","v0.3.0/extra","v01.3.0","v0.3.0;id","https://example.com"):
            p=subprocess.run([busybox,"ash",str(ROOT/"install.sh"),"--github",tag],capture_output=True,text=True)
            self.assertNotEqual(p.returncode,0)
            self.assertIn("Invalid release tag",p.stderr)
        p=subprocess.run([busybox,"ash",str(ROOT/"install.sh"),"--help"],capture_output=True,text=True,check=True)
        self.assertIn("--github",p.stdout)
    def test_https_and_integrity_guards(self):
        s=(ROOT/"install.sh").read_text()
        self.assertIn("--proto '=https' --proto-redir '=https'",s)
        self.assertIn("https://github.com/Nikolai752/nightfall-doctor/releases/download/$tag",s)
        self.assertIn('SHA-256 mismatch; nothing installed.',s)
        self.assertIn('mktemp -d',s)
        self.assertNotIn('--insecure',s)
if __name__=="__main__":
    unittest.main()
