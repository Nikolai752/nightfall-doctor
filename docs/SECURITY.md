# Security model

The scanner has a fixed command set, fixed probe targets and bounded active probes. It does not evaluate request data or invoke a caller-supplied path. The rpcd executable exposes only `scan` and `scan_network`; the ACL grants only those methods to appropriately authorized LuCI sessions. No shell/file.exec permission is granted by this package. The browser does not insert raw command output into HTML.

Local scans make no deliberate external network requests. Active scans disclose ordinary network metadata to a public ping target and the configured DNS resolver. These scans are authorized through the same diagnostic read ACL; administrators should not delegate that ACL to untrusted users. There is currently no cross-session rate limit. No raw device identifiers, IP addresses, routes, configuration values, logs, or tokens are exported; free space, free RAM, package-manager type and diagnostic states remain visible. Review any exported report before sharing. There are no automatic uploads.

The development installer is not a package manager and should only be used on a test router. Production packaging, real-device ACL verification, rpcd timeout behavior and concurrency testing are release gates.

The interface checks invoke only the fixed netifd status methods for wan and lan, with ubus timeouts, and extract only the up flag. The firewall check reads table names using a bounded nft command and reports only presence of inet fw4. No addresses, table names from custom firewalls, or raw output are exported; these are not security audits.

Service checks call procd service list with only fixed service names, then extract instance running flags. Wireless checks read netifd radio up flags. No raw RPC replies, service arguments, SSIDs, radio names or client identifiers are exported. No packet capture or client probes are performed. CLI ubus timeouts bound each call; the full scan may exceed the default rpcd timeout if several calls stall. Real-device timeout and concurrency checks are still release gates.

Extended checks read fixed procfs/sysfs paths and aggregate numeric measurements; USB mount detection resolves only block-device symlinks. No raw device names, mount paths or conntrack entries are exported. No disk repair or filesystem writes are attempted.
