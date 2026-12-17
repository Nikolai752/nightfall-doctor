#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
# Package-manager installation only. Never delete unowned files.
set -eu
PATH=/usr/sbin:/usr/bin:/sbin:/bin
export PATH
if [ "$#" = 1 ] && [ "$1" = --help ]; then printf '%s\n' 'Usage: sh uninstall.sh (remove the packaged Doctor only)'; exit 0; fi
[ "$#" = 0 ] || exit 2
[ "$(id -u)" = 0 ] && [ -f /etc/openwrt_release ] || { echo 'OpenWrt root required.' >&2; exit 1; }
if command -v apk >/dev/null 2>&1; then
    apk info -e luci-app-nightfall-doctor >/dev/null 2>&1 || { echo 'Doctor is not installed as an APK; use its original dev-uninstall.sh for a manual installation.' >&2; exit 1; }
    apk del luci-app-nightfall-doctor
elif command -v opkg >/dev/null 2>&1; then
    opkg status luci-app-nightfall-doctor 2>/dev/null | awk '$1=="Status:" && $NF=="installed"{ok=1} END{exit !ok}' || { echo 'Doctor is not installed as an IPK; use its original dev-uninstall.sh for a manual installation.' >&2; exit 1; }
    opkg remove luci-app-nightfall-doctor
else echo 'No supported package manager.' >&2; exit 1
fi
printf '%s\n' 'Packaged Doctor removed. Reopen LuCI; saved browser history must be cleared in the browser.'
