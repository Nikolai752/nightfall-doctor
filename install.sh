#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
# Install a previously downloaded package only; no curl-to-shell or global trust changes.
set -eu
PATH=/usr/sbin:/usr/bin:/sbin:/bin
export PATH
fail() { printf '%s\n' "$*" >&2; exit 1; }
usage() { printf '%s\n' 'Usage: sh install.sh [--allow-unsigned] /path/to/doctor.apk|ipk SHA256' 'Use --allow-unsigned only for a trusted, independently checked local APK.'; }
if [ "$#" = 1 ] && [ "$1" = --help ]; then usage; exit 0; fi
unsigned=0
if [ "$#" -gt 0 ] && [ "$1" = --allow-unsigned ]; then unsigned=1; shift; fi
[ "$#" = 2 ] || { usage >&2; exit 2; }
[ "$(id -u)" = 0 ] || fail 'Run as root.'
[ -f /etc/openwrt_release ] && [ -d /www/luci-static/resources ] && [ -x /etc/init.d/rpcd ] || fail 'OpenWrt with LuCI/rpcd is required.'
case "$1" in /*) package=$1 ;; *) package="$PWD/$1" ;; esac
[ -f "$package" ] && [ ! -L "$package" ] || fail 'Package must be a regular local file, not a symlink.'
expected=$2
case "$expected" in ''|*[!0-9a-f]*) fail 'Expected SHA-256 must be lowercase hex.' ;; esac
[ "${#expected}" = 64 ] || fail 'Expected SHA-256 must be 64 hex characters.'
actual=$(sha256sum "$package") || fail 'Cannot calculate SHA-256.'
[ "${actual%% *}" = "$expected" ] || fail 'SHA-256 mismatch; nothing installed.'
name=${package##*/}
if command -v apk >/dev/null 2>&1; then
    manager=apk
    case "$name" in luci-app-nightfall-doctor-*.apk) ;; *) fail 'This system requires the Doctor APK.' ;; esac
    apk info -e luci-base >/dev/null 2>&1 && apk info -e rpcd >/dev/null 2>&1 || fail 'Install LuCI and rpcd from official repositories first.'
    installed=0; apk info -e luci-app-nightfall-doctor >/dev/null 2>&1 && installed=1
elif command -v opkg >/dev/null 2>&1; then
    manager=opkg
    [ "$unsigned" = 0 ] || fail '--allow-unsigned is only for local APK testing.'
    case "$name" in luci-app-nightfall-doctor_*.ipk) ;; *) fail 'This system requires the Doctor IPK.' ;; esac
    is_installed() { opkg status "$1" 2>/dev/null | awk '$1=="Status:" && $NF=="installed"{ok=1} END{exit !ok}'; }
    is_installed luci-base && is_installed rpcd || fail 'Install LuCI and rpcd from official repositories first.'
    installed=0; is_installed luci-app-nightfall-doctor && installed=1
else fail 'Neither apk nor opkg was found.'
fi
if [ "$installed" = 0 ]; then
    for target in /usr/libexec/nightfall-doctor /usr/libexec/nightfall-doctor-checks /usr/libexec/rpcd/luci.nightfall-doctor /usr/share/luci/menu.d/luci-app-nightfall-doctor.json /usr/share/rpcd/acl.d/luci-app-nightfall-doctor.json /www/luci-static/resources/view/nightfall-doctor/overview.js /www/luci-static/resources/view/nightfall-doctor/dashboard.css /www/luci-static/resources/view/nightfall-doctor/logo.svg; do
        [ ! -e "$target" ] && [ ! -L "$target" ] || fail "Existing unmanaged file: $target. Remove the manual installation using its original dev-uninstall.sh."
    done
fi
if [ "$manager" = apk ]; then
    if [ "$unsigned" = 1 ]; then
        printf '%s\n' 'Installing a verified-by-checksum local APK without a trusted signature for this transaction only.'
        apk add --no-network --allow-untrusted "$package"
    else
        apk add --no-network "$package"
    fi
else
    opkg install "$package"
fi
printf '%s\n' 'Package installed. Reopen LuCI; run /usr/libexec/nightfall-doctor for a local diagnostic.'
