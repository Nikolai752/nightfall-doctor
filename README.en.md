# Nightfall Doctor

![Nightfall Doctor — 37 checks, nine categories](docs/assets/banner.svg)

**Read-only, self-hosted OpenWrt diagnostics.** A standalone companion to Nightfall, with no theme dependency, cloud service or background daemon.

Status: `0.1.0` release candidate, not yet published. Russian-first UI with English language selector. OpenWrt 25.12.6 diagnostics, APK installation/removal/reinstallation, and SDK APK/IPK builds have been verified. The tester confirmed the mobile interface and default LuCI theme look good; native IPK installation on 24.10 and browser-specific history restoration remain pending.

## What works in the prototype

- Local checks: available `/overlay` space (when separately mounted), available RAM, IPv4/IPv6 default routes in the main table, presence of `apk`/`opkg` and `ubus` executables.
- Local WAN/LAN interface status (standard logical names only), and presence of the standard inet fw4 table. Missing interfaces are unknown, and table presence is not proof of firewall safety.
- Local procd instance state for dnsmasq and odhcpd, and aggregate netifd radio state. Missing or intentionally disabled radios are not treated as faults. This does not establish DHCP lease delivery or AP functionality.
- Optional active checks: router-originated ICMP to `1.1.1.1` and DNS lookup of `example.com` using the router resolver. Each uses a four-second timeout when available.
- Narrow rpcd API, LuCI page under **Status → Nightfall Doctor**, explicit scan buttons, JSON export with fixed fields and no raw system logs, addresses, tokens or configuration dumps.
- No automatic fixes, configuration writes or package modifications during a scan. No persistent data or background activity.

A successful ping, DNS lookup or default route is not proof of client connectivity or correct policy routing. A missing IPv6 route can be intentional. The package-manager and ubus checks establish presence only, not service health. The space and memory thresholds are indicative and not device-specific.

Extended local diagnostics: per-core one-minute load (not CPU utilization), maximum readable thermal-zone temperature without universal overheat thresholds, conntrack occupancy, tmpfs free space, overlay mount mode and source type, and USB-backed sd/sr mount entry count. Block-backed overlay does not prove extroot; USB absence is optional.

## Dashboard

The actual dashboard was visually checked on desktop and phone with the default LuCI theme and Nightfall. A gallery of real screenshots is being prepared; mockups are not used in place of device captures.

Responsive status cards, a coverage indicator, categorized checks and issue/unverified filters. A partial scan never claims full health. JSON exports contain the complete validated report regardless of filtering.

Summary cards filter by status, categories collapse, and the issues panel provides explanations and safe recommendations. Elapsed time is measured in the browser including RPC overhead; the running indicator is indeterminate. Repeat uses the last selected mode.

Compact check tiles open a detail dialog. Numeric checks show a chart and min/mean/max of up to 30 manual measurements in the current page; opt-in browser storage survives a page reload; no router-side history or background collector is introduced. Non-numeric checks show findings and explanations instead of artificial graphs.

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

Copy or link `luci-app-nightfall-doctor` into the applications directory of the LuCI feed in a matching OpenWrt SDK/buildroot. Install the feed package, select it in `make menuconfig`, and build it with the matching OpenWrt toolchain. Package format depends on the selected release (IPK or APK). CI has produced test APK and IPK archives; package lifecycle and release signing/trust are not yet verified.

```sh
python3 tests/test_scan.py
node --check luci-app-nightfall-doctor/htdocs/luci-static/resources/view/nightfall-doctor/overview.js
msgfmt --check -o /dev/null luci-app-nightfall-doctor/po/ru/nightfall-doctor.po
```

Local tests need BusyBox, Python 3, Node.js and gettext. CI configuration is in `.github/workflows/ci.yml`. The initial GitHub Actions run passed.

[Русский — основная документация](README.md) · [Roadmap](docs/ROADMAP.md) · [Security model](docs/SECURITY.md).

License: Apache-2.0, matching the existing Nightfall OpenWrt project.

An absent usable IPv6 default route in the main table is reported as unknown, not as a confirmed fault. Conntrack occupancy uses procfs reads and hundredths of a percent.

## Experimental expanded build

37 checks in nine groups: USB mount aggregates, external USB overlay indication, inode/swap, three-packet ICMP RTT/loss, log error counts, optional WireGuard/Steer/Podkop/OpenVPN detection and Collector freshness. These are bounded, read-only indications, not filesystem repair, tunnel reachability, handshake or route verification. Raw logs and identifiers are not exported. Collector latency history is explicitly requested and kept separate from Doctor manual probes. The interactive chart has an axis, cursor and keyboard/touch range selector. Opt-in browser history retains at most 30 validated reports across reloads; no router-side persistence, automatic polling or cross-device synchronization. Chromium fixture tests cover 1440/390/320 px; real LuCI mobile/default-theme visual validation passed; exact browser version and history restoration remain to be verified.

Release readiness: [checklist](docs/RELEASE.md), [changelog](CHANGELOG.md), [SDK package CI](https://github.com/Nikolai752/nightfall-doctor/actions/workflows/packages.yml). UBIFS without a usable inode capacity is not applicable; the fixed log breakdown does not expose raw messages.

Recognized BusyBox crond routine launch messages logged at cron.err are excluded from the error count and reported separately. Other error-level entries, including Steer warnings, remain visible.

For local package installation, use `sh install.sh /tmp/PACKAGE SHA256` with the independently verified digest. Explicit `--allow-unsigned` is intended only for trusted local APK testing. The script refuses unmanaged Doctor files; uninstall the matching manual build first. Use `sh uninstall.sh` to remove the packaged copy. See [package test and ACL checklist](docs/PACKAGE-TEST.md).
