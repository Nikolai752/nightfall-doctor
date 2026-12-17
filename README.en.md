# Nightfall Doctor

![Nightfall Doctor — 100 checks, nine categories](docs/assets/banner.svg)

[![CI](https://github.com/Nikolai752/nightfall-doctor/actions/workflows/ci.yml/badge.svg)](https://github.com/Nikolai752/nightfall-doctor/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue)](LICENSE)

[Русский](README.md) · **English**

**Read-only, self-hosted OpenWrt diagnostics.** A standalone companion to Nightfall, with no theme dependency, cloud service or background daemon.

First release: [v0.1.0](https://github.com/Nikolai752/nightfall-doctor/releases/tag/v0.1.0), 17 December 2026. Russian-first UI with English language selector. OpenWrt 25.12.6 diagnostics, APK installation/removal/reinstallation, and SDK APK/IPK builds have been verified. The tester confirmed the mobile interface and default LuCI theme look good; native IPK installation on 24.10 and browser-specific history restoration remain pending.

<p align="center">
  <a href="docs/screenshots/README.md"><img src="docs/screenshots/overview-preview.webp" alt="Nightfall Doctor v0.1.0 — actual desktop and mobile dashboard" width="100%"></a>
</p>

<p align="center">
  <a href="docs/screenshots/README.md">All screenshots</a> ·
  <a href="#compatibility">Compatibility</a> ·
  <a href="#package-installation">Installation</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

## Features

> **v0.3.0 — Advanced Network & Security:** 100 checks, expanded security, VPN, Wi-Fi, storage and integrations. CI and SDK builds are required for publication; new hardware validation is pending. Previous stable release: v0.2.0.

> **[v0.2.0 Advanced Diagnostics](https://github.com/Nikolai752/nightfall-doctor/releases/tag/v0.2.0)** — 75 checks, expanded detail windows and connection overview. APK upgrade and all 75 CLI results were verified on OpenWrt 25.12.6 (0.64 s local, 5.91 s network). Native IPK, real-device UI and worst-case RPC timeouts remain unverified. [Release notes](docs/RELEASE-NOTES-v0.2.0.md).

### New in v0.2.0

- 38 new checks: 8 baseline network/system measurements, 10 system/TCP indicators and 20 Wi-Fi, DNS/DHCP and routing observations.
- Four detail panes per check: Details, History, Analysis and Technical. Recorded measurements and related checks come from the selected report.
- Logical WAN → default route → gateway → public ICMP → DNS overview, not a traceroute or proof of client/VPN routing.
- Existing 0.1.0/0.1.0-dev reports retain their original 37 results; missing measurements are never fabricated.
- No addresses, device names, VPN keys or raw logs in exported JSON. Clock plausibility is not NTP synchronization, cumulative counters are not live packet loss, and configured MTU is not path MTU.

### Base capabilities

- Local checks: available `/overlay` space (when separately mounted), available RAM, IPv4/IPv6 default routes in the main table, presence of `apk`/`opkg` and `ubus` executables.
- Local WAN/LAN interface status (standard logical names only), and presence of the standard inet fw4 table. Missing interfaces are unknown, and table presence is not proof of firewall safety.
- Local procd instance state for dnsmasq and odhcpd, and aggregate netifd radio state. Missing or intentionally disabled radios are not treated as faults. This does not establish DHCP lease delivery or AP functionality.
- Optional active checks: router-originated ICMP to `1.1.1.1`, DNS lookup of `example.com` using the router resolver, and a short bounded gateway probe when a unique IPv4 main-table next-hop is available. RTT variation and DNS time reuse existing probes.
- Narrow rpcd API, LuCI page under **Status → Nightfall Doctor**, explicit scan buttons, JSON export with fixed fields and no raw system logs, addresses, tokens or configuration dumps.
- No automatic fixes, configuration writes or package modifications during a scan. No router-side persistent data or background activity.

A successful ping, DNS lookup or default route is not proof of client connectivity or correct policy routing. A missing IPv6 route can be intentional. The package-manager and ubus checks establish presence only, not service health. The space and memory thresholds are indicative and not device-specific.

Extended local diagnostics: per-core one-minute load (not CPU utilization), maximum readable thermal-zone temperature without universal overheat thresholds, conntrack occupancy, tmpfs free space, overlay mount mode and source type, and USB-backed sd/sr mount entry count. Block-backed overlay does not prove extroot; USB absence is optional.

## Dashboard

The actual dashboard was visually checked on desktop and phone with the default LuCI theme and Nightfall. These are device captures of Nightfall Doctor v0.1.0 on OpenWrt 25.12.6, not mockups. Screenshots have been aligned and cropped at UI boundaries; measured values have not been changed.

### Desktop

[![Network diagnostics](docs/screenshots/desktop-network.webp)](docs/screenshots/desktop-network.webp)

[System and storage](docs/screenshots/desktop-system-storage.webp) · [Network, DNS and Wi-Fi](docs/screenshots/desktop-network-dns-wifi.webp) · [VPN, logs and Collector](docs/screenshots/desktop-vpn-logs-collector.webp)

### Mobile

<p align="center">
  <a href="docs/screenshots/mobile-overview-system.webp"><img src="docs/screenshots/mobile-overview-system.webp" alt="Mobile overview and system" width="48%"></a>
  <a href="docs/screenshots/mobile-storage-network.webp"><img src="docs/screenshots/mobile-storage-network.webp" alt="Mobile storage and network" width="48%"></a>
</p>

**[Open the full screenshot gallery →](docs/screenshots/README.md)**

### Controls and findings

Responsive status cards, a coverage indicator, categorized checks and issue/unverified filters. A partial scan never claims full health. JSON exports contain the complete validated report regardless of filtering.

Summary cards filter by status, categories collapse, and the issues panel provides explanations and safe recommendations. Elapsed time is measured in the browser including RPC overhead; the running indicator is indeterminate. Repeat uses the last selected mode.

Compact check tiles open a four-pane detail dialog with recorded measurements, related checks, explanations, recommendations and technical sources. Numeric checks show a chart and min/mean/max of up to 30 manual measurements in the current page; opt-in browser storage survives a page reload; no router-side history or background collector is introduced. Non-numeric checks show findings and explanations instead of artificial graphs.

## Compatibility

Target releases: OpenWrt 24.10 (opkg) and 25.12 (apk), with LuCI and rpcd installed. The APK is noarch and the IPK is all; there are no architecture-specific executables. Native APK tests passed on OpenWrt 25.12.6; native IPK tests on 24.10 are still pending.

## Package installation

### Automatic download and installation of v0.3.0

On OpenWrt with LuCI, rpcd, curl and trusted CA certificates, download and inspect the official GitHub installer, then run:

```sh
curl -fL --proto '=https' --proto-redir '=https' https://github.com/Nikolai752/nightfall-doctor/releases/download/v0.3.0/install.sh -o /tmp/nightfall-doctor-install.sh
# APK: explicit approval for a verified but untrusted package signature
sh /tmp/nightfall-doctor-install.sh --allow-unsigned --github v0.3.0
# IPK: use instead on OpenWrt 24.10
# sh /tmp/nightfall-doctor-install.sh --github v0.3.0
```

The installer selects APK/IPK, downloads only the requested tag, verifies SHA-256 and installs the package. TLS stays enabled; temporary files are cleaned up. A checksum from the same release is not a trusted signature. No background updates.


Download the matching package from [release v0.2.0](https://github.com/Nikolai752/nightfall-doctor/releases/tag/v0.2.0) and transfer it to `/tmp` on your router.

| OpenWrt | Package | Device validation |
| --- | --- | --- |
| 25.12 | [APK](https://github.com/Nikolai752/nightfall-doctor/releases/download/v0.2.0/luci-app-nightfall-doctor-0.2.0-r1.apk) | Tested on 25.12.6 |
| 24.10 | [IPK](https://github.com/Nikolai752/nightfall-doctor/releases/download/v0.2.0/luci-app-nightfall-doctor_0.2.0-r1_all.ipk) | SDK 24.10.7; native installation pending |

[SHA256SUMS](https://github.com/Nikolai752/nightfall-doctor/releases/download/v0.2.0/SHA256SUMS) · [install.sh](https://github.com/Nikolai752/nightfall-doctor/releases/download/v0.2.0/install.sh) · [uninstall.sh](https://github.com/Nikolai752/nightfall-doctor/releases/download/v0.2.0/uninstall.sh)

Verify its SHA-256 against a trusted checksum before installation. Do not disable signature verification globally or add temporary build keys to the system trust store.

For local package installation, use `sh install.sh /tmp/PACKAGE SHA256` with the independently verified digest. Explicit `--allow-unsigned` is intended only for trusted local APK testing. The script refuses unmanaged Doctor files; uninstall the matching manual build first. Use `sh uninstall.sh` to remove the packaged copy. See [package test and ACL checklist](docs/PACKAGE-TEST.md).

## Development test on a router

Do not install over an existing packaged copy. Copy the extracted project directory to `/tmp` on a test OpenWrt router via SCP. Run as root inside the directory:

```sh
sh dev-install.sh
/usr/libexec/nightfall-doctor
/etc/init.d/rpcd restart
ubus call luci.nightfall-doctor scan '{}'
```

Restarting rpcd may invalidate the current LuCI session; log in again. Open **Status → Nightfall Doctor**. The optional CLI network test is `/usr/libexec/nightfall-doctor --network`. The dashboard includes a built-in Russian and English locale; no separate language package is necessary for the dashboard.

Remove this development installation with `sh dev-uninstall.sh` from the same unmodified source directory, then restart rpcd again. The uninstall script refuses to remove changed files. Reboot is not required in the expected configuration. If the menu is stale after logging in, clear the LuCI cache using your normal administrator procedure.

## Build and tests

Copy or link `luci-app-nightfall-doctor` into the applications directory of the LuCI feed in a matching OpenWrt SDK/buildroot. Install the feed package, select it in `make menuconfig`, and build it with the matching OpenWrt toolchain. Package format depends on the selected release (IPK or APK). CI has produced test APK and IPK archives; native APK installation, removal and reinstallation were verified on OpenWrt 25.12.6. Native IPK installation and trusted release signatures remain unverified.

```sh
python3 tests/test_scan.py
node --check luci-app-nightfall-doctor/htdocs/luci-static/resources/view/nightfall-doctor/overview.js
msgfmt --check -o /dev/null luci-app-nightfall-doctor/po/ru/nightfall-doctor.po
```

Local tests need BusyBox, Python 3, Node.js and gettext. CI configuration is in `.github/workflows/ci.yml`. The initial GitHub Actions run passed.

[Русский — основная документация](README.md) · [Roadmap](docs/ROADMAP.md) · [Security model](docs/SECURITY.md).

License: Apache-2.0, matching the existing Nightfall OpenWrt project.

An absent usable IPv6 default route in the main table is reported as unknown, not as a confirmed fault. Conntrack occupancy uses procfs reads and hundredths of a percent.

## Extended diagnostics

37 checks in nine groups: USB mount aggregates, external USB overlay indication, inode/swap, three-packet ICMP RTT/loss, log error counts, optional WireGuard/Steer/Podkop/OpenVPN detection and Collector freshness. These are bounded, read-only indications, not filesystem repair, tunnel reachability, handshake or route verification. Raw logs and identifiers are not exported. Collector latency history is explicitly requested and kept separate from Doctor manual probes. The interactive chart has an axis, cursor and keyboard/touch range selector. Opt-in browser history retains at most 30 validated reports across reloads; no router-side persistence, automatic polling or cross-device synchronization. Chromium fixture tests cover 1440/390/320 px; real LuCI mobile/default-theme visual validation passed; exact browser version and history restoration remain to be verified.

Release readiness: [checklist](docs/RELEASE.md), [changelog](CHANGELOG.md), [SDK package CI](https://github.com/Nikolai752/nightfall-doctor/actions/workflows/packages.yml). UBIFS without a usable inode capacity is not applicable; the fixed log breakdown does not expose raw messages.

Recognized BusyBox crond routine launch messages logged at cron.err are excluded from the error count and reported separately. Other error-level entries, including Steer warnings, remain visible.


Ten additional local checks: kernel tasks, blocked tasks, OOM kills, dirty memory, kernel file handle usage, local TCP sockets, TCP retransmissions, TCP ListenDrops, IPv4 and IPv6 forwarding. Cumulative counters do not establish current faults. Earlier 45-check development reports are accepted only in saved history.

Twenty further passive priority checks: seven Wi-Fi (disabled/pending radios, AP/STA interfaces, operating frequencies, station associations, width), six DNS/DHCP (DNS UDP/TCP sockets, DHCPv4/v6 sockets, current/expired leases), seven routing (IPv4/IPv6 main tables and policy rules, unresolved neighbors, WAN address counts). Aggregate-only, no external probes, RF scan or identifier export. Missing tools or partial evidence are not treated as faults. Saved 45- and 55-check development reports retain their original contents.
