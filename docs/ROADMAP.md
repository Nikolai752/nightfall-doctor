# Roadmap

## 0.1.0 — MVP
- [x] Local scanner and optional bounded network checks.
- [x] Restricted RPC interface, LuCI view, minimal JSON report.
- [x] BusyBox fixture tests and CI workflow definition.
- [ ] Real device smoke test (OpenWrt 24.10 and 25.12), including LuCI RPC transport and permissions.
- [ ] SDK package builds, apk/ipk installation and removal tests, compiled translations.
- [ ] Browser/mobile UI checks across stock LuCI and Nightfall.

## 0.2 — Networking and system health
WAN/LAN interface status, DHCP and DNS checks, firewall4 health, storage breakdown, time synchronization, USB and service diagnostics. Keep probes bounded and distinguish missing capability from failure.

## 0.3 — Routing adapters
Optional independent adapters for Steer, WireGuard and other policy routing components, based on their documented interfaces. Detect supported versions; distinguish router-originated probes, observed client traffic and route predictions. Never require a particular VPN manager.

## 0.4 — Reports and integration
Versioned shareable reports, preview, redaction regression tests, compatibility matrix, Russian/English/Chinese localization, optional Nightfall links. No automatic external uploads.

## Later
Consider safe, individually approved remediation only after read-only diagnostics are mature. Automatic repair and remote access are outside the initial scope.
