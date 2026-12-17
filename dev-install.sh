#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
set -eu
[ "$(id -u)" = 0 ] || { echo 'Run as root.' >&2; exit 1; }
[ -f /etc/openwrt_release ] && [ -d /www/luci-static/resources ] && [ -x /etc/init.d/rpcd ] || { echo 'OpenWrt with LuCI/rpcd is required.' >&2; exit 1; }
cd "$(dirname "$0")/luci-app-nightfall-doctor"
files='root/usr/libexec/nightfall-doctor
root/usr/libexec/nightfall-doctor-checks
root/usr/libexec/rpcd/luci.nightfall-doctor
root/usr/share/luci/menu.d/luci-app-nightfall-doctor.json
root/usr/share/rpcd/acl.d/luci-app-nightfall-doctor.json
htdocs/luci-static/resources/view/nightfall-doctor/overview.js
htdocs/luci-static/resources/view/nightfall-doctor/dashboard.css
htdocs/luci-static/resources/view/nightfall-doctor/logo.svg'
dest() { case "$1" in root/*) printf '/%s\n' "${1#root/}" ;; htdocs/*) printf '/www/%s\n' "${1#htdocs/}" ;; esac; }
for src in $files; do
    target=$(dest "$src")
    [ -f "$src" ] || { echo "Missing source: $src" >&2; exit 1; }
    [ ! -e "$target" ] && [ ! -L "$target" ] || { echo "Refusing to overwrite: $target" >&2; exit 1; }
done
created=''
rollback() { for f in $created; do rm -f "$f"; done; }
trap 'rollback' EXIT
trap 'exit 1' HUP INT TERM
umask 022
for src in $files; do
    target=$(dest "$src")
    mkdir -p "$(dirname "$target")"
    # noclobber prevents overwriting a file created after preflight.
    (set -C; : > "$target")
    created="$created $target"
    cat "$src" > "$target"
    case "$src" in root/usr/libexec/nightfall-doctor|root/usr/libexec/rpcd/*) chmod 755 "$target" ;; *) chmod 644 "$target" ;; esac
done
trap - EXIT HUP INT TERM
printf '%s\n' 'Development files installed. Run the CLI check, then restart rpcd manually.'
