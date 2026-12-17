#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
set -eu
[ "$(id -u)" = 0 ] || { echo 'Run as root.' >&2; exit 1; }
[ -f /etc/openwrt_release ] || { echo 'OpenWrt required.' >&2; exit 1; }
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
    if [ -e "$target" ] || [ -L "$target" ]; then
        [ ! -L "$target" ] && [ -f "$target" ] && cmp -s "$src" "$target" || { echo "Refusing to remove changed file: $target" >&2; exit 1; }
    fi
done
for src in $files; do rm -f "$(dest "$src")"; done
printf '%s\n' 'Development files removed. Restart rpcd manually.'
