#!/usr/bin/env python3
"""Offline installer regression checks; never touch the host package manager."""
import pathlib, subprocess, tempfile, unittest, shutil, hashlib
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
    def test_mocked_download_and_install(self):
        busybox=shutil.which("busybox")
        for manager in ("apk","opkg"):
            with self.subTest(manager=manager), tempfile.TemporaryDirectory() as d:
                base=pathlib.Path(d)
                binpath=base/"bin"; binpath.mkdir()
                for app in ("awk","grep","mktemp","rm","sha256sum","cat"):
                    (binpath/app).symlink_to(busybox)
                filename="luci-app-nightfall-doctor-0.3.0-r1.apk" if manager=="apk" else "luci-app-nightfall-doctor_0.3.0-r1_all.ipk"
                payload=base/filename; payload.write_bytes(b"fixture package, not executable")
                digest=hashlib.sha256(payload.read_bytes()).hexdigest()
                sums=base/"SHA256SUMS"; sums.write_text(f"{digest}  {filename}\n")
                log=base/"install.log"; downloads=base/"downloads.log"
                def stub(name, body):
                    p=binpath/name
                    p.write_text("#!/bin/sh\n"+body+"\n"); p.chmod(0o755)
                stub("curl", f'''
dest=; url=
while [ "$#" -gt 0 ]; do
  case "$1" in -o) shift; dest=$1;; https://*) url=$1;; esac
  shift
done
printf '%s\\n' "$url" >> '{downloads}'
case "$url" in
  'https://github.com/Nikolai752/nightfall-doctor/releases/download/v0.3.0/SHA256SUMS') cat '{sums}' > "$dest";;
  'https://github.com/Nikolai752/nightfall-doctor/releases/download/v0.3.0/{filename}') cat '{payload}' > "$dest";;
  *) exit 1;;
esac''')
                stub(manager, f'''case "$1" in
info) exit 0;;
status) echo 'Status: install ok installed';;
add|install) printf '%s\\n' "$*" >> '{log}';;
*) exit 1;;
esac''')
                script=base/"install.sh"
                # Rewrite only a test copy: no host package manager or OpenWrt paths used.
                text=(ROOT/"install.sh").read_text().replace("PATH=/usr/sbin:/usr/bin:/sbin:/bin",f"PATH={binpath}")
                text=text.replace('[ "$(id -u)" = 0 ] || fail \'Run as root.\'','true')
                text=text.replace('[ -f /etc/openwrt_release ] && [ -d /www/luci-static/resources ] && [ -x /etc/init.d/rpcd ] || fail \'OpenWrt with LuCI/rpcd is required.\'','true')
                text=text.replace("/tmp/nightfall-doctor-install.XXXXXX",str(base/"download.XXXXXX"))
                script.write_text(text)
                args=[busybox,"ash",str(script)]+(["--allow-unsigned"] if manager=="apk" else [])+["--github"]
                p=subprocess.run(args,capture_output=True,text=True,timeout=5)
                self.assertEqual(p.returncode,0,p.stderr)
                self.assertIn(filename,log.read_text())
                self.assertEqual(len(downloads.read_text().splitlines()),2)
                self.assertFalse(list(base.glob("download.*")))
                log.unlink()
                sums.write_text(f"{'0'*64}  {filename}\n")
                p=subprocess.run(args,capture_output=True,text=True,timeout=5)
                self.assertNotEqual(p.returncode,0)
                self.assertIn("SHA-256 mismatch",p.stderr)
                self.assertFalse(log.exists())
                self.assertFalse(list(base.glob("download.*")))
                sums.write_text(f"{digest}  {filename}\n{digest}  {filename}\n")
                p=subprocess.run(args,capture_output=True,text=True,timeout=5)
                self.assertNotEqual(p.returncode,0)
                self.assertIn("ambiguous package checksum",p.stderr)
                self.assertFalse(log.exists())
                self.assertFalse(list(base.glob("download.*")))

    def test_https_and_integrity_guards(self):
        s=(ROOT/"install.sh").read_text()
        self.assertIn("--proto '=https' --proto-redir '=https'",s)
        self.assertIn("https://github.com/Nikolai752/nightfall-doctor/releases/download/$tag",s)
        self.assertIn('SHA-256 mismatch; nothing installed.',s)
        self.assertIn('mktemp -d',s)
        self.assertNotIn('--insecure',s)
if __name__=="__main__":
    unittest.main()
