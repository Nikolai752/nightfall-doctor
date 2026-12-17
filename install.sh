#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
# Install a previously downloaded package only; no curl-to-shell or global trust changes.
set -eu
PATH=/usr/sbin:/usr/bin:/sbin:/bin
export PATH
fail() { printf '%s\n' "$*" >&2; exit 1; }
usage() { printf '%s\n' 'Usage: sh install.sh [--allow-unsigned] /path/to/doctor.apk|ipk SHA256' '       sh install.sh [--allow-unsigned] --github [vX.Y.Z]' 'Downloads the requested release (default v0.3.0) over HTTPS and verifies SHA256SUMS.' 'Use --allow-unsigned only for a trusted, verified APK.'; }
if [ "$#" = 1 ] && [ "$1" = --help ]; then usage; exit 0; fi
unsigned=0
if [ "$#" -gt 0 ] && [ "$1" = --allow-unsigned ]; then unsigned=1; shift; fi
github=0
if [ "$#" -gt 0 ] && [ "$1" = --github ]; then
    github=1; shift
    [ "$#" -le 1 ] || { usage >&2; exit 2; }
    tag=${1:-v0.3.0}
    printf '%s\n' "$tag" | grep -Eq '^v(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5}) || fail 'Run as root.'
[ -f /etc/openwrt_release ] && [ -d /www/luci-static/resources ] && [ -x /etc/init.d/rpcd ] || fail 'OpenWrt with LuCI/rpcd is required.'
if [ "$github" = 1 ]; then
    command -v curl >/dev/null 2>&1 || fail 'curl and trusted CA certificates are required for HTTPS installation.'
    version=${tag#v}
    if command -v apk >/dev/null 2>&1; then
        filename="luci-app-nightfall-doctor-$version-r1.apk"
        apk info -e luci-base >/dev/null 2>&1 && apk info -e rpcd >/dev/null 2>&1 || fail 'Install LuCI and rpcd first.'
    elif command -v opkg >/dev/null 2>&1; then
        [ "$unsigned" = 0 ] || fail '--allow-unsigned is only for local APK.'
        filename="luci-app-nightfall-doctor_${version}-r1_all.ipk"
    else fail 'Neither apk nor opkg was found.'; fi
    umask 077
    work=$(mktemp -d /tmp/nightfall-doctor-install.XXXXXX) || fail 'Cannot create private download directory.'
    trap 'rm -rf "$work"' EXIT
    trap 'exit 1' HUP INT TERM
    base="https://github.com/Nikolai752/nightfall-doctor/releases/download/$tag"
    download() { curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' --connect-timeout 10 --max-time 120 --retry 2 --max-filesize 2097152 -o "$2" "$1"; }
    printf '%s\n' "Downloading Nightfall Doctor $tag ($filename) from GitHub..."
    download "$base/SHA256SUMS" "$work/SHA256SUMS" || fail 'Cannot download release checksums.'
    digest=$(awk -v name="$filename" '$2==name||$2=="*"name{if(NF!=2||length($1)!=64||$1!~/^[0-9a-f]+$/)bad=1;else{n++;d=$1}}END{if(!bad&&n==1)print d;else exit 1}' "$work/SHA256SUMS") || fail 'Missing or ambiguous package checksum.'
    download "$base/$filename" "$work/$filename" || fail 'Cannot download release package.'
    set -- "$work/$filename" "$digest"
fi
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
 || fail 'Invalid release tag.'
else
    [ "$#" = 2 ] || { usage >&2; exit 2; }
fi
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
