'use strict';
'require view';
'require rpc';

// SPDX-License-Identifier: Apache-2.0
var localScan = rpc.declare({ object: 'luci.nightfall-doctor', method: 'scan' });
var networkScan = rpc.declare({ object: 'luci.nightfall-doctor', method: 'scan_network' });
var logSummary = rpc.declare({ object: 'luci.nightfall-doctor', method: 'log_summary' });
var collectorHistory = rpc.declare({ object: 'luci.nightfall-doctor', method: 'collector_history' });

var labels = {
    cpu_pressure: "CPU pressure (10 s)",
    memory_pressure: "Memory pressure (10 s)",
    io_pressure: "I/O pressure (10 s)",
    entropy: "Available kernel entropy",
    block_entries: "Block statistics entries",
    block_reads: "Completed block reads",
    block_writes: "Completed block writes",
    block_inflight: "Block I/O in progress",
    wifi_weak: "Weak Wi-Fi associations",
    wifi_retries: "Wi-Fi transmission retries",
    ssh_port: "TCP listeners on SSH port 22",
    http_port: "TCP listeners on HTTP port 80",
    https_port: "TCP listeners on HTTPS port 443",
    upnp: "UPnP service instances",
    wan_accept: "WAN zones with input ACCEPT",
    firewall_redirects: "Configured firewall redirects",
    steer_down: "Inactive Steer outputs",
    wg_peers: "WireGuard peer entries",
    wg_recent: "Recent WireGuard handshakes",
    podkop_instances: "Running Podkop instances",
    zapret: "Running Zapret instances",
    oom_log: "Recent OOM log entries",
    network_log: "Recent network driver log entries",
    observer_entries: "Nightfall DNS Observer entries",
    telegram_component: "Nightfall Telegram storage component",
    wifi_disabled: "Disabled Wi-Fi radios",
    wifi_pending: "Pending Wi-Fi radios",
    wifi_ap: "Wi-Fi access point interfaces",
    wifi_sta: "Wi-Fi station interfaces",
    wifi_channels: "Operating Wi-Fi frequencies",
    wifi_clients: "Wi-Fi station associations",
    wifi_width: "Widest Wi-Fi channel",
    dns_udp: "DNS UDP sockets",
    dns_tcp: "DNS TCP listeners",
    dhcp4_socket: "DHCPv4 server sockets",
    dhcp6_socket: "DHCPv6 server sockets",
    dhcp_leases: "Current DHCPv4 leases",
    dhcp_expired: "Expired DHCPv4 lease entries",
    routes4: "IPv4 main-table routes",
    routes6: "IPv6 main-table routes",
    rules4: "IPv4 policy routing rules",
    rules6: "IPv6 policy routing rules",
    neighbors_unresolved: "Unresolved network neighbors",
    wan_addresses4: "WAN IPv4 addresses",
    wan_addresses6: "WAN IPv6 addresses",
    tasks: "Kernel tasks",
    blocked_tasks: "Blocked tasks",
    oom: "OOM kills",
    dirty_memory: "Dirty memory",
    file_handles: "Kernel file handle usage",
    tcp_established: "TCP established sockets",
    tcp_retransmits: "TCP retransmissions",
    tcp_listen_drops: "TCP listen drops",
    forward4: "IPv4 forwarding",
    forward6: "IPv6 forwarding",
    gateway: "Gateway reachability",
    clock: "System clock",
    uptime: "Router uptime",
    jitter: "RTT variation",
    mtu: "WAN MTU",
    interface_errors: "Interface errors and drops",
    dns_latency: "DNS response time",
    ethernet: "Ethernet links",
    usb_free: 'USB available space',
    usb_usage: 'USB filesystem usage',
    usb_fs: 'USB filesystem type',
    usb_access: 'USB mount mode',
    extroot: 'Overlay on external storage',
    inode: 'Overlay inode usage',
    swap: 'Swap usage',
    latency: 'Internet latency',
    loss: 'Packet loss',
    kernel_log: 'Storage errors in kernel log',
    system_log: 'System log errors',
    wireguard: 'WireGuard interfaces',
    steer: 'Steer outputs',
    podkop: 'Podkop service',
    openvpn: 'OpenVPN service',
    collector: 'Nightfall Collector',
    load: 'CPU load per core',
    temperature: 'Thermal zones',
    conntrack: 'Connection tracking table',
    tmp: 'Temporary memory filesystem',
    overlay_mode: 'Overlay access mode',
    overlay_backing: 'Overlay storage type',
    usb: 'Mounted USB storage',
    dnsmasq: 'dnsmasq service (DNS/DHCP)', odhcpd: 'odhcpd service (DHCPv6/RA)', wireless: 'Wi-Fi radio state',
    storage: 'Writable flash', memory: 'Available memory',
    route4: 'IPv4 default route', route6: 'IPv6 default route',
    packages: 'Package manager', ubus: 'ubus utility',
    ping: 'Public IPv4 ping', dns: 'DNS lookup',
    wan: 'WAN interface', lan: 'LAN interface', firewall: 'Firewall4 table'
};
var statuses = {
    ok: 'OK', warning: 'Warning', critical: 'Critical',
    unknown: 'Unknown', skipped: 'Not checked'
};
var messages = {
    cpu_pressure_bp: "Share of time during the last ten seconds when at least one task was waiting for CPU, from Linux PSI; not CPU utilization.",
    memory_pressure_bp: "Share of time with at least one task stalled on memory during the last ten seconds; requires kernel PSI.",
    io_pressure_bp: "Share of time with at least one task stalled on I/O during the last ten seconds; not disk utilization.",
    entropy_bits: "Reported entropy estimate in bits; low values alone do not prove a cryptographic failure.",
    block_entry_count: "Number of diskstats rows, including partitions and virtual devices; not a physical disk count.",
    block_read_count: "Sum of completed reads across diskstats rows, including partitions; overlapping counters can double-count I/O.",
    block_write_count: "Sum of completed writes across diskstats rows, including partitions; not bytes written or flash wear.",
    block_inflight_count: "Sum of in-flight operations across diskstats rows at scan time, including partitions; not a latency test.",
    wifi_weak_count: "AP station associations reporting signal at or below -75 dBm. Threshold is indicative; complete data from at most four APs are required.",
    wifi_retry_count: "Sum of station TX retry counters for current AP associations. Historical totals, not a retry rate; complete data required.",
    ssh_listener_count: "Local TCP listeners on standard SSH port 22; custom ports, bind scope and WAN reachability are not checked.",
    http_listener_count: "Local TCP listeners on port 80. The application and external exposure are not established.",
    https_listener_count: "Local TCP listeners on port 443. Certificate, application and external exposure are not established.",
    upnp_running_count: "Number of running miniupnpd instances reported by procd. No inference about mappings or Internet exposure.",
    wan_accept_count: "Number of configured zones named wan with explicit input ACCEPT. Review positive counts; this is not a live exposure test.",
    firewall_redirect_count: "Number of configured redirect sections, including disabled ones; not a count of open ports.",
    steer_down_count: "Outputs explicitly reported down by Steer; standby outputs may be intentional.",
    wg_peer_count: "Count of peer entries returned by latest-handshakes; no public keys or endpoints are exported.",
    wg_recent_count: "Peers with a recorded handshake within 180 seconds; idle peers need not handshake and this is not a connectivity test.",
    podkop_running_count: "Number of running procd instances from the existing Podkop observation; not a tunnel test.",
    zapret_running_count: "Running procd instances of the standard zapret or zapret2 services; other service names are not checked.",
    oom_log_count: "Number of matching OOM-related lines in the last 200 kernel log lines; not a lifetime kill count.",
    network_log_count: "Number of matching NETDEV WATCHDOG or transmit timeout lines in the last 200 kernel log lines; not a full log audit.",
    observer_entry_count: "Count of unexpired entries in the standard volatile IPv4/general Observer map; absence or empty map does not prove a fault.",
    telegram_component_present: "Presence of the standard Telegram storage helper; does not establish bot status, routing or API connectivity.",
    wifi_disabled_count: "Number of radios explicitly marked disabled by netifd; intentional disabling is not a fault.",
    wifi_pending_count: "Number of radios marked pending by netifd. Repeat the scan if this persists.",
    wifi_ap_count: "Number of AP-mode interfaces visible to iw; this does not prove that clients can connect.",
    wifi_sta_count: "Number of managed-mode interfaces visible to iw; association or upstream connectivity is not verified.",
    wifi_channel_count: "Number of distinct reported operating frequencies, not a scan of nearby networks or interference.",
    wifi_client_count: "Sum of observed station associations across up to four AP interfaces. This is not a count of unique devices; partial results are not reported.",
    wifi_width_mhz: "Largest reported channel width in MHz. This is not actual throughput or a channel quality measurement.",
    dns_udp_count: "Number of local unconnected UDP sockets on port 53 in readable IPv4 and IPv6 socket tables; the serving interface and reachability are not verified.",
    dns_tcp_count: "Number of local listening TCP sockets on port 53 in readable IPv4 and IPv6 tables; this does not prove DNS responses.",
    dhcp4_socket_count: "Number of local unconnected IPv4 UDP sockets on port 67. A zero count may be normal when DHCP is served elsewhere.",
    dhcp6_socket_count: "Number of local unconnected IPv6 UDP sockets on port 547. DHCPv6 is optional and SLAAC can work without it.",
    dhcp_lease_count: "Unexpired or infinite leases in the default dnsmasq lease file. Not a count of online clients; custom lease paths are not searched.",
    dhcp_expired_count: "Expired entries still present in the default lease file. This is not evidence that DHCP failed.",
    route4_count: "Number of rows in the IPv4 main routing table, including non-default routes. This is not a path or connectivity test.",
    route6_count: "Number of rows in the IPv6 main routing table. An empty table may be intentional.",
    rule4_count: "Number of kernel IPv4 routing rules, including standard rules. Rule contents and VPN traffic paths are not verified.",
    rule6_count: "Number of kernel IPv6 routing rules, including standard rules. Rule contents are not exported or verified.",
    neighbor_unresolved_count: "Combined IPv4 and IPv6 neighbor entries in FAILED or INCOMPLETE state. Transient or stale entries can occur during normal operation.",
    wan_address4_count: "Number of global-scope IPv4 addresses on the netifd WAN L3 device. Global scope does not mean public; no address is exported.",
    wan_address6_count: "Number of global-scope IPv6 addresses on the netifd WAN L3 device; WAN6 may use a different device and delegated prefixes are not checked.",
    task_count: "Total scheduler entities from loadavg, including threads; not just processes.",
    blocked_task_count: "Current tasks waiting for I/O in the kernel; a single sample does not establish a fault.",
    oom_kill_count: "Cumulative OOM kills since boot; review memory pressure and recent logs if the counter grows.",
    dirty_memory_kib: "Memory pages awaiting writeback; compare repeated measurements and storage status.",
    file_handle_bp: "Allocated file handles minus unused handles relative to the system-wide limit; not a per-process limit.",
    tcp_established_count: "TCP sockets in ESTABLISHED or CLOSE-WAIT on the router itself; forwarded client connections are not included.",
    tcp_retransmit_count: "Cumulative local TCP retransmitted segments since boot; this is not a current packet loss rate.",
    tcp_listen_drop_count: "Cumulative local TCP listen drops since boot; compare successive samples before concluding there is congestion.",
    forwarding_state: "Kernel forwarding flag (1 enabled, 0 disabled). Disabled can be intentional; actual routing is not verified.",
    aggregate_unavailable: "The local kernel counter is missing, malformed or outside the supported numeric range.",
    gateway_average_us: "A bounded three-packet probe to the unique IPv4 main-table next-hop. This does not verify the actual path of client or VPN traffic.",
    gateway_no_reply: "The selected gateway did not answer ICMP. It may filter ICMP even while forwarding traffic.",
    gateway_unavailable: "No unique suitable gateway or reliable probe summary is available.",
    clock_plausible: "The router clock is within the indicative 2023–2100 range. NTP synchronization and actual time accuracy are not verified.",
    clock_implausible: "The router clock is outside the indicative 2023–2100 range. Check time synchronization and certificates.",
    clock_unavailable: "The router clock could not be read.",
    uptime_seconds: "Elapsed time since the current kernel boot. Reboot causes and past uptime are not known.",
    uptime_unavailable: "Kernel uptime is unavailable.",
    rtt_variation_us: "Mean absolute RTT difference between consecutive ICMP replies in the existing short probe, not a long-term jitter estimate.",
    variation_unavailable: "Not enough consecutive ICMP replies with readable timestamps.",
    wan_mtu_bytes: "Configured MTU of the reported WAN layer-three device. Path MTU and fragmentation have not been tested.",
    mtu_unavailable: "A readable WAN layer-three MTU is unavailable.",
    net_error_counters: "Cumulative RX/TX errors and drops of visible non-loopback interfaces. Totals can include virtual interfaces and historical events; they are not current packet loss.",
    counters_unavailable: "Interface counters are incomplete or outside the supported numeric range.",
    dns_elapsed_ms: "Elapsed time of the existing successful system resolver lookup, including process overhead and possible cache hits.",
    dns_timing_unavailable: "No successful timed DNS lookup with a reliable monotonic clock.",
    ethernet_links: "Number of active observable physical Ethernet links. Some switch ports and drivers may not expose link information.",
    ethernet_no_link: "No active link among observable Ethernet ports. Unused ports may be intentionally disconnected.",
    ethernet_unavailable: "No sufficiently readable physical Ethernet link information.",
    inode_not_applicable: 'UBIFS has no usable fixed inode capacity on this device. This check is not applicable.',
    usb_free_kib: 'Minimum free space among checked USB mounts (up to four).',
    usb_detail_unavailable: 'USB details could not be read completely.',
    optional_absent: 'Optional component not detected; no fault is implied.',
    filesystem_percent: 'Highest usage of the checked filesystem. At 90%: warning; at 98%: critical.',
    usb_fs_ext2: 'ext2',
    usb_fs_ext3: 'ext3',
    usb_fs_ext4: 'ext4',
    usb_fs_exfat: 'exFAT',
    usb_fs_vfat: 'FAT (vfat)',
    usb_fs_ntfs: 'ntfs',
    usb_fs_ntfs3: 'ntfs3',
    usb_fs_fuseblk: 'FUSE block filesystem',
    usb_fs_btrfs: 'btrfs',
    usb_fs_xfs: 'xfs',
    usb_fs_f2fs: 'f2fs',
    usb_fs_iso9660: 'iso9660',
    usb_fs_udf: 'udf',
    usb_fs_other: 'Other filesystem type',
    usb_fs_mixed: 'Multiple filesystem types',
    usb_read_only: 'At least one checked USB mount is read-only. This may be intentional.',
    usb_read_write: 'All checked USB mounts report read-write mode. No write test was performed.',
    extroot_internal: 'The current /overlay uses internal UBI/MTD; no external overlay is indicated.',
    extroot_usb: 'The current /overlay source resolves to a USB block device. Boot configuration has not been verified.',
    extroot_unverified: 'The origin of /overlay is not established; extroot cannot be confirmed.',
    inode_unavailable: 'The filesystem or df does not expose a usable inode count.',
    swap_percent: 'Allocated swap usage. Swap availability alone is not a health verdict.',
    swap_unavailable: 'Swap counters are unavailable.',
    ping_average_us: 'Average round-trip time from a three-packet router-originated ICMP probe. At 200 ms: indicative warning.',
    probe_summary_unavailable: 'A valid ping summary could not be parsed.',
    packet_loss: 'Loss in this short three-packet probe only, not a long-term estimate.',
    storage_log_count: 'Recognized storage error signatures in the last 200 kernel log lines; entries may be historical.',
    log_unavailable: 'The log could not be read.',
    system_error_count: 'Error-level entries in the latest 200 available system log messages, excluding recognized routine Cron launches. Entries may be historical, including transient Steer warnings.',
    wg_interfaces: 'Number of interfaces reported by wg. Handshakes and peer reachability are not checked.',
    wg_none: 'No WireGuard interface is currently reported.',
    optional_state_unknown: 'The optional component state could not be established.',
    steer_up_count: 'Number of outputs marked up by steer status. Actual traffic and route tables are not verified.',
    steer_no_up: 'No output is reported up; this may be intentional.',
    vpn_service_running: 'Registered service instances are running according to procd; tunnel traffic is not verified.',
    optional_stopped: 'The optional service is stopped; it may be deliberately disabled.',
    optional_partial: 'Some optional service instances are stopped.',
    collector_age: 'Age of the latest compatible Nightfall fine-history sample; this does not prove all collector functions are healthy.',
    collector_stale: 'The latest compatible Nightfall sample is older than two minutes; check the configured sampling interval.',
    ipv6_default_unverified: 'No usable IPv6 default route in the main table. External IPv6 may be disabled or use policy routing; a fault has not been established.',
    load_per_cpu: 'Load average over one minute per online CPU. At or above 100%: possible contention; this is not CPU utilization.',
    load_unavailable: 'CPU load or online CPU count could not be read.',
    thermal_millidegrees: 'Highest readable thermal-zone temperature. Sensor type and safe limits depend on hardware; no overheating verdict is made.',
    thermal_unavailable: 'No readable supported thermal-zone temperature was found.',
    conntrack_percent: 'Current conntrack entries relative to the configured limit. At least 80%: warning; at least 95%: critical.',
    conntrack_basis_points: 'Current conntrack entries relative to the configured limit. At least 80%: warning; at least 95%: critical.',
    conntrack_unavailable: 'Connection tracking counters are unavailable or invalid.',
    tmp_kib: 'Free space on /tmp when mounted as tmpfs. Below 5 MiB: warning; below 2 MiB: critical.',
    tmp_unavailable: 'A separate tmpfs /tmp mount could not be checked.',
    overlay_rw: 'The /overlay mount is marked read-write; actual write operations were not tested.',
    overlay_ro: 'The /overlay mount is read-only. Configuration changes may not persist.',
    overlay_mode_unknown: 'The /overlay mount mode could not be determined.',
    overlay_block: 'The overlay source is a block device. This is not sufficient to establish extroot.',
    overlay_flash: 'The overlay source uses a UBI or MTD device.',
    overlay_backing_unknown: 'The overlay source is missing or not recognized.',
    usb_mount_count: 'Number of mounted sd/sr device entries resolved through a USB bus. Disk health and free space are not checked.',
    usb_none: 'No mounted USB sd/sr devices detected; this is optional and not a fault.',
    usb_unavailable: 'USB storage mount information could not be determined reliably.',
    service_tools_unavailable: 'ubus or jsonfilter is unavailable; service state was not checked.',
    service_unavailable: 'No readable registered service instances. This service may be absent, disabled or replaced by another implementation.',
    service_running: 'All reported service instances are running according to procd. DNS and DHCP functionality is not established by this check.',
    service_stopped: 'All reported service instances are stopped. Inspect the service and logs if it is expected to run.',
    service_partial: 'Some reported service instances are stopped. Check whether this is intentional.',
    wireless_tools_unavailable: 'ubus or jsonfilter is unavailable; radio state was not checked.',
    wireless_unavailable: 'No readable radio states. The device may have no Wi-Fi or use another implementation.',
    wireless_all_up: 'All reported radios are up according to netifd. Access point and client connectivity are not tested.',
    wireless_all_down: 'All reported radios are down. Wi-Fi may be intentionally disabled; inspect wireless settings if needed.',
    wireless_mixed: 'Some reported radios are up and others are down. Check whether this matches your configuration.',
    interface_tools_unavailable: 'ubus or jsonfilter is unavailable; interface state was not checked.',
    interface_unavailable: 'The standard logical interface is missing or its state cannot be read. Check the interface name in Network → Interfaces.',
    interface_up: 'The logical interface is up according to netifd. This does not prove connectivity.',
    interface_down: 'The logical interface is down. Check its configuration and physical link if this interface is expected to be active.',
    firewall_tools_unavailable: 'nft or timeout is unavailable; firewall table was not checked.',
    firewall_unavailable: 'The nftables table list could not be read. Inspect firewall service and permissions.',
    fw4_present: 'The standard inet fw4 table exists. Rules and security policy have not been audited.',
    fw4_absent: 'The standard inet fw4 table is absent. Check whether Firewall4 or a custom firewall is intended.',
    overlay_kib: 'Free space on /overlay. Below 5 MiB: warning; below 2 MiB: critical.',
    overlay_unavailable: 'Separate /overlay mount not detected or unreadable; inspect the writable filesystem manually.',
    memory_kib: 'MemAvailable. Below 16 MiB: warning; below 8 MiB: critical. Thresholds are indicative.',
    memory_unavailable: 'MemAvailable is not readable.',
    default_present: 'A default route exists in the main routing table. This does not prove connectivity.',
    default_absent: 'No default route in the main table. This can be intentional with IPv6 disabled or policy routing.',
    route_unavailable: 'Routing table could not be read.',
    apk_present: 'apk executable detected; package database not checked.',
    opkg_present: 'opkg executable detected; package database not checked.',
    package_manager_unknown: 'Neither apk nor opkg was detected.',
    ubus_present: 'ubus executable detected; daemon health not checked.',
    ubus_unavailable: 'ubus executable not detected.',
    active_disabled: 'Run network checks to test this item.',
    ping_reply: 'ICMP reply received by the router from 1.1.1.1.',
    ping_no_reply: 'No successful ICMP reply. ICMP may be blocked; this alone does not establish an outage.',
    dns_reply: 'The default resolver returned a successful lookup for example.com.',
    dns_no_reply: 'Lookup failed or timed out; inspect DNS configuration.',
    probe_unavailable: 'Required probe tools or timeout utility not detected.'
};
var own = function(o, k) { return Object.prototype.hasOwnProperty.call(o, k); };

// Each check accepts only its own known codes and matching status/value shape.
// Numeric measurements are bounded by the shell scanner's decimal contract.
var interfaceRules = { interface_up: ['ok'], interface_down: ['warning'], interface_unavailable: ['unknown'], interface_tools_unavailable: ['unknown'] };
var serviceRules = { service_running: ['ok'], service_stopped: ['warning'], service_partial: ['warning'], service_unavailable: ['unknown'], service_tools_unavailable: ['unknown'] };
var rules = {
    cpu_pressure: {cpu_pressure_bp: ["ok"], aggregate_unavailable: ["unknown"]},
    memory_pressure: {memory_pressure_bp: ["ok"], aggregate_unavailable: ["unknown"]},
    io_pressure: {io_pressure_bp: ["ok"], aggregate_unavailable: ["unknown"]},
    entropy: {entropy_bits: ["ok"], aggregate_unavailable: ["unknown"]},
    block_entries: {block_entry_count: ["ok"], aggregate_unavailable: ["unknown"]},
    block_reads: {block_read_count: ["ok"], aggregate_unavailable: ["unknown"]},
    block_writes: {block_write_count: ["ok"], aggregate_unavailable: ["unknown"]},
    block_inflight: {block_inflight_count: ["ok"], aggregate_unavailable: ["unknown"]},
    wifi_weak: {wifi_weak_count: ["ok","warning"], aggregate_unavailable: ["unknown"]},
    wifi_retries: {wifi_retry_count: ["ok"], aggregate_unavailable: ["unknown"]},
    ssh_port: {ssh_listener_count: ["ok"], aggregate_unavailable: ["unknown"]},
    http_port: {http_listener_count: ["ok"], aggregate_unavailable: ["unknown"]},
    https_port: {https_listener_count: ["ok"], aggregate_unavailable: ["unknown"]},
    upnp: {upnp_running_count: ["ok"], aggregate_unavailable: ["unknown"], optional_absent: ["skipped"]},
    wan_accept: {wan_accept_count: ["ok","warning"], aggregate_unavailable: ["unknown"]},
    firewall_redirects: {firewall_redirect_count: ["ok"], aggregate_unavailable: ["unknown"]},
    steer_down: {steer_down_count: ["ok"], aggregate_unavailable: ["unknown"], optional_absent: ["skipped"]},
    wg_peers: {wg_peer_count: ["ok"], aggregate_unavailable: ["unknown"], optional_absent: ["skipped"]},
    wg_recent: {wg_recent_count: ["ok"], aggregate_unavailable: ["unknown"], optional_absent: ["skipped"]},
    podkop_instances: {podkop_running_count: ["ok"], aggregate_unavailable: ["unknown"], optional_absent: ["skipped"]},
    zapret: {zapret_running_count: ["ok"], aggregate_unavailable: ["unknown"], optional_absent: ["skipped"]},
    oom_log: {oom_log_count: ["ok","warning"], aggregate_unavailable: ["unknown"]},
    network_log: {network_log_count: ["ok","warning"], aggregate_unavailable: ["unknown"]},
    observer_entries: {observer_entry_count: ["ok"], aggregate_unavailable: ["unknown"]},
    telegram_component: {telegram_component_present: ["ok"], aggregate_unavailable: ["unknown"], optional_absent: ["skipped"]},
    wifi_disabled: {wifi_disabled_count: ["ok"], aggregate_unavailable: ["unknown"]},
    wifi_pending: {wifi_pending_count: ["ok"], aggregate_unavailable: ["unknown"]},
    wifi_ap: {wifi_ap_count: ["ok"], aggregate_unavailable: ["unknown"]},
    wifi_sta: {wifi_sta_count: ["ok"], aggregate_unavailable: ["unknown"]},
    wifi_channels: {wifi_channel_count: ["ok"], aggregate_unavailable: ["unknown"]},
    wifi_clients: {wifi_client_count: ["ok"], aggregate_unavailable: ["unknown"]},
    wifi_width: {wifi_width_mhz: ["ok"], aggregate_unavailable: ["unknown"]},
    dns_udp: {dns_udp_count: ["ok","unknown"], aggregate_unavailable: ["unknown"]},
    dns_tcp: {dns_tcp_count: ["ok","unknown"], aggregate_unavailable: ["unknown"]},
    dhcp4_socket: {dhcp4_socket_count: ["ok","unknown"], aggregate_unavailable: ["unknown"]},
    dhcp6_socket: {dhcp6_socket_count: ["ok","unknown"], aggregate_unavailable: ["unknown"]},
    dhcp_leases: {dhcp_lease_count: ["ok"], aggregate_unavailable: ["unknown"]},
    dhcp_expired: {dhcp_expired_count: ["ok"], aggregate_unavailable: ["unknown"]},
    routes4: {route4_count: ["ok"], aggregate_unavailable: ["unknown"]},
    routes6: {route6_count: ["ok"], aggregate_unavailable: ["unknown"]},
    rules4: {rule4_count: ["ok"], aggregate_unavailable: ["unknown"]},
    rules6: {rule6_count: ["ok"], aggregate_unavailable: ["unknown"]},
    neighbors_unresolved: {neighbor_unresolved_count: ["ok"], aggregate_unavailable: ["unknown"]},
    wan_addresses4: {wan_address4_count: ["ok","unknown"], aggregate_unavailable: ["unknown"]},
    wan_addresses6: {wan_address6_count: ["ok","unknown"], aggregate_unavailable: ["unknown"]},
    tasks: {task_count: ["ok"], aggregate_unavailable: ["unknown"]},
    blocked_tasks: {blocked_task_count: ["ok"], aggregate_unavailable: ["unknown"]},
    oom: {oom_kill_count: ["ok"], aggregate_unavailable: ["unknown"]},
    dirty_memory: {dirty_memory_kib: ["ok"], aggregate_unavailable: ["unknown"]},
    file_handles: {file_handle_bp: ["ok","warning","critical"], aggregate_unavailable: ["unknown"]},
    tcp_established: {tcp_established_count: ["ok"], aggregate_unavailable: ["unknown"]},
    tcp_retransmits: {tcp_retransmit_count: ["ok"], aggregate_unavailable: ["unknown"]},
    tcp_listen_drops: {tcp_listen_drop_count: ["ok"], aggregate_unavailable: ["unknown"]},
    forward4: {forwarding_state: ["ok","unknown"], aggregate_unavailable: ["unknown"]},
    forward6: {forwarding_state: ["ok","unknown"], aggregate_unavailable: ["unknown"]},
    gateway: {"gateway_average_us":["ok","warning"],"gateway_no_reply":["unknown"],"gateway_unavailable":["unknown"],"probe_unavailable":["unknown"],"active_disabled":["skipped"]},
    clock: {"clock_plausible":["ok"],"clock_implausible":["warning"],"clock_unavailable":["unknown"]},
    uptime: {"uptime_seconds":["ok"],"uptime_unavailable":["unknown"]},
    jitter: {"rtt_variation_us":["ok"],"variation_unavailable":["unknown"],"probe_unavailable":["unknown"],"active_disabled":["skipped"]},
    mtu: {"wan_mtu_bytes":["ok"],"mtu_unavailable":["unknown"]},
    interface_errors: {"net_error_counters":["ok"],"counters_unavailable":["unknown"]},
    dns_latency: {"dns_elapsed_ms":["ok"],"dns_timing_unavailable":["unknown"],"probe_unavailable":["unknown"],"active_disabled":["skipped"]},
    ethernet: {"ethernet_links":["ok"],"ethernet_no_link":["unknown"],"ethernet_unavailable":["unknown"]},
    usb_free: { usb_free_kib: ["ok","warning","critical"], usb_detail_unavailable: ["unknown"], optional_absent: ["skipped"] },
    usb_usage: { filesystem_percent: ["ok","warning","critical"], usb_detail_unavailable: ["unknown"], optional_absent: ["skipped"] },
    usb_fs: { usb_fs_ext2: ["ok"], usb_fs_ext3: ["ok"], usb_fs_ext4: ["ok"], usb_fs_exfat: ["ok"], usb_fs_vfat: ["ok"], usb_fs_ntfs: ["ok"], usb_fs_ntfs3: ["ok"], usb_fs_fuseblk: ["ok"], usb_fs_btrfs: ["ok"], usb_fs_xfs: ["ok"], usb_fs_f2fs: ["ok"], usb_fs_iso9660: ["ok"], usb_fs_udf: ["ok"], usb_fs_other: ["ok"], usb_fs_mixed: ["ok"], usb_detail_unavailable: ["unknown"], optional_absent: ["skipped"] },
    usb_access: { usb_read_only: ["unknown"], usb_read_write: ["ok"], usb_detail_unavailable: ["unknown"], optional_absent: ["skipped"] },
    extroot: { extroot_internal: ["ok"], extroot_usb: ["ok"], extroot_unverified: ["unknown"] },
    inode: { filesystem_percent: ["ok","warning","critical"], inode_unavailable: ["unknown"], inode_not_applicable: ["skipped"] },
    swap: { swap_percent: ["ok"], optional_absent: ["skipped"], swap_unavailable: ["unknown"] },
    latency: { ping_average_us: ["ok","warning"], probe_summary_unavailable: ["unknown"], active_disabled: ["skipped"], probe_unavailable: ["unknown"] },
    loss: { packet_loss: ["ok","warning"], probe_summary_unavailable: ["unknown"], active_disabled: ["skipped"], probe_unavailable: ["unknown"] },
    kernel_log: { storage_log_count: ["ok","warning"], log_unavailable: ["unknown"] },
    system_log: { system_error_count: ["ok","warning"], log_unavailable: ["unknown"] },
    wireguard: { wg_interfaces: ["ok"], wg_none: ["skipped"], optional_absent: ["skipped"], optional_state_unknown: ["unknown"] },
    steer: { steer_up_count: ["ok"], steer_no_up: ["unknown"], optional_absent: ["skipped"], optional_state_unknown: ["unknown"] },
    podkop: { vpn_service_running: ["ok"], optional_absent: ["skipped"], optional_state_unknown: ["unknown"], optional_stopped: ["unknown"], optional_partial: ["unknown"] },
    openvpn: { vpn_service_running: ["ok"], optional_absent: ["skipped"], optional_state_unknown: ["unknown"], optional_stopped: ["unknown"], optional_partial: ["unknown"] },
    collector: { collector_age: ["ok"], collector_stale: ["unknown"], optional_absent: ["skipped"], optional_state_unknown: ["unknown"] },
    load: { load_per_cpu: ["ok","warning"], load_unavailable: ["unknown"] },
    temperature: { thermal_millidegrees: ["ok"], thermal_unavailable: ["unknown"] },
    conntrack: { conntrack_basis_points: ["ok","warning","critical"], conntrack_percent: ["ok","warning","critical"], conntrack_unavailable: ["unknown"] },
    tmp: { tmp_kib: ["ok","warning","critical"], tmp_unavailable: ["unknown"] },
    overlay_mode: { overlay_rw: ["ok"], overlay_ro: ["critical"], overlay_mode_unknown: ["unknown"] },
    overlay_backing: { overlay_block: ["ok"], overlay_flash: ["ok"], overlay_backing_unknown: ["unknown"] },
    usb: { usb_mount_count: ["ok"], usb_none: ["skipped"], usb_unavailable: ["unknown"] },
    dnsmasq: serviceRules, odhcpd: serviceRules,
    wireless: { wireless_all_up: ['ok'], wireless_all_down: ['unknown'], wireless_mixed: ['unknown'], wireless_unavailable: ['unknown'], wireless_tools_unavailable: ['unknown'] },
    wan: interfaceRules, lan: interfaceRules,
    firewall: { fw4_present: ['ok'], fw4_absent: ['warning'], firewall_unavailable: ['unknown'], firewall_tools_unavailable: ['unknown'] },
    storage: { overlay_kib: ['ok', 'warning', 'critical'], overlay_unavailable: ['unknown'] },
    memory: { memory_kib: ['ok', 'warning', 'critical'], memory_unavailable: ['unknown'] },
    route4: { default_present: ['ok'], default_absent: ['warning'], route_unavailable: ['unknown'] },
    route6: { default_present: ['ok'], ipv6_default_unverified: ['unknown'], default_absent: ['warning'], route_unavailable: ['unknown'] },
    packages: { apk_present: ['ok'], opkg_present: ['ok'], package_manager_unknown: ['unknown'] },
    ubus: { ubus_present: ['ok'], ubus_unavailable: ['unknown'] },
    ping: { ping_reply: ['ok'], ping_no_reply: ['warning'], probe_unavailable: ['unknown'], active_disabled: ['skipped'] },
    dns: { dns_reply: ['ok'], dns_no_reply: ['warning'], probe_unavailable: ['unknown'], active_disabled: ['skipped'] }
};
var measurementUnits = { cpu_pressure_bp: 'basis_points', memory_pressure_bp: 'basis_points', io_pressure_bp: 'basis_points', entropy_bits: 'count', block_entry_count: 'count', block_read_count: 'count', block_write_count: 'count', block_inflight_count: 'count', wifi_weak_count: 'count', wifi_retry_count: 'count', ssh_listener_count: 'count', http_listener_count: 'count', https_listener_count: 'count', upnp_running_count: 'count', wan_accept_count: 'count', firewall_redirect_count: 'count', steer_down_count: 'count', wg_peer_count: 'count', wg_recent_count: 'count', podkop_running_count: 'count', zapret_running_count: 'count', oom_log_count: 'count', network_log_count: 'count', observer_entry_count: 'count', telegram_component_present: 'count',  wifi_disabled_count: 'count', wifi_pending_count: 'count', wifi_ap_count: 'count', wifi_sta_count: 'count', wifi_channel_count: 'count', wifi_client_count: 'count', wifi_width_mhz: 'mhz', dns_udp_count: 'count', dns_tcp_count: 'count', dhcp4_socket_count: 'count', dhcp6_socket_count: 'count', dhcp_lease_count: 'count', dhcp_expired_count: 'count', route4_count: 'count', route6_count: 'count', rule4_count: 'count', rule6_count: 'count', neighbor_unresolved_count: 'count', wan_address4_count: 'count', wan_address6_count: 'count',  task_count: 'count', blocked_task_count: 'count', oom_kill_count: 'count', dirty_memory_kib: 'kib', file_handle_bp: 'basis_points', tcp_established_count: 'count', tcp_retransmit_count: 'count', tcp_listen_drop_count: 'count', forwarding_state: 'count',  gateway_average_us: 'us', clock_plausible: 'epoch', clock_implausible: 'epoch', uptime_seconds: 'duration', rtt_variation_us: 'us', wan_mtu_bytes: 'bytes', net_error_counters: 'count', dns_elapsed_ms: 'ms', ethernet_links: 'count', usb_free_kib: 'kib', filesystem_percent: 'percent', swap_percent: 'percent', ping_average_us: 'us', packet_loss: 'basis_points', storage_log_count: 'count', system_error_count: 'count', wg_interfaces: 'count', steer_up_count: 'count', collector_age: 'seconds', collector_stale: 'seconds',  overlay_kib: 'kib', memory_kib: 'kib', load_per_cpu: 'percent', thermal_millidegrees: 'temp', conntrack_percent: 'percent', conntrack_basis_points: 'basis_points', tmp_kib: 'kib', usb_mount_count: 'count' };
var newChecks = ["gateway","clock","uptime","jitter","mtu","interface_errors","dns_latency","ethernet"];
var detailFields = {
    failed4: ["IPv4 FAILED", "count"], incomplete4: ["IPv4 INCOMPLETE", "count"], failed6: ["IPv6 FAILED", "count"], incomplete6: ["IPv6 INCOMPLETE", "count"],"total_kib":["Total capacity","kib"],"used_kib":["Used or unavailable","kib"],"free_kib":["Free space","kib"],"cpus":["Online CPU cores","count"],"sensors":["Readable thermal sensors","count"],"entries":["Current entries","count"],"limit":["Configured limit","count"],"running":["Running instances","count"],"instances":["Reported instances","count"],"radios_up":["Active radios","count"],"radios_total":["Reported radios","count"],"outputs_total":["Reported outputs","count"],"ntp_running":["Running sysntpd instances","count"],"ntp_instances":["Reported sysntpd instances","count"],"sent":["Packets sent","count"],"received":["Replies received","count"],"loss_bp":["Probe packet loss","basis_points"],"min_us":["Minimum RTT","us"],"max_us":["Maximum RTT","us"],"pairs":["Consecutive reply pairs","count"],"rx_errors":["RX errors","count"],"tx_errors":["TX errors","count"],"rx_dropped":["RX drops","count"],"tx_dropped":["TX drops","count"],"interfaces":["Observed interfaces","count"],"ports_total":["Observable ports","count"],"ports_up":["Active links","count"],"speed_min_mbps":["Minimum reported link speed","mbps"],"half_duplex":["Half-duplex active links","count"]};
var extraChecks = ["tasks","blocked_tasks","oom","dirty_memory","file_handles","tcp_established","tcp_retransmits","tcp_listen_drops","forward4","forward6"];
var priorityChecks = ["wifi_disabled","wifi_pending","wifi_ap","wifi_sta","wifi_channels","wifi_clients","wifi_width","dns_udp","dns_tcp","dhcp4_socket","dhcp6_socket","dhcp_leases","dhcp_expired","routes4","routes6","rules4","rules6","neighbors_unresolved","wan_addresses4","wan_addresses6"];
var priorityPresence = ["dns_udp","dns_tcp","dhcp4_socket","dhcp6_socket","wan_addresses4","wan_addresses6"];
var v030Checks = ["cpu_pressure","memory_pressure","io_pressure","entropy","block_entries","block_reads","block_writes","block_inflight","wifi_weak","wifi_retries","ssh_port","http_port","https_port","upnp","wan_accept","firewall_redirects","steer_down","wg_peers","wg_recent","podkop_instances","zapret","oom_log","network_log","observer_entries","telegram_component"];
var v030Warnings = ["wifi_weak","wan_accept","oom_log","network_log"];
var detailAllowed = {"neighbors_unresolved":["failed4","incomplete4","failed6","incomplete6"],"storage":["total_kib","used_kib"],"memory":["total_kib","used_kib"],"load":["cpus"],"temperature":["sensors"],"conntrack":["entries","limit"],"steer":["outputs_total"],"clock":["ntp_running","ntp_instances"],"gateway":["sent","received","loss_bp","min_us","max_us"],"jitter":["pairs"],"interface_errors":["rx_errors","tx_errors","rx_dropped","tx_dropped","interfaces"],"ethernet":["ports_total","ports_up","speed_min_mbps","half_duplex"],"dnsmasq":["running","instances"],"odhcpd":["running","instances"],"podkop":["running","instances"],"openvpn":["running","instances"],"wireless":["radios_up","radios_total"],"tmp":["total_kib","used_kib"],"swap":["total_kib","free_kib","used_kib"],"latency":["min_us","max_us"],"loss":["sent","received"]};
var checkSources = {"cpu_pressure":"/proc/pressure/cpu","memory_pressure":"/proc/pressure/memory","io_pressure":"/proc/pressure/io","entropy":"/proc/sys/kernel/random/entropy_avail","block_entries":"/proc/diskstats","block_reads":"/proc/diskstats","block_writes":"/proc/diskstats","block_inflight":"/proc/diskstats","wifi_weak":"iw dev <AP> station dump","wifi_retries":"iw dev <AP> station dump","ssh_port":"/proc/net/tcp; /proc/net/tcp6","http_port":"/proc/net/tcp; /proc/net/tcp6","https_port":"/proc/net/tcp; /proc/net/tcp6","upnp":"ubus service list (miniupnpd)","wan_accept":"uci show firewall","firewall_redirects":"uci show firewall","steer_down":"steer status","wg_peers":"wg show all latest-handshakes","wg_recent":"wg show all latest-handshakes; date +%s","podkop_instances":"ubus service list (podkop)","zapret":"ubus service list (zapret/zapret2)","oom_log":"dmesg (last 200 lines)","network_log":"dmesg (last 200 lines)","observer_entries":"/tmp/nightfall/dns-observer.map","telegram_component":"/usr/libexec/nightfall-tg-store-lib","wifi_disabled":"ubus network.wireless status (disabled)","wifi_pending":"ubus network.wireless status (pending)","wifi_ap":"iw dev","wifi_sta":"iw dev","wifi_channels":"iw dev","wifi_clients":"iw dev; iw dev <AP> station dump","wifi_width":"iw dev","dns_udp":"/proc/net/udp; /proc/net/udp6","dns_tcp":"/proc/net/tcp; /proc/net/tcp6","dhcp4_socket":"/proc/net/udp","dhcp6_socket":"/proc/net/udp6","dhcp_leases":"/tmp/dhcp.leases; date +%s","dhcp_expired":"/tmp/dhcp.leases; date +%s","routes4":"ip -4 route show table main","routes6":"ip -6 route show table main","rules4":"ip -4 rule show","rules6":"ip -6 rule show","neighbors_unresolved":"ip -4 neigh show; ip -6 neigh show","wan_addresses4":"netifd WAN l3_device; ip -4 addr show","wan_addresses6":"netifd WAN l3_device; ip -6 addr show","tasks":"/proc/loadavg","blocked_tasks":"/proc/stat","oom":"/proc/vmstat","dirty_memory":"/proc/meminfo","file_handles":"/proc/sys/fs/file-nr","tcp_established":"/proc/net/snmp (Tcp CurrEstab)","tcp_retransmits":"/proc/net/snmp (Tcp RetransSegs)","tcp_listen_drops":"/proc/net/netstat (TcpExt ListenDrops)","forward4":"/proc/sys/net/ipv4/ip_forward","forward6":"/proc/sys/net/ipv6/conf/all/forwarding","storage":"df -Pk /overlay; /proc/mounts","memory":"/proc/meminfo","load":"/proc/loadavg; /proc/stat","temperature":"/sys/class/thermal/thermal_zone*/temp","conntrack":"/proc/sys/net/netfilter/nf_conntrack_count; nf_conntrack_max","tmp":"df -Pk /tmp; /proc/mounts","overlay_mode":"/proc/mounts","overlay_backing":"/proc/mounts","usb":"/proc/mounts; /sys/class/block","usb_free":"df -Pk; /proc/mounts; /sys/class/block","usb_usage":"df -Pk; /proc/mounts; /sys/class/block","usb_fs":"/proc/mounts; /sys/class/block","usb_access":"/proc/mounts; /sys/class/block","extroot":"/proc/mounts; /sys/class/block","inode":"df -Pi /overlay; stat -f","swap":"/proc/meminfo","route4":"ip -4 route show default","route6":"ip -6 route show default","packages":"command -v apk; command -v opkg","ubus":"command -v ubus","ping":"ping -c 3 -W 1 -w 4 1.1.1.1","latency":"ping -c 3 -W 1 -w 4 1.1.1.1","loss":"ping -c 3 -W 1 -w 4 1.1.1.1","dns":"nslookup example.com","wan":"ubus call network.interface.wan status","lan":"ubus call network.interface.lan status","firewall":"nft list tables","dnsmasq":"ubus call service list (dnsmasq)","odhcpd":"ubus call service list (odhcpd)","wireless":"ubus call network.wireless status","kernel_log":"dmesg; last 200 lines","system_log":"logread -l 200","wireguard":"wg show interfaces","steer":"steer status","podkop":"ubus call service list (podkop)","openvpn":"ubus call service list (openvpn)","collector":"/tmp/nightfall/hist.fine","gateway":"ip -4 route show default; bounded ping","clock":"date +%s; ubus service list (sysntpd)","uptime":"/proc/uptime","jitter":"ICMP reply sequence and RTT","mtu":"netifd WAN l3_device; /sys/class/net/*/mtu","interface_errors":"/proc/net/dev","dns_latency":"nslookup example.com; /proc/uptime","ethernet":"/sys/class/net/*/{type,carrier,speed,duplex}"};
var relatedChecks = {"cpu_pressure":["memory","load","tasks","oom"],"memory_pressure":["memory","load","tasks","oom"],"io_pressure":["memory","load","tasks","oom"],"entropy":["memory","load","tasks","oom"],"block_entries":["storage","usb","kernel_log"],"block_reads":["storage","usb","kernel_log"],"block_writes":["storage","usb","kernel_log"],"block_inflight":["storage","usb","kernel_log"],"wifi_weak":["wifi_clients","wifi_width","wireless"],"wifi_retries":["wifi_clients","wifi_width","wireless"],"ssh_port":["firewall","wan","route4"],"http_port":["firewall","wan","route4"],"https_port":["firewall","wan","route4"],"upnp":["firewall","wan","route4"],"wan_accept":["firewall","wan","route4"],"firewall_redirects":["firewall","wan","route4"],"steer_down":["steer","wireguard","gateway","route4"],"wg_peers":["steer","wireguard","gateway","route4"],"wg_recent":["steer","wireguard","gateway","route4"],"podkop_instances":["steer","wireguard","gateway","route4"],"zapret":["steer","wireguard","gateway","route4"],"oom_log":["kernel_log","system_log","memory"],"network_log":["kernel_log","system_log","memory"],"observer_entries":["collector","dns","dnsmasq"],"telegram_component":["collector","dns","dnsmasq"],"wifi_disabled":["wireless","wifi_ap","wifi_channels","lan"],"wifi_pending":["wireless","wifi_ap","wifi_channels","lan"],"wifi_ap":["wireless","wifi_channels","lan"],"wifi_sta":["wireless","wifi_ap","wifi_channels","lan"],"wifi_channels":["wireless","wifi_ap","lan"],"wifi_clients":["wireless","wifi_ap","wifi_channels","lan"],"wifi_width":["wireless","wifi_ap","wifi_channels","lan"],"dns_udp":["dns","dns_latency","dnsmasq","odhcpd","lan"],"dns_tcp":["dns","dns_latency","dnsmasq","odhcpd","lan"],"dhcp4_socket":["dns","dns_latency","dnsmasq","odhcpd","lan"],"dhcp6_socket":["dns","dns_latency","dnsmasq","odhcpd","lan"],"dhcp_leases":["dns","dns_latency","dnsmasq","odhcpd","lan"],"dhcp_expired":["dns","dns_latency","dnsmasq","odhcpd","lan"],"routes4":["wan","route4","route6","gateway","forward4","forward6"],"routes6":["wan","route4","route6","gateway","forward4","forward6"],"rules4":["wan","route4","route6","gateway","forward4","forward6"],"rules6":["wan","route4","route6","gateway","forward4","forward6"],"neighbors_unresolved":["wan","route4","route6","gateway","forward4","forward6"],"wan_addresses4":["wan","route4","route6","gateway","forward4","forward6"],"wan_addresses6":["wan","route4","route6","gateway","forward4","forward6"],"tasks":["memory","load","system_log"],"blocked_tasks":["memory","load","system_log"],"oom":["memory","load","system_log"],"dirty_memory":["memory","load","system_log"],"file_handles":["memory","load","system_log"],"tcp_established":["route4","route6","conntrack","interface_errors"],"tcp_retransmits":["route4","route6","conntrack","interface_errors"],"tcp_listen_drops":["route4","route6","conntrack","interface_errors"],"forward4":["route4","route6","conntrack","interface_errors"],"forward6":["route4","route6","conntrack","interface_errors"],"storage":["overlay_mode","overlay_backing","inode","extroot"],"memory":["swap","tmp","load"],"load":["memory","temperature","uptime"],"temperature":["load","uptime"],"conntrack":["memory","interface_errors"],"tmp":["memory","storage"],"overlay_mode":["storage","kernel_log"],"overlay_backing":["storage","extroot"],"usb":["usb_free","usb_usage","usb_fs","usb_access"],"usb_free":["usb_usage","usb_fs","usb_access"],"usb_usage":["usb_free","usb_fs","usb_access"],"usb_fs":["usb","usb_access"],"usb_access":["usb_fs","usb_usage","kernel_log"],"extroot":["overlay_backing","overlay_mode","usb"],"inode":["storage","overlay_mode"],"swap":["memory","load"],"route4":["wan","gateway","ping"],"route6":["wan","odhcpd"],"packages":["storage","overlay_mode"],"ubus":["wan","lan"],"ping":["wan","gateway","latency","loss","dns"],"latency":["gateway","jitter","loss","collector"],"loss":["gateway","latency","interface_errors"],"dns":["dns_latency","dnsmasq","ping"],"wan":["ethernet","mtu","route4","gateway"],"lan":["ethernet","wireless","dnsmasq"],"firewall":["wan","lan","route4"],"dnsmasq":["dns","dns_latency","lan"],"odhcpd":["route6","lan"],"wireless":["lan","interface_errors"],"kernel_log":["storage","overlay_mode","usb_access"],"system_log":["steer","kernel_log","clock"],"wireguard":["route4","steer","ping"],"steer":["wireguard","gateway","system_log","ping"],"podkop":["route4","dns","ping"],"openvpn":["route4","ping"],"collector":["latency","loss","clock"],"gateway":["wan","route4","latency","loss"],"clock":["uptime","system_log"],"uptime":["load","clock","system_log"],"jitter":["latency","loss","gateway"],"mtu":["wan","ethernet","interface_errors"],"interface_errors":["ethernet","wan","loss"],"dns_latency":["dns","dnsmasq","latency"],"ethernet":["wan","lan","interface_errors","mtu"]};
function validateDetails(c) {
    var result = {};
    if (!c.details || typeof c.details !== 'object' || Array.isArray(c.details)) return result;
    (detailAllowed[c.id] || []).forEach(function(k) {
        if (!own(c.details,k)) return;
        var n = c.details[k];
        if (!Number.isSafeInteger(n) || n < 0 || n > 9999999999) return;
        if ((k === 'loss_bp' && n > 10000) || ((k === 'min_us' || k === 'max_us') && n > 10000000) ||
            ((k === 'sent' || k === 'received') && n > 3) || (k === 'pairs' && (n < 1 || n > 2)) ||
            ((k === 'ports_total' || k === 'ports_up' || k === 'half_duplex') && n > 32) || (k === 'interfaces' && n > 256)) return;
        result[k] = n;
    });
    function ordered(a,b) { return !own(result,a) || !own(result,b) || result[a] <= result[b]; }
    if (!ordered('used_kib','total_kib') || !ordered('free_kib','total_kib') ||
        !ordered('received','sent') || !ordered('ports_up','ports_total') || !ordered('half_duplex','ports_up') ||
        !ordered('min_us','max_us') || !ordered('running','instances') || !ordered('ntp_running','ntp_instances') || !ordered('radios_up','radios_total')) return {};
    if ((c.code === 'gateway_average_us' || c.code === 'ping_average_us') && ((own(result,'min_us') && c.value < result.min_us) || (own(result,'max_us') && c.value > result.max_us))) return {};
    if (c.id === 'neighbors_unresolved' && Object.keys(result).length &&
        (Object.keys(result).length !== 4 || result.failed4 + result.incomplete4 + result.failed6 + result.incomplete6 !== c.value)) return {};
    return result;
}
function validateReport(data, allowLegacy) {
    var legacy = !!data && allowLegacy === true && (data.version === '0.1.0' || data.version === '0.1.0-dev');
    var prior = !!data && allowLegacy === true && data.version === '0.2.0' && Array.isArray(data.checks) && [45,55,75].indexOf(data.checks.length) >= 0;
    var prior020 = prior && data.checks.length === 45;
    var prior55 = prior && data.checks.length === 55;
    var expected = legacy ? 37 : prior ? data.checks.length : Object.keys(rules).length;
    if (!data || data.schema !== 1 || (data.version !== '0.3.0' && !legacy && !prior) || typeof data.active !== 'boolean' ||
        !Array.isArray(data.checks) || data.checks.length !== expected)
        throw new Error('Invalid diagnostic response');
    var seen = new Set();
    var checks = data.checks.map(function(c) {
        if (!c || !own(rules, c.id) || (legacy && newChecks.indexOf(c.id) >= 0) || ((legacy || prior020) && extraChecks.indexOf(c.id) >= 0) || ((legacy || prior020 || prior55) && priorityChecks.indexOf(c.id) >= 0) || ((legacy || prior) && v030Checks.indexOf(c.id) >= 0) || seen.has(c.id) || !own(rules[c.id], c.code) ||
            rules[c.id][c.code].indexOf(c.status) < 0)
            throw new Error('Invalid diagnostic check');
        seen.add(c.id);
        var measured = own(measurementUnits, c.code);
        // Some ubus JSON bridges omit unspecified fields; normalize only an absent
        // value of a non-measurement. Never pass arbitrary RPC fields to export.
        if (measured ? (!Number.isSafeInteger(c.value) || c.value < 0 || c.value > 9999999999) :
            (c.value != null))
            throw new Error('Invalid diagnostic measurement');
        if ((c.code === 'conntrack_percent' && c.value > 100) || (c.code === 'conntrack_basis_points' && c.value > 10000) || (c.code === 'thermal_millidegrees' && c.value > 200000) || (c.code === 'usb_mount_count' && c.value < 1))
            throw new Error('Invalid diagnostic measurement range');
        if (((c.code === 'filesystem_percent' || c.code === 'swap_percent') && c.value > 100) || (c.code === 'packet_loss' && c.value > 10000) || (c.code === 'ping_average_us' && c.value > 10000000))
            throw new Error('Invalid diagnostic measurement range');
        if (((c.code === 'gateway_average_us' || c.code === 'rtt_variation_us') && c.value > 10000000) ||
            (c.code === 'dns_elapsed_ms' && c.value > 5000) || (c.code === 'wan_mtu_bytes' && (c.value < 68 || c.value > 65535)) ||
            (c.code === 'ethernet_links' && (c.value < 1 || c.value > 32)) ||
            (c.code === 'clock_plausible' && (c.value < 1700000000 || c.value > 4102444800)) ||
            (c.code === 'clock_implausible' && c.value >= 1700000000 && c.value <= 4102444800))
            throw new Error('Invalid diagnostic measurement range');
        if (['ping','dns','latency','loss','gateway','jitter','dns_latency'].indexOf(c.id) >= 0 && ((c.status === 'skipped') === data.active))
            throw new Error('Inconsistent diagnostic mode');
        if ((c.code === 'file_handle_bp' && (c.value > 10000 || c.status !== (c.value >= 9500 ? 'critical' : c.value >= 8000 ? 'warning' : 'ok'))) || (c.code === 'forwarding_state' && (c.value > 1 || c.status !== (c.value === 1 ? 'ok' : 'unknown')))) throw new Error('Invalid diagnostic measurement range');
        if ((c.code === 'wifi_width_mhz' && (c.value < 1 || c.value > 320)) || (measured && priorityPresence.indexOf(c.id) >= 0 && c.status !== (c.value === 0 ? 'unknown' : 'ok'))) throw new Error('Invalid diagnostic measurement range');
        if ((['cpu_pressure_bp','memory_pressure_bp','io_pressure_bp'].indexOf(c.code) >= 0 && c.value > 10000) || (c.code === 'telegram_component_present' && c.value !== 1) || (measured && v030Warnings.indexOf(c.id) >= 0 && c.status !== (c.value > 0 ? 'warning' : 'ok'))) throw new Error('Invalid diagnostic measurement range');
        var result = { id: c.id, status: c.status, code: c.code, value: measured ? c.value : null };
        if (!legacy) { var details = validateDetails(c); if (Object.keys(details).length) result.details = details; }
        return result;
    });
    return { schema: 1, version: data.version, active: data.active, checks: checks };
}

// Built-in locale for the manual installer; verified against the PO in CI.
var russian = {
  "A default route exists in the main routing table. This does not prove connectivity.": "В основной таблице есть маршрут по умолчанию. Это не подтверждает доступность интернета.",
  "A separate tmpfs /tmp mount could not be checked.": "Не удалось проверить отдельное монтирование /tmp как tmpfs.",
  "A valid ping summary could not be parsed.": "Не удалось получить корректную сводку ping.",
  "Active": "Активен",
  "Active outputs": "Активные выходы",
  "Age of the latest compatible Nightfall fine-history sample; this does not prove all collector functions are healthy.": "Возраст последнего совместимого замера истории Nightfall; это не подтверждает исправность всех функций Collector.",
  "All checked USB mounts report read-write mode. No write test was performed.": "Все проверенные USB-монтирования доступны для чтения и записи. Пробная запись не выполнялась.",
  "All checks": "Все проверки",
  "All radios down": "Радиомодули отключены",
  "All radios up": "Радиомодули активны",
  "All reported radios are down. Wi-Fi may be intentionally disabled; inspect wireless settings if needed.": "Все обнаруженные радиомодули неактивны. Wi-Fi может быть намеренно отключён; при необходимости проверьте настройки беспроводной сети.",
  "All reported radios are up according to netifd. Access point and client connectivity are not tested.": "По данным netifd все обнаруженные радиомодули активны. Работа точек доступа и подключение клиентов не проверены.",
  "All reported service instances are running according to procd. DNS and DHCP functionality is not established by this check.": "По данным procd все обнаруженные экземпляры службы работают. Это не подтверждает работоспособность DNS и DHCP.",
  "All reported service instances are stopped. Inspect the service and logs if it is expected to run.": "Все обнаруженные экземпляры службы остановлены. Если служба должна работать, проверьте её состояние и журнал.",
  "Allocated swap usage. Swap availability alone is not a health verdict.": "Использование настроенной подкачки. Наличие Swap само по себе не определяет состояние системы.",
  "Applicable checks": "Применимые проверки",
  "At least one checked USB mount is read-only. This may be intentional.": "Хотя бы одно USB-монтирование доступно только для чтения. Это может быть предусмотрено настройками.",
  "Attention required": "Требуется внимание",
  "Available memory": "Доступная оперативная память",
  "Average": "Среднее",
  "Average round-trip time from a three-packet router-originated ICMP probe. At 200 ms: indicative warning.": "Среднее время ответа при трёх ICMP-запросах с роутера. От 200 мс — ориентировочное предупреждение.",
  "Back up configuration and inspect storage/kernel errors. Do not force a writable remount before identifying the cause.": "Сохраните резервную копию настроек и изучите ошибки накопителя и ядра. Не перемонтируйте раздел на запись до выяснения причины.",
  "Block device": "Блочное устройство",
  "CPU load or online CPU count could not be read.": "Не удалось прочитать среднюю нагрузку или число доступных ядер.",
  "CPU load per core": "Нагрузка на ядро CPU",
  "Check": "Проверка",
  "Check WAN settings and routing rules. For IPv6, first confirm that external IPv6 is actually expected; do not enable it just to clear this warning.": "Проверьте настройки WAN и правила маршрутизации. Для IPv6 сначала уточните, нужен ли выход в интернет по IPv6; не включайте его только ради устранения предупреждения.",
  "Check details": "Подробности проверки",
  "Check physical connectivity and the intended interface configuration in Network → Interfaces.": "Проверьте физическое подключение и настройки нужного интерфейса в разделе «Сеть → Интерфейсы».",
  "Check temporary files and active services; do not delete files used by running services.": "Проверьте временные файлы и активные службы. Не удаляйте файлы, используемые работающими службами.",
  "Check the configured resolver and its reachability; compare with the ping result.": "Проверьте настроенный DNS-резолвер и его доступность; сопоставьте с результатом ping.",
  "Check the writable filesystem usage and remove only files or optional packages you know are safe to remove.": "Проверьте, чем занят записываемый раздел. Удаляйте только заведомо ненужные файлы или дополнительные пакеты.",
  "Check whether ICMP is blocked, and compare with DNS and WAN results before changing settings.": "Уточните, не блокируется ли ICMP, и сопоставьте результаты DNS и WAN перед изменением настроек.",
  "Check whether these service instances are intended to run, then inspect the system log for errors.": "Уточните, должны ли эти экземпляры службы работать, затем проверьте системный журнал на ошибки.",
  "Clear history": "Очистить историю",
  "Close": "Закрыть",
  "Collapse category": "Свернуть категорию",
  "Collector data age": "Возраст данных Collector",
  "Collector history": "История Collector",
  "Collector history could not be loaded.": "Не удалось загрузить историю Collector.",
  "Collector latency (separate source)": "Задержка Collector (отдельный источник)",
  "Collector samples cover at most the last hour; they are not mixed with Doctor probes.": "Измерения Collector — максимум за последний час; они не смешиваются с проверками Doctor.",
  "Compare the measured temperature with the limits for your specific hardware; overheating was not evaluated.": "Сопоставьте измеренную температуру с допустимыми пределами конкретного устройства; перегрев не оценивался.",
  "Completed checks": "Выполненные проверки",
  "Confirm which firewall implementation is intended and inspect its service status. Do not disable the firewall.": "Уточните, какой межсетевой экран должен использоваться, и проверьте состояние его службы. Не отключайте межсетевой экран.",
  "Connection tracking counters are unavailable or invalid.": "Счётчики conntrack недоступны или некорректны.",
  "Connection tracking table": "Таблица соединений Conntrack",
  "Coverage is limited to the checks in this report; it is not a security or connectivity guarantee.": "Оценка относится только к проверкам в этом отчёте и не гарантирует безопасность или доступность интернета.",
  "Critical": "Критично",
  "Critical issues detected": "Обнаружены критические проблемы",
  "Cron": "Cron",
  "Current Steer warnings can be compared with the Steer output check; a log entry alone does not establish a current outage.": "Сопоставьте предупреждения Steer с проверкой его выходов: сама запись журнала не подтверждает текущий сбой.",
  "Current conntrack entries relative to the configured limit. At least 80%: warning; at least 95%: critical.": "Заполнение таблицы conntrack относительно лимита. От 80% — предупреждение, от 95% — критично.",
  "Current log breakdown": "Текущая разбивка журнала",
  "Current result": "Текущий результат",
  "DNS and DHCP": "DNS и DHCP",
  "DNS lookup": "Проверка DNS",
  "Details": "Подробнее",
  "Detected": "Обнаружено",
  "Detected issues": "Обнаруженные проблемы",
  "Diagnostic result": "Результат диагностики",
  "Diagnostic summary": "Сводка диагностики",
  "Diagnostics failed. Check rpcd and permissions.": "Диагностика не удалась. Проверьте rpcd и права доступа.",
  "Diagnostics incomplete": "Диагностика неполная",
  "Download JSON": "Скачать JSON",
  "Elapsed time": "Время выполнения",
  "Error-level entries in the latest 200 available system log messages, excluding recognized routine Cron launches. Entries may be historical, including transient Steer warnings.": "Записи уровня ошибки среди последних 200 сообщений, за исключением распознанных обычных запусков Cron. Записи могут быть старыми, в том числе временные предупреждения Steer.",
  "Error-level entries in the latest 200 available system log messages; not proof of a current failure.": "Записи уровня ошибки среди последних 200 сообщений системного журнала; это не доказательство текущей неисправности.",
  "Expand category": "Развернуть категорию",
  "FAT (vfat)": "FAT (vfat)",
  "FUSE block filesystem": "Блочная файловая система FUSE",
  "Firewall": "Межсетевой экран",
  "Firewall4 table": "Таблица Firewall4",
  "Free space on /overlay. Below 5 MiB: warning; below 2 MiB: critical.": "Свободное место в /overlay. Менее 5 МиБ — предупреждение, менее 2 МиБ — критично.",
  "Free space on /tmp when mounted as tmpfs. Below 5 MiB: warning; below 2 MiB: critical.": "Свободное место в /tmp при монтировании как tmpfs. Менее 5 МиБ — предупреждение, менее 2 МиБ — критично.",
  "GiB": "ГиБ",
  "Health overview": "Состояние роутера",
  "Hide details": "Скрыть подробности",
  "Highest readable thermal-zone temperature. Sensor type and safe limits depend on hardware; no overheating verdict is made.": "Наибольшая доступная температура thermal zone. Тип датчика и допустимые пределы зависят от устройства; перегрев не оценивался.",
  "Highest usage of the checked filesystem. At 90%: warning; at 98%: critical.": "Заполнение файловой системы (для USB — максимальное). От 90% — предупреждение, от 98% — критично.",
  "History storage is unavailable.": "Не удалось сохранить историю в браузере.",
  "ICMP reply received by the router from 1.1.1.1.": "Роутер получил ответ ICMP от 1.1.1.1.",
  "IPv4 default route": "Маршрут IPv4 по умолчанию",
  "IPv6 default route": "Маршрут IPv6 по умолчанию",
  "Inactive": "Неактивен",
  "Inspect connection counts and traffic sources before changing conntrack limits.": "Проверьте число соединений и источники трафика перед изменением лимита conntrack.",
  "Inspect running processes and memory usage; avoid stopping unknown system services.": "Проверьте процессы и потребление памяти. Не останавливайте неизвестные системные службы.",
  "Integration": "Интеграция",
  "Internet latency": "Задержка интернета",
  "Issues and warnings": "Проблемы и предупреждения",
  "LAN interface": "Интерфейс LAN",
  "Language": "Язык",
  "Last scan": "Последняя проверка",
  "Latest report": "Последний отчёт",
  "Load Collector latency history": "Загрузить историю задержки Collector",
  "Load average over one minute per online CPU. At or above 100%: possible contention; this is not CPU utilization.": "Средняя нагрузка за минуту на одно логическое ядро. От 100% — возможна очередь задач; это не процент загрузки CPU.",
  "Load current log breakdown": "Загрузить текущую разбивку журнала",
  "Loading…": "Загрузка…",
  "Local checks": "Локальная диагностика",
  "Local mode": "Локальный режим",
  "Log breakdown unavailable.": "Разбивка журнала недоступна.",
  "Log error entries": "Сообщения уровня ошибки",
  "Logs": "Журналы",
  "Lookup failed": "Запрос не удался",
  "Lookup failed or timed out; inspect DNS configuration.": "DNS-запрос не удался или истекло время ожидания. Проверьте настройки DNS.",
  "Loss in this short three-packet probe only, not a long-term estimate.": "Потери только в этой короткой пробе из трёх пакетов, не долгосрочная оценка.",
  "Manual scan history": "История ручных проверок",
  "Maximum": "Макс.",
  "Measured": "Измерено",
  "Measurement history": "История измерений",
  "MemAvailable is not readable.": "Не удалось прочитать MemAvailable.",
  "MemAvailable. Below 16 MiB: warning; below 8 MiB: critical. Thresholds are indicative.": "MemAvailable. Менее 16 МиБ — предупреждение, менее 8 МиБ — критично. Пороги ориентировочные.",
  "MiB": "МиБ",
  "Minimum": "Мин.",
  "Minimum free space among checked USB mounts (up to four).": "Наименьшее свободное место среди проверенных USB-монтирований (до четырёх).",
  "Mixed radio states": "Часть радиомодулей активна",
  "Mounted USB storage": "Подключённые USB-накопители",
  "Multiple filesystem types": "Несколько типов файловых систем",
  "Name resolved": "Имя разрешено",
  "Neither apk nor opkg was detected.": "Не обнаружены ни apk, ни opkg.",
  "Network and routing": "Сеть и маршрутизация",
  "Network checks": "Сетевая диагностика",
  "Network mode": "Сетевой режим",
  "Nightfall Collector": "Сборщик Nightfall",
  "No WireGuard interface is currently reported.": "Активные интерфейсы WireGuard не обнаружены.",
  "No compatible Collector samples available.": "Нет совместимых измерений Collector.",
  "No default route": "Нет маршрута",
  "No default route in the main table. This can be intentional with IPv6 disabled or policy routing.": "В основной таблице нет маршрута по умолчанию. Это может быть нормой при отключённом IPv6 или маршрутизации по правилам.",
  "No fault is established. Review the explanation if this component is expected to work.": "Неисправность не подтверждена. Изучите пояснение, если компонент должен работать.",
  "No further action required for this finding.": "Дополнительных действий по этому результату не требуется.",
  "No issues detected in completed checks": "В выполненных проверках проблем не обнаружено",
  "No issues in completed checks": "В выполненных проверках проблем не обнаружено",
  "No matching checks": "Нет проверок, соответствующих фильтру.",
  "No measurement": "Нет измерения",
  "No mounted USB": "Нет USB-монтирований",
  "No mounted USB sd/sr devices detected; this is optional and not a fault.": "Не обнаружено смонтированных USB-устройств sd/sr; это необязательно и не является неисправностью.",
  "No output is reported up; this may be intentional.": "Нет выходов со статусом up; это может быть предусмотрено настройками.",
  "No readable radio states. The device may have no Wi-Fi or use another implementation.": "Нет доступных состояний радиомодулей. Устройство может не иметь Wi-Fi или использовать другую реализацию.",
  "No readable registered service instances. This service may be absent, disabled or replaced by another implementation.": "Нет доступных зарегистрированных экземпляров службы. Она может отсутствовать, быть отключена или заменена другой реализацией.",
  "No readable supported thermal-zone temperature was found.": "Не найдено доступных поддерживаемых температурных датчиков.",
  "No reply": "Нет ответа",
  "No successful ICMP reply. ICMP may be blocked; this alone does not establish an outage.": "Ответ ICMP не получен. ICMP может блокироваться; это не доказывает отсутствие интернета.",
  "No time series for this check.": "Для этой проверки числовая история недоступна.",
  "No usable IPv6 default route in the main table. External IPv6 may be disabled or use policy routing; a fault has not been established.": "В основной таблице нет пригодного маршрута IPv6 по умолчанию. Внешний IPv6 может быть отключён или использовать отдельные таблицы; неисправность не подтверждена.",
  "Not applicable": "Не применяется",
  "Not applicable checks": "Неприменимые проверки",
  "Not checked": "Не проверено",
  "Not detected": "Не обнаружено",
  "Not run yet": "Диагностика ещё не запускалась",
  "Not used": "Не используется",
  "Number of interfaces reported by wg. Handshakes and peer reachability are not checked.": "Количество интерфейсов по данным wg. Handshake и доступность пиров не проверялись.",
  "Number of mounted sd/sr device entries resolved through a USB bus. Disk health and free space are not checked.": "Число монтирований устройств sd/sr, определённых через шину USB. Состояние диска и свободное место не проверялись.",
  "Number of outputs marked up by steer status. Actual traffic and route tables are not verified.": "Количество выходов со статусом up по данным steer status. Фактический трафик и таблицы маршрутизации не проверялись.",
  "Numeric manual readings, up to 30.": "Числовые результаты ручных проверок, до 30 измерений.",
  "OK": "Норма",
  "Only successful numeric readings from manual scans are shown (up to 30). History is cleared when the page is reloaded.": "Только числовые результаты ручных проверок (до 30). При перезагрузке страницы история очищается.",
  "Open details": "Открыть подробности",
  "OpenVPN service": "Служба OpenVPN",
  "Optional component not detected; no fault is implied.": "Необязательный компонент не обнаружен; это не неисправность.",
  "Other filesystem type": "Другой тип файловой системы",
  "Other sources": "Другие источники",
  "Overlay access mode": "Режим доступа Overlay",
  "Overlay inode usage": "Заполнение inode Overlay",
  "Overlay on external storage": "Внешний Overlay (Extroot)",
  "Overlay storage type": "Тип накопителя Overlay",
  "Package manager": "Менеджер пакетов",
  "Packet loss": "Потери пакетов",
  "Partly running": "Частично работает",
  "Podkop service": "Служба Podkop",
  "Public IPv4 ping": "Проверка IPv4 (ping)",
  "Read only": "Без изменения настроек",
  "Read-only diagnostics. Local checks do not contact external hosts. Network checks send a ping to 1.1.1.1 and resolve example.com from the router.": "Диагностика без изменения настроек. Локальные проверки не обращаются к внешним узлам. Сетевая проверка отправляет ping на 1.1.1.1 и разрешает example.com с роутера.",
  "Read-only mount": "Только чтение",
  "Read/write": "Чтение и запись",
  "Recognized storage error signatures in the last 200 kernel log lines; entries may be historical.": "Распознанные признаки ошибок накопителей в последних 200 строках журнала ядра; записи могут быть старыми.",
  "Recommendation": "Рекомендация",
  "Registered service instances are running according to procd; tunnel traffic is not verified.": "По данным procd экземпляры службы работают; прохождение трафика по туннелям не проверено.",
  "Repeat a network scan and compare with other connectivity tests before changing routing.": "Повторите сетевую диагностику и сопоставьте с другими проверками связи перед изменением маршрутизации.",
  "Repeat diagnostics": "Повторить диагностику",
  "Repeat diagnostics to collect more measurements.": "Повторите диагностику, чтобы получить больше измерений.",
  "Reply received": "Ответ получен",
  "Required probe tools or timeout utility not detected.": "Не обнаружены необходимые утилиты проверки или timeout.",
  "Review filesystem usage and create a backup before removing data.": "Проверьте заполнение файловой системы и создайте резервную копию перед удалением данных.",
  "Review recent log entries locally; do not share unredacted logs.": "Изучите последние записи журнала локально; не публикуйте журнал без удаления личных данных.",
  "Review sustained load and running processes; a short spike is not proof of a fault.": "Проверьте длительную нагрузку и запущенные процессы. Краткий всплеск не доказывает неисправность.",
  "Review the check explanation before making any changes.": "Изучите пояснение к проверке перед изменением настроек.",
  "Route present": "Маршрут есть",
  "Route unverified": "Маршрут не подтверждён",
  "Router diagnostics": "Диагностический центр роутера",
  "Routine Cron launches (excluded)": "Обычные запуски Cron (не считаются ошибками)",
  "Routing table could not be read.": "Не удалось прочитать таблицу маршрутизации.",
  "Run network checks to test this item.": "Запустите сетевую диагностику для этой проверки.",
  "Running": "Работает",
  "Running diagnostics…": "Выполняется диагностика…",
  "Samples": "Измерений",
  "Save history on this browser": "Сохранять историю в этом браузере",
  "Saved diagnostic history": "История отчётов",
  "Saved in this browser": "Сохранено в этом браузере",
  "Saved report": "Сохранённый отчёт",
  "Scan in progress": "Диагностика выполняется",
  "Select a diagnostic mode.": "Выберите режим диагностики.",
  "Select filter": "Фильтр результатов",
  "Selected measurement": "Выбранное измерение",
  "Separate /overlay mount not detected or unreadable; inspect the writable filesystem manually.": "Отдельное монтирование /overlay не найдено или недоступно. Проверьте записываемую файловую систему вручную.",
  "Some optional service instances are stopped.": "Часть экземпляров необязательной службы остановлена.",
  "Some reported radios are up and others are down. Check whether this matches your configuration.": "Часть обнаруженных радиомодулей активна, часть неактивна. Уточните, соответствует ли это настройкам.",
  "Some reported service instances are stopped. Check whether this is intentional.": "Часть обнаруженных экземпляров службы остановлена. Уточните, предусмотрено ли это настройками.",
  "Start local or network diagnostics to see results.": "Запустите локальную или сетевую диагностику, чтобы увидеть результаты.",
  "Status": "Статус",
  "Steer": "Steer",
  "Steer outputs": "Выходы Steer",
  "Stopped": "Остановлено",
  "Storage": "Накопители",
  "Storage errors in kernel log": "Ошибки накопителей в журнале ядра",
  "Swap counters are unavailable.": "Счётчики подкачки недоступны.",
  "Swap usage": "Использование Swap",
  "System": "Система",
  "System and storage": "Система и накопители",
  "System log errors": "Ошибки системного журнала",
  "Table absent": "Таблица отсутствует",
  "Table present": "Таблица присутствует",
  "Temporary memory filesystem": "Временная файловая система /tmp",
  "The /overlay mount is marked read-write; actual write operations were not tested.": "Раздел /overlay смонтирован для чтения и записи; пробная запись не выполнялась.",
  "The /overlay mount is read-only. Configuration changes may not persist.": "Раздел /overlay смонтирован только для чтения. Изменения настроек могут не сохраняться.",
  "The /overlay mount mode could not be determined.": "Не удалось определить режим монтирования /overlay.",
  "The current /overlay source resolves to a USB block device. Boot configuration has not been verified.": "Текущий /overlay расположен на USB-блочном устройстве. Конфигурация загрузки не проверялась.",
  "The current /overlay uses internal UBI/MTD; no external overlay is indicated.": "Текущий /overlay использует UBI/MTD; внешний Overlay не обнаружен.",
  "The default resolver returned a successful lookup for example.com.": "Системный DNS-резолвер успешно разрешил example.com.",
  "The filesystem or df does not expose a usable inode count.": "Файловая система или df не предоставляет пригодный счётчик inode.",
  "The latest compatible Nightfall sample is older than two minutes; check the configured sampling interval.": "Последний совместимый замер Nightfall старше двух минут; проверьте настроенный интервал сбора.",
  "The log could not be read.": "Не удалось прочитать журнал.",
  "The logical interface is down. Check its configuration and physical link if this interface is expected to be active.": "Логический интерфейс неактивен. Проверьте его настройки и физическое подключение, если он должен работать.",
  "The logical interface is up according to netifd. This does not prove connectivity.": "По данным netifd логический интерфейс активен. Это не доказывает доступность сети.",
  "The nftables table list could not be read. Inspect firewall service and permissions.": "Не удалось прочитать список таблиц nftables. Проверьте службу межсетевого экрана и права доступа.",
  "The optional component state could not be established.": "Не удалось определить состояние необязательного компонента.",
  "The optional service is stopped; it may be deliberately disabled.": "Необязательная служба остановлена; она может быть намеренно отключена.",
  "The origin of /overlay is not established; extroot cannot be confirmed.": "Источник /overlay не установлен; Extroot не подтверждён.",
  "The overlay source is a block device. This is not sufficient to establish extroot.": "Источник overlay — блочное устройство. Этого недостаточно для подтверждения extroot.",
  "The overlay source is missing or not recognized.": "Источник overlay отсутствует или не распознан.",
  "The overlay source uses a UBI or MTD device.": "Источник overlay использует устройство UBI или MTD.",
  "The standard inet fw4 table exists. Rules and security policy have not been audited.": "Стандартная таблица inet fw4 существует. Правила и политика безопасности не проверялись.",
  "The standard inet fw4 table is absent. Check whether Firewall4 or a custom firewall is intended.": "Стандартная таблица inet fw4 отсутствует. Уточните, используется ли Firewall4 или собственный межсетевой экран.",
  "The standard logical interface is missing or its state cannot be read. Check the interface name in Network → Interfaces.": "Стандартный логический интерфейс отсутствует или его состояние недоступно. Проверьте имя в разделе «Сеть → Интерфейсы».",
  "Thermal zones": "Температурные датчики",
  "This is a new read of the last 200 messages, not the saved report.": "Это новое чтение последних 200 сообщений, а не сохранённый отчёт.",
  "This session only": "Только текущая страница",
  "Total checks": "Всего проверок",
  "UBI / MTD": "UBI / MTD",
  "UBIFS has no usable fixed inode capacity on this device. This check is not applicable.": "На этом устройстве UBIFS не предоставляет пригодный фиксированный лимит inode. Проверка не применяется.",
  "USB": "USB",
  "USB available space": "Свободное место USB",
  "USB details could not be read completely.": "Не удалось полностью прочитать сведения USB.",
  "USB filesystem type": "Файловая система USB",
  "USB filesystem usage": "Заполнение USB",
  "USB mount mode": "Режим доступа USB",
  "USB storage mount information could not be determined reliably.": "Не удалось надёжно определить монтирования USB-накопителей.",
  "Unknown": "Неизвестно",
  "Unverified": "Неопределённые и пропущенные",
  "Up to 30 reports, stored only on this browser when enabled.": "До 30 отчётов; при включении сохраняются только в этом браузере.",
  "VPN and routing": "VPN и маршрутизация",
  "WAN interface": "Интерфейс WAN",
  "Warning": "Предупреждение",
  "What this check means": "Что проверяется",
  "Wi-Fi radio state": "Состояние радиомодулей Wi-Fi",
  "WireGuard interfaces": "Интерфейсы WireGuard",
  "Wireless": "Беспроводная сеть",
  "Writable flash": "Свободное место во флеш-памяти",
  "apk": "apk",
  "apk executable detected; package database not checked.": "Обнаружен apk. База пакетов не проверялась.",
  "btrfs": "btrfs",
  "dnsmasq service (DNS/DHCP)": "Служба dnsmasq (DNS/DHCP)",
  "exFAT": "exFAT",
  "ext2": "ext2",
  "ext3": "ext3",
  "ext4": "ext4",
  "f2fs": "f2fs",
  "iso9660": "iso9660",
  "ms": "мс",
  "nft or timeout is unavailable; firewall table was not checked.": "Утилита nft или timeout недоступна; таблица межсетевого экрана не проверена.",
  "ntfs": "ntfs",
  "ntfs3": "ntfs3",
  "odhcpd service (DHCPv6/RA)": "Служба odhcpd (DHCPv6/RA)",
  "opkg": "opkg",
  "opkg executable detected; package database not checked.": "Обнаружен opkg. База пакетов не проверялась.",
  "s": "с",
  "ubus executable detected; daemon health not checked.": "Обнаружена утилита ubus. Состояние службы не проверялось.",
  "ubus executable not detected.": "Утилита ubus не обнаружена.",
  "ubus or jsonfilter is unavailable; interface state was not checked.": "Утилита ubus или jsonfilter недоступна; состояние интерфейса не проверено.",
  "ubus or jsonfilter is unavailable; radio state was not checked.": "Утилита ubus или jsonfilter недоступна; состояние радиомодулей не проверено.",
  "ubus or jsonfilter is unavailable; service state was not checked.": "Утилита ubus или jsonfilter недоступна; состояние службы не проверено.",
  "ubus utility": "Утилита ubus",
  "udf": "udf",
  "xfs": "xfs",
  "Gateway reachability": "Доступность шлюза",
  "System clock": "Системное время",
  "Router uptime": "Время работы",
  "RTT variation": "Разброс задержки",
  "WAN MTU": "MTU интерфейса WAN",
  "Interface errors and drops": "Ошибки и потери интерфейсов",
  "DNS response time": "Время ответа DNS",
  "Ethernet links": "Соединения Ethernet",
  "A bounded three-packet probe to the unique IPv4 main-table next-hop. This does not verify the actual path of client or VPN traffic.": "Ограниченная проба из трёх пакетов до единственного шлюза IPv4 в основной таблице. Фактический маршрут клиентского или VPN-трафика не подтверждён.",
  "The selected gateway did not answer ICMP. It may filter ICMP even while forwarding traffic.": "Выбранный шлюз не ответил на ICMP. Он может фильтровать ICMP и при этом передавать трафик.",
  "No unique suitable gateway or reliable probe summary is available.": "Нет единственного подходящего шлюза или достоверной сводки измерения.",
  "The router clock is within the indicative 2023–2100 range. NTP synchronization and actual time accuracy are not verified.": "Часы роутера находятся в ориентировочном диапазоне 2023–2100 гг. Синхронизация NTP и точность времени не подтверждены.",
  "The router clock is outside the indicative 2023–2100 range. Check time synchronization and certificates.": "Часы роутера вне ориентировочного диапазона 2023–2100 гг. Проверьте синхронизацию времени и сертификаты.",
  "The router clock could not be read.": "Не удалось прочитать системное время.",
  "Elapsed time since the current kernel boot. Reboot causes and past uptime are not known.": "Время с момента текущей загрузки ядра. Причины перезагрузок и предыдущие периоды работы неизвестны.",
  "Kernel uptime is unavailable.": "Время работы ядра недоступно.",
  "Mean absolute RTT difference between consecutive ICMP replies in the existing short probe, not a long-term jitter estimate.": "Средняя абсолютная разница RTT соседних ответов в существующей короткой ICMP-пробе, а не долгосрочная оценка джиттера.",
  "Not enough consecutive ICMP replies with readable timestamps.": "Недостаточно последовательных ответов ICMP с доступными измерениями времени.",
  "Configured MTU of the reported WAN layer-three device. Path MTU and fragmentation have not been tested.": "Настроенный MTU устройства WAN третьего уровня. MTU сетевого пути и фрагментация не проверялись.",
  "A readable WAN layer-three MTU is unavailable.": "MTU устройства WAN третьего уровня недоступен.",
  "Cumulative RX/TX errors and drops of visible non-loopback interfaces. Totals can include virtual interfaces and historical events; they are not current packet loss.": "Накопленные ошибки и отброшенные RX/TX пакеты видимых интерфейсов, кроме loopback. Учитываются и виртуальные интерфейсы, и прошлые события; это не текущие потери пакетов.",
  "Interface counters are incomplete or outside the supported numeric range.": "Счётчики интерфейсов неполны или выходят за допустимый диапазон.",
  "Elapsed time of the existing successful system resolver lookup, including process overhead and possible cache hits.": "Время существующего успешного запроса системного DNS-резолвера с учётом накладных расходов процесса и возможного кэша.",
  "No successful timed DNS lookup with a reliable monotonic clock.": "Нет успешного замера DNS с достоверными монотонными часами.",
  "Number of active observable physical Ethernet links. Some switch ports and drivers may not expose link information.": "Количество активных наблюдаемых физических соединений Ethernet. Некоторые порты коммутаторов и драйверы не предоставляют такие сведения.",
  "No active link among observable Ethernet ports. Unused ports may be intentionally disconnected.": "Среди наблюдаемых Ethernet-портов нет активных соединений. Неиспользуемые порты могут быть намеренно отключены.",
  "No sufficiently readable physical Ethernet link information.": "Недостаточно доступных сведений о физических соединениях Ethernet.",
  "Total capacity": "Общий объём",
  "Used or unavailable": "Занято или недоступно",
  "Free space": "Свободно",
  "Online CPU cores": "Ядер CPU онлайн",
  "Readable thermal sensors": "Доступных термодатчиков",
  "Current entries": "Текущих записей",
  "Configured limit": "Настроенный лимит",
  "Running instances": "Активных экземпляров",
  "Reported instances": "Обнаруженных экземпляров",
  "Active radios": "Активных радиомодулей",
  "Reported radios": "Обнаруженных радиомодулей",
  "Reported outputs": "Обнаружено выходов",
  "Running sysntpd instances": "Активных экземпляров sysntpd",
  "Reported sysntpd instances": "Обнаруженных экземпляров sysntpd",
  "Packets sent": "Отправлено пакетов",
  "Replies received": "Получено ответов",
  "Probe packet loss": "Потери в пробе",
  "Minimum RTT": "Минимальный RTT",
  "Maximum RTT": "Максимальный RTT",
  "Consecutive reply pairs": "Пар соседних ответов",
  "RX errors": "Ошибки RX",
  "TX errors": "Ошибки TX",
  "RX drops": "Отброшено RX",
  "TX drops": "Отброшено TX",
  "Observed interfaces": "Наблюдаемых интерфейсов",
  "Observable ports": "Наблюдаемых портов",
  "Active links": "Активных соединений",
  "Minimum reported link speed": "Минимальная скорость соединения",
  "Half-duplex active links": "Активных полудуплексных соединений",
  "Compare related results before changing settings; missing evidence is not proof of failure.": "Сопоставьте связанные результаты до изменения настроек. Отсутствие данных не доказывает неисправность.",
  "Check the configured time service and system clock; do not disable certificate validation.": "Проверьте службу времени и системные часы. Не отключайте проверку сертификатов.",
  "Compare repeat measurements; a single short probe or historical counter does not establish a fault.": "Сопоставьте повторные измерения. Одна короткая проба или накопленный счётчик не доказывают неисправность.",
  "No active links": "Нет активных соединений",
  "B": "Б",
  "Mbit/s": "Мбит/с",
  "d": "д",
  "h": "ч",
  "min": "мин",
  "History": "История",
  "Analysis": "Анализ",
  "Technical": "Техническое",
  "Related checks": "Связанные проверки",
  "Recorded measurements": "Зафиксированные измерения",
  "No additional numeric fields were recorded.": "Дополнительные числовые поля не были зафиксированы.",
  "Source and scope": "Источник и область проверки",
  "Diagnostic result code": "Код результата диагностики",
  "Reported status": "Статус проверки",
  "Read-only evidence from this report. No new diagnostic probe is launched when opening a card.": "Данные этого отчёта, только чтение. Открытие карточки не запускает новую диагностическую пробу.",
  "Connection overview": "Состояние подключения",
  "Logical evidence, not a verified traffic path.": "Логические признаки, а не подтверждённый маршрут трафика.",
  "Connection overview is not a verdict for clients or VPN traffic.": "Схема подключения не является заключением о доступности сети у клиентов или VPN.",
  "Recorded in the selected report": "Зафиксировано в выбранном отчёте",
  "Available share": "Доля доступного",
  "Occupied share": "Доля занятого",
  "Router clock is displayed in the browser time zone.": "Время роутера отображается в часовом поясе браузера.",
  "Diagnostic details": "Детали",
  "Kernel tasks": "Задачи ядра",
  "Total scheduler entities from loadavg, including threads; not just processes.": "Общее число планируемых задач из loadavg, включая потоки; не только процессы.",
  "Blocked tasks": "Заблокированные задачи",
  "Current tasks waiting for I/O in the kernel; a single sample does not establish a fault.": "Текущее число задач, ожидающих ввода-вывода в ядре; один замер не доказывает неисправность.",
  "OOM kills": "Завершения OOM",
  "Cumulative OOM kills since boot; review memory pressure and recent logs if the counter grows.": "Накопительный счётчик завершений OOM с момента загрузки; при росте проверьте память и свежие журналы.",
  "Dirty memory": "Изменённые страницы памяти",
  "Memory pages awaiting writeback; compare repeated measurements and storage status.": "Страницы памяти, ожидающие записи; сравните повторные замеры и состояние накопителей.",
  "Kernel file handle usage": "Использование файловых дескрипторов ядра",
  "Allocated file handles minus unused handles relative to the system-wide limit; not a per-process limit.": "Выделенные файловые дескрипторы за вычетом неиспользуемых относительно системного лимита; не лимит отдельного процесса.",
  "TCP established sockets": "Установленные TCP-соединения",
  "TCP sockets in ESTABLISHED or CLOSE-WAIT on the router itself; forwarded client connections are not included.": "TCP-сокеты в ESTABLISHED или CLOSE-WAIT на самом роутере; транзитные подключения клиентов не учитываются.",
  "TCP retransmissions": "Повторные передачи TCP",
  "Cumulative local TCP retransmitted segments since boot; this is not a current packet loss rate.": "Накопительное число повторно переданных локальных TCP-сегментов с загрузки; это не текущий процент потерь.",
  "TCP listen drops": "Отброшенные TCP-подключения",
  "Cumulative local TCP listen drops since boot; compare successive samples before concluding there is congestion.": "Накопительное число локальных TCP ListenDrops с загрузки; сравните последовательные замеры перед выводом о перегрузке.",
  "IPv4 forwarding": "Пересылка IPv4",
  "Kernel forwarding flag (1 enabled, 0 disabled). Disabled can be intentional on an access point; actual routing is not verified.": "Флаг пересылки ядра (1 — включено, 0 — выключено). Отключение может быть штатным на точке доступа; фактическая маршрутизация не проверяется.",
  "IPv6 forwarding": "Пересылка IPv6",
  "Kernel forwarding flag (1 enabled, 0 disabled). IPv6 forwarding is optional; actual routing is not verified.": "Флаг пересылки ядра (1 — включено, 0 — выключено). Пересылка IPv6 необязательна; фактическая маршрутизация не проверяется.",
  "The local kernel counter is missing, malformed or outside the supported numeric range.": "Локальный счётчик ядра отсутствует, некорректен или выходит за поддерживаемый диапазон.",
  "Compare repeated measurements and related checks; a single historical counter does not establish a fault.": "Сравните повторные замеры и связанные проверки; один накопительный счётчик не доказывает неисправность.",
  "Review file handle consumption before changing system limits.": "Проверьте потребление файловых дескрипторов перед изменением системных лимитов.",
  "Check whether forwarding is intended for this device; do not change routing based on this flag alone.": "Уточните, должна ли пересылка работать на этом устройстве; не меняйте маршрутизацию только на основании флага.",
  "Kernel forwarding flag (1 enabled, 0 disabled). Disabled can be intentional; actual routing is not verified.": "Флаг пересылки ядра (1 — включено, 0 — выключено). Отключение может быть штатным; фактическая маршрутизация не проверяется.",
  "Disabled Wi-Fi radios": "Отключённые радиомодули",
  "Number of radios explicitly marked disabled by netifd; intentional disabling is not a fault.": "Число радиомодулей, явно отключённых по данным netifd; штатное отключение не является неисправностью.",
  "Pending Wi-Fi radios": "Радиомодули в переходном состоянии",
  "Number of radios marked pending by netifd. Repeat the scan if this persists.": "Число радиомодулей в переходном состоянии по данным netifd. Повторите проверку, если состояние сохраняется.",
  "Wi-Fi access point interfaces": "Интерфейсы точек доступа Wi-Fi",
  "Number of AP-mode interfaces visible to iw; this does not prove that clients can connect.": "Число интерфейсов в режиме AP по данным iw; доступность подключения клиентов не подтверждается.",
  "Wi-Fi station interfaces": "Клиентские интерфейсы Wi-Fi",
  "Number of managed-mode interfaces visible to iw; association or upstream connectivity is not verified.": "Число интерфейсов в клиентском режиме по данным iw; подключение к вышестоящей сети не проверяется.",
  "Operating Wi-Fi frequencies": "Рабочие частоты Wi-Fi",
  "Number of distinct reported operating frequencies, not a scan of nearby networks or interference.": "Число различных рабочих частот; соседние сети и помехи не сканируются.",
  "Wi-Fi station associations": "Подключения клиентов Wi-Fi",
  "Sum of observed station associations across up to four AP interfaces. This is not a count of unique devices; partial results are not reported.": "Сумма наблюдаемых подключений к максимум четырём AP-интерфейсам. Это не число уникальных устройств; неполный результат не отображается.",
  "Widest Wi-Fi channel": "Максимальная ширина канала Wi-Fi",
  "Largest reported channel width in MHz. This is not actual throughput or a channel quality measurement.": "Максимальная заявленная ширина канала в МГц. Это не измерение скорости или качества канала.",
  "DNS UDP sockets": "Сокеты DNS UDP",
  "Number of local unconnected UDP sockets on port 53 in readable IPv4 and IPv6 socket tables; the serving interface and reachability are not verified.": "Число локальных UDP-сокетов без установленного соединения на порту 53 в доступных таблицах IPv4 и IPv6; интерфейс и доступность не проверяются.",
  "DNS TCP listeners": "Слушающие сокеты DNS TCP",
  "Number of local listening TCP sockets on port 53 in readable IPv4 and IPv6 tables; this does not prove DNS responses.": "Число локальных слушающих TCP-сокетов на порту 53 в доступных таблицах IPv4 и IPv6; наличие ответов DNS не подтверждается.",
  "DHCPv4 server sockets": "Сокеты сервера DHCPv4",
  "Number of local unconnected IPv4 UDP sockets on port 67. A zero count may be normal when DHCP is served elsewhere.": "Число локальных IPv4 UDP-сокетов без установленного соединения на порту 67. Ноль может быть нормой, если DHCP работает на другом устройстве.",
  "DHCPv6 server sockets": "Сокеты сервера DHCPv6",
  "Number of local unconnected IPv6 UDP sockets on port 547. DHCPv6 is optional and SLAAC can work without it.": "Число локальных IPv6 UDP-сокетов без установленного соединения на порту 547. DHCPv6 необязателен, SLAAC может работать без него.",
  "Current DHCPv4 leases": "Действующие аренды DHCPv4",
  "Unexpired or infinite leases in the default dnsmasq lease file. Not a count of online clients; custom lease paths are not searched.": "Неистёкшие и бессрочные аренды в стандартном файле dnsmasq. Это не число клиентов онлайн; нестандартные пути не проверяются.",
  "Expired DHCPv4 lease entries": "Истёкшие записи аренды DHCPv4",
  "Expired entries still present in the default lease file. This is not evidence that DHCP failed.": "Истёкшие записи, ещё присутствующие в стандартном файле аренды. Это не доказательство сбоя DHCP.",
  "IPv4 main-table routes": "Маршруты IPv4 в основной таблице",
  "Number of rows in the IPv4 main routing table, including non-default routes. This is not a path or connectivity test.": "Число записей основной таблицы маршрутизации IPv4, включая маршруты не по умолчанию. Это не проверка пути или доступности.",
  "IPv6 main-table routes": "Маршруты IPv6 в основной таблице",
  "Number of rows in the IPv6 main routing table. An empty table may be intentional.": "Число записей основной таблицы маршрутизации IPv6. Пустая таблица может быть штатной.",
  "IPv4 policy routing rules": "Правила policy routing IPv4",
  "Number of kernel IPv4 routing rules, including standard rules. Rule contents and VPN traffic paths are not verified.": "Число правил маршрутизации IPv4 ядра, включая стандартные правила. Содержимое правил и путь VPN-трафика не проверяются.",
  "IPv6 policy routing rules": "Правила policy routing IPv6",
  "Number of kernel IPv6 routing rules, including standard rules. Rule contents are not exported or verified.": "Число правил маршрутизации IPv6 ядра, включая стандартные правила. Содержимое правил не экспортируется и не проверяется.",
  "Unresolved network neighbors": "Не разрешённые сетевые соседи",
  "Combined IPv4 and IPv6 neighbor entries in FAILED or INCOMPLETE state. Transient or stale entries can occur during normal operation.": "Суммарное число соседей IPv4 и IPv6 в состояниях FAILED или INCOMPLETE. Временные и устаревшие записи возможны при штатной работе.",
  "WAN IPv4 addresses": "IPv4-адреса WAN",
  "Number of global-scope IPv4 addresses on the netifd WAN L3 device. Global scope does not mean public; no address is exported.": "Число IPv4-адресов области global на L3-устройстве WAN. Global не означает публичный адрес; адреса не экспортируются.",
  "WAN IPv6 addresses": "IPv6-адреса WAN",
  "Number of global-scope IPv6 addresses on the netifd WAN L3 device; WAN6 may use a different device and delegated prefixes are not checked.": "Число IPv6-адресов области global на L3-устройстве WAN; WAN6 может использовать другое устройство, делегированные префиксы не проверяются.",
  "Compare these local observations with related checks; missing or zero data can be normal depending on router configuration.": "Сопоставьте локальные наблюдения со связанными проверками; отсутствие данных или нулевое значение может быть штатным в зависимости от конфигурации роутера.",
  "MHz": "МГц",
  "CPU pressure (10 s)": "Ожидание CPU (10 с)",
  "Share of time during the last ten seconds when at least one task was waiting for CPU, from Linux PSI; not CPU utilization.": "Доля времени за последние 10 секунд, когда хотя бы одна задача ожидала CPU, по Linux PSI; это не загрузка CPU.",
  "Memory pressure (10 s)": "Давление на память (10 с)",
  "Share of time with at least one task stalled on memory during the last ten seconds; requires kernel PSI.": "Доля времени ожидания памяти хотя бы одной задачей за последние 10 секунд; требуется PSI ядра.",
  "I/O pressure (10 s)": "Ожидание ввода-вывода (10 с)",
  "Share of time with at least one task stalled on I/O during the last ten seconds; not disk utilization.": "Доля времени ожидания ввода-вывода хотя бы одной задачей за последние 10 секунд; это не загрузка диска.",
  "Available kernel entropy": "Доступная энтропия ядра",
  "Reported entropy estimate in bits; low values alone do not prove a cryptographic failure.": "Оценка энтропии в битах; низкое значение само по себе не доказывает криптографический сбой.",
  "Block statistics entries": "Записи блочных устройств",
  "Number of diskstats rows, including partitions and virtual devices; not a physical disk count.": "Число записей diskstats, включая разделы и виртуальные устройства; не число физических дисков.",
  "Completed block reads": "Завершённые чтения блоков",
  "Sum of completed reads across diskstats rows, including partitions; overlapping counters can double-count I/O.": "Сумма завершённых чтений по записям diskstats, включая разделы; возможен повторный учёт операций.",
  "Completed block writes": "Завершённые записи блоков",
  "Sum of completed writes across diskstats rows, including partitions; not bytes written or flash wear.": "Сумма завершённых записей по записям diskstats, включая разделы; не объём записи и не износ флеш-памяти.",
  "Block I/O in progress": "Текущие операции блочного ввода-вывода",
  "Sum of in-flight operations across diskstats rows at scan time, including partitions; not a latency test.": "Сумма незавершённых операций по записям diskstats на момент проверки, включая разделы; не измерение задержки.",
  "Weak Wi-Fi associations": "Подключения Wi-Fi со слабым сигналом",
  "AP station associations reporting signal at or below -75 dBm. Threshold is indicative; complete data from at most four APs are required.": "Подключения к AP с уровнем сигнала не выше −75 дБм. Порог ориентировочный; нужны полные данные максимум четырёх AP.",
  "Wi-Fi transmission retries": "Повторные передачи Wi-Fi",
  "Sum of station TX retry counters for current AP associations. Historical totals, not a retry rate; complete data required.": "Сумма счётчиков повторных TX текущих подключений к AP. Накопительные значения, не доля повторов; нужны полные данные.",
  "TCP listeners on SSH port 22": "Слушающие сокеты SSH (22)",
  "Local TCP listeners on standard SSH port 22; custom ports, bind scope and WAN reachability are not checked.": "Локальные слушающие TCP-сокеты порта SSH 22; нестандартные порты, адрес привязки и доступ с WAN не проверяются.",
  "TCP listeners on HTTP port 80": "Слушающие сокеты HTTP (80)",
  "Local TCP listeners on port 80. The application and external exposure are not established.": "Локальные слушающие TCP-сокеты порта 80. Приложение и внешний доступ не устанавливаются.",
  "TCP listeners on HTTPS port 443": "Слушающие сокеты HTTPS (443)",
  "Local TCP listeners on port 443. Certificate, application and external exposure are not established.": "Локальные слушающие TCP-сокеты порта 443. Сертификат, приложение и внешний доступ не проверяются.",
  "UPnP service instances": "Экземпляры службы UPnP",
  "Number of running miniupnpd instances reported by procd. No inference about mappings or Internet exposure.": "Число работающих экземпляров miniupnpd по данным procd. Пробросы и доступ из интернета не определяются.",
  "WAN zones with input ACCEPT": "Зоны WAN с входящей политикой ACCEPT",
  "Number of configured zones named wan with explicit input ACCEPT. Review positive counts; this is not a live exposure test.": "Число настроенных зон с именем wan и явной политикой input ACCEPT. При ненулевом значении проверьте настройки; это не проверка внешней доступности.",
  "Configured firewall redirects": "Настроенные перенаправления Firewall",
  "Number of configured redirect sections, including disabled ones; not a count of open ports.": "Число секций redirect в конфигурации, включая отключённые; не число открытых портов.",
  "Inactive Steer outputs": "Неактивные выходы Steer",
  "Outputs explicitly reported down by Steer; standby outputs may be intentional.": "Выходы, явно отмеченные Steer как неактивные; резервные выходы могут быть штатными.",
  "WireGuard peer entries": "Записи пиров WireGuard",
  "Count of peer entries returned by latest-handshakes; no public keys or endpoints are exported.": "Число записей пиров в latest-handshakes; ключи и адреса не экспортируются.",
  "Recent WireGuard handshakes": "Недавние рукопожатия WireGuard",
  "Peers with a recorded handshake within 180 seconds; idle peers need not handshake and this is not a connectivity test.": "Пиры с рукопожатием за последние 180 секунд; неактивным пирам оно не обязательно, это не проверка доступности.",
  "Running Podkop instances": "Работающие экземпляры Podkop",
  "Number of running procd instances from the existing Podkop observation; not a tunnel test.": "Число работающих экземпляров procd из существующей проверки Podkop; не тест туннеля.",
  "Running Zapret instances": "Работающие экземпляры Zapret",
  "Running procd instances of the standard zapret or zapret2 services; other service names are not checked.": "Работающие экземпляры procd стандартных служб zapret или zapret2; другие имена служб не проверяются.",
  "Recent OOM log entries": "Недавние записи OOM",
  "Number of matching OOM-related lines in the last 200 kernel log lines; not a lifetime kill count.": "Число строк с признаками OOM в последних 200 строках журнала ядра; не накопительный счётчик завершений.",
  "Recent network driver log entries": "Недавние ошибки сетевых драйверов",
  "Number of matching NETDEV WATCHDOG or transmit timeout lines in the last 200 kernel log lines; not a full log audit.": "Число строк NETDEV WATCHDOG или таймаута передачи в последних 200 строках журнала ядра; не полный аудит журнала.",
  "Nightfall DNS Observer entries": "Записи Nightfall DNS Observer",
  "Count of unexpired entries in the standard volatile IPv4/general Observer map; absence or empty map does not prove a fault.": "Число неистёкших записей стандартной временной карты DNS Observer; отсутствие карты или записей не доказывает сбой.",
  "Nightfall Telegram storage component": "Компонент хранилища Nightfall Telegram",
  "Presence of the standard Telegram storage helper; does not establish bot status, routing or API connectivity.": "Наличие стандартного модуля хранилища Telegram; не подтверждает работу бота, маршрута или API.",
  "Review related measurements and the technical source. Do not change settings based on a single observation.": "Сопоставьте связанные измерения и технический источник. Не меняйте настройки по одному наблюдению.",
  "IPv4 FAILED": "IPv4: FAILED",
  "IPv4 INCOMPLETE": "IPv4: INCOMPLETE",
  "IPv6 FAILED": "IPv6: FAILED",
  "IPv6 INCOMPLETE": "IPv6: INCOMPLETE"
};

var version = '0.3.0';
var groups = [
    { key: 'system', icon: '▣', title: 'System', ids: ['memory', 'load', 'temperature', 'tmp', 'swap', 'clock', 'uptime', 'packages', 'ubus', 'tasks', 'blocked_tasks', 'oom', 'dirty_memory', 'file_handles', 'cpu_pressure', 'memory_pressure', 'io_pressure', 'entropy'] },
    { key: 'storage', icon: '▤', title: 'Storage', ids: ['storage', 'overlay_mode', 'overlay_backing', 'extroot', 'usb', 'usb_free', 'usb_usage', 'usb_fs', 'usb_access', 'inode', 'block_entries', 'block_reads', 'block_writes', 'block_inflight'] },
    { key: 'network', icon: '⇄', title: 'Network and routing', ids: ['wan', 'lan', 'route4', 'route6', 'gateway', 'ping', 'latency', 'jitter', 'loss', 'mtu', 'interface_errors', 'ethernet', 'conntrack', 'tcp_established', 'tcp_retransmits', 'tcp_listen_drops', 'forward4', 'forward6', 'routes4', 'routes6', 'rules4', 'rules6', 'neighbors_unresolved', 'wan_addresses4', 'wan_addresses6'] },
    { key: 'dns', icon: '◎', title: 'DNS and DHCP', ids: ['dns', 'dns_latency', 'dnsmasq', 'odhcpd', 'dns_udp', 'dns_tcp', 'dhcp4_socket', 'dhcp6_socket', 'dhcp_leases', 'dhcp_expired'] },
    { key: 'wireless', icon: '◔', title: 'Wireless', ids: ['wireless', 'wifi_disabled', 'wifi_pending', 'wifi_ap', 'wifi_sta', 'wifi_channels', 'wifi_clients', 'wifi_width', 'wifi_weak', 'wifi_retries'] },
    { key: 'firewall', icon: '⬡', title: 'Firewall', ids: ['firewall', 'ssh_port', 'http_port', 'https_port', 'upnp', 'wan_accept', 'firewall_redirects'] },
    { key: 'vpn', icon: '◇', title: 'VPN and routing', ids: ['wireguard', 'steer', 'podkop', 'openvpn', 'steer_down', 'wg_peers', 'wg_recent', 'podkop_instances', 'zapret'] },
    { key: 'logs', icon: '≡', title: 'Logs', ids: ['kernel_log', 'system_log', 'oom_log', 'network_log'] },
    { key: 'integration', icon: '⊕', title: 'Integration', ids: ['collector', 'observer_entries', 'telegram_component'] }
];
var statusOrder = ['ok', 'warning', 'critical', 'unknown', 'skipped'];
var icons = { ok: '✓', warning: '!', critical: '✕', unknown: '?', skipped: '–' };
function notApplicable(c) { return c.status === 'skipped' && ['optional_absent','wg_none','usb_none','inode_not_applicable'].indexOf(c.code) >= 0; }
function summarize(report) {
    var counts = { ok: 0, warning: 0, critical: 0, unknown: 0, skipped: 0 };
    if (!report) return { counts: counts, completed: 0, state: 'unknown', title: 'Not run yet' };
    report.checks.forEach(function(c) { counts[c.status]++; });
    var completed = counts.ok + counts.warning + counts.critical;
    if (counts.critical) return { counts: counts, completed: completed, state: 'critical', title: 'Critical issues detected' };
    if (counts.warning) return { counts: counts, completed: completed, state: 'warning', title: 'Attention required' };
    if (counts.unknown || report.checks.some(function(c) { return c.status === 'skipped' && !notApplicable(c); })) return { counts: counts, completed: completed, state: 'unknown', title: 'Diagnostics incomplete' };
    return { counts: counts, completed: completed, state: 'ok', title: 'No issues detected in completed checks' };
}
function matches(c, filter) {
    if (filter === 'issues') return c.status === 'warning' || c.status === 'critical';
    if (filter === 'unverified') return c.status === 'unknown' || c.status === 'skipped';
    if (statusOrder.indexOf(filter) >= 0) return c.status === filter;
    return true;
}
function initialLanguage() {
    try { return window.localStorage.getItem('nightfall-doctor-language') === 'en' ? 'en' : 'ru'; }
    catch (e) { return 'ru'; }
}

function recommendation(c) {
    if (v030Checks.indexOf(c.id) >= 0) return 'Review related measurements and the technical source. Do not change settings based on a single observation.';
    if (priorityChecks.indexOf(c.id) >= 0) return 'Compare these local observations with related checks; missing or zero data can be normal depending on router configuration.';
    if (c.code === 'file_handle_bp') return 'Review file handle consumption before changing system limits.';
    if (c.code === 'forwarding_state') return 'Check whether forwarding is intended for this device; do not change routing based on this flag alone.';
    if (extraChecks.indexOf(c.id) >= 0) return 'Compare repeated measurements and related checks; a single historical counter does not establish a fault.';
    if (c.code === 'thermal_millidegrees') return 'Compare the measured temperature with the limits for your specific hardware; overheating was not evaluated.';
    if (c.code === 'active_disabled') return 'Run network checks to test this item.';
    if (c.code === 'gateway_average_us' && c.status === 'warning') return 'Repeat a network scan and compare with other connectivity tests before changing routing.';
    if (['gateway_no_reply','gateway_unavailable','variation_unavailable','dns_timing_unavailable','mtu_unavailable','ethernet_no_link','ethernet_unavailable'].indexOf(c.code) >= 0) return 'Compare related results before changing settings; missing evidence is not proof of failure.';
    if (c.code === 'clock_implausible') return 'Check the configured time service and system clock; do not disable certificate validation.';
    if (c.code === 'net_error_counters' || c.code === 'rtt_variation_us') return 'Compare repeat measurements; a single short probe or historical counter does not establish a fault.';
    if (c.status === 'ok' || c.status === 'skipped') return 'No further action required for this finding.';
    switch (c.code) {
    case 'storage_log_count': case 'system_error_count': return 'Review recent log entries locally; do not share unredacted logs.';
    case 'packet_loss': case 'ping_average_us': return 'Repeat a network scan and compare with other connectivity tests before changing routing.';
    case 'usb_free_kib': case 'filesystem_percent': return 'Review filesystem usage and create a backup before removing data.';
    case 'ipv6_default_unverified': case 'optional_state_unknown': case 'optional_stopped': case 'optional_partial': case 'extroot_unverified': case 'usb_read_only': case 'steer_no_up': case 'collector_stale': return 'No fault is established. Review the explanation if this component is expected to work.';
    case 'load_per_cpu': return 'Review sustained load and running processes; a short spike is not proof of a fault.';
    case 'conntrack_basis_points':
    case 'conntrack_percent': return 'Inspect connection counts and traffic sources before changing conntrack limits.';
    case 'tmp_kib': return 'Check temporary files and active services; do not delete files used by running services.';
    case 'overlay_ro': return 'Back up configuration and inspect storage/kernel errors. Do not force a writable remount before identifying the cause.';
    case 'overlay_kib': return 'Check the writable filesystem usage and remove only files or optional packages you know are safe to remove.';
    case 'memory_kib': return 'Inspect running processes and memory usage; avoid stopping unknown system services.';
    case 'default_absent': return 'Check WAN settings and routing rules. For IPv6, first confirm that external IPv6 is actually expected; do not enable it just to clear this warning.';
    case 'interface_down': return 'Check physical connectivity and the intended interface configuration in Network → Interfaces.';
    case 'ping_no_reply': return 'Check whether ICMP is blocked, and compare with DNS and WAN results before changing settings.';
    case 'dns_no_reply': return 'Check the configured resolver and its reachability; compare with the ping result.';
    case 'fw4_absent': return 'Confirm which firewall implementation is intended and inspect its service status. Do not disable the firewall.';
    case 'service_stopped':
    case 'service_partial': return 'Check whether these service instances are intended to run, then inspect the system log for errors.';
    default: return 'Review the check explanation before making any changes.';
    }
}

// Cards display a concise finding, not merely a generic status.
var shortResults = {
    gateway_no_reply: 'No reply', gateway_unavailable: 'No measurement', ethernet_no_link: 'No active links',
    inode_not_applicable: 'Not applicable',
    usb_read_only: 'Read-only mount',
    usb_read_write: 'Read/write',
    extroot_internal: 'Not used',
    extroot_usb: 'USB',
    extroot_unverified: 'Unknown',
    optional_absent: 'Not applicable',
    optional_stopped: 'Stopped',
    optional_partial: 'Partly running',
    wg_none: 'Not applicable',
    steer_no_up: 'Not detected',
    vpn_service_running: 'Running',
    usb_fs_ext2: 'ext2',
    usb_fs_ext3: 'ext3',
    usb_fs_ext4: 'ext4',
    usb_fs_exfat: 'exFAT',
    usb_fs_vfat: 'FAT (vfat)',
    usb_fs_ntfs: 'ntfs',
    usb_fs_ntfs3: 'ntfs3',
    usb_fs_fuseblk: 'FUSE block filesystem',
    usb_fs_btrfs: 'btrfs',
    usb_fs_xfs: 'xfs',
    usb_fs_f2fs: 'f2fs',
    usb_fs_iso9660: 'iso9660',
    usb_fs_udf: 'udf',
    usb_fs_other: 'Other filesystem type',
    usb_fs_mixed: 'Multiple filesystem types',
    overlay_rw: 'Read/write', overlay_ro: 'Read-only mount',
    overlay_flash: 'UBI / MTD', overlay_block: 'Block device',
    apk_present: 'apk', opkg_present: 'opkg', ubus_present: 'Detected',
    package_manager_unknown: 'Not detected', ubus_unavailable: 'Not detected',
    service_running: 'Running', service_stopped: 'Stopped', service_partial: 'Partly running',
    interface_up: 'Active', interface_down: 'Inactive',
    wireless_all_up: 'All radios up', wireless_all_down: 'All radios down', wireless_mixed: 'Mixed radio states',
    default_present: 'Route present', default_absent: 'No default route', ipv6_default_unverified: 'Route unverified',
    ping_reply: 'Reply received', ping_no_reply: 'No reply', dns_reply: 'Name resolved', dns_no_reply: 'Lookup failed',
    fw4_present: 'Table present', fw4_absent: 'Table absent', usb_none: 'No mounted USB'
};
function formatMeasurement(code, value, tr, language) {
    return formatUnit(measurementUnits[code], value, tr, language);
}
function formatUnit(unit, value, tr, language) {
    if (value == null || !unit) return '';
    if (unit === 'epoch') return new Date(value * 1000).toLocaleString(language === 'ru' ? 'ru-RU' : 'en-US');
    if (unit === 'duration') { var d = Math.floor(value/86400), h = Math.floor(value%86400/3600), m = Math.floor(value%3600/60); return (d ? d + ' ' + tr('d') + ' ' : '') + h + ' ' + tr('h') + ' ' + m + ' ' + tr('min') + ' ' + Math.floor(value%60) + ' ' + tr('s'); }
    if (unit === 'bytes') return value + ' ' + tr('B');
    if (unit === 'mhz') return value + ' ' + tr('MHz');
    if (unit === 'mbps') return value + ' ' + tr('Mbit/s');
    if (unit === 'ms') return value + ' ' + tr('ms');
    if (unit === 'us') return (value / 1000).toFixed(1) + ' ' + tr('ms');
    if (unit === 'seconds') return Math.round(value) + ' ' + tr('s');
    if (unit === 'kib') return value >= 1048576 ? (value / 1048576).toFixed(1) + ' ' + tr('GiB') : (value / 1024).toFixed(1) + ' ' + tr('MiB');
    if (unit === 'temp') return (value / 1000).toFixed(1) + ' °C';
    if (unit === 'percent') return Math.round(value * 10) / 10 + '%';
    if (unit === 'basis_points') return (value / 100).toLocaleString(language === 'ru' ? 'ru-RU' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
    if (unit === 'count') return String(Math.round(value * 10) / 10);
    return '';
}
function addSamples(history, report, timestamp) {
    report.checks.forEach(function(c) {
        if (c.value === null || !own(measurementUnits, c.code) || measurementUnits[c.code] === 'epoch') return;
        var series = history[c.id];
        if (!series || series.code !== c.code) series = history[c.id] = { code: c.code, points: [] };
        series.points.push({ time: timestamp, value: c.value });
        if (series.points.length > 30) series.points.shift();
    });
}
function chartGeometry(points, width, height, padding) {
    var values = points.map(function(p) { return p.value; });
    var min = Math.min.apply(null, values), max = Math.max.apply(null, values);
    var first = points[0].time, last = points[points.length - 1].time;
    // A flat series stays centered. Use actual scan time when timestamps differ.
    return points.map(function(p, i) {
        var x = padding + (width - 2 * padding) * (last > first ? Math.max(0, Math.min(1, (p.time - first) / (last - first))) : i / Math.max(1, points.length - 1));
        var y = padding + (height - 2 * padding) * (max === min ? .5 : 1 - (p.value - min) / (max - min));
        return x.toFixed(2) + ',' + y.toFixed(2);
    }).join(' ');
}
function lineChart(points, small, label) {
    var ns = 'http://www.w3.org/2000/svg', w = 640, h = small ? 52 : 180, pad = small ? 6 : 12;
    function node(tag, attrs) {
        var el = document.createElementNS(ns, tag);
        Object.keys(attrs).forEach(function(k) { el.setAttribute(k, attrs[k]); });
        return el;
    }
    var svg = node('svg', { viewBox: '0 0 ' + w + ' ' + h, preserveAspectRatio: 'none', 'class': small ? 'nfd-spark' : 'nfd-chart', 'aria-hidden': small ? 'true' : 'false' });
    if (!small) {
        svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label);
        [0, .25, .5, .75, 1].forEach(function(f) {
            var y = pad + (h - 2 * pad) * f;
            svg.appendChild(node('line', { x1: pad, x2: w - pad, y1: y, y2: y, 'class': 'nfd-chart-grid' }));
        });
    }
    svg.appendChild(node('polyline', { points: chartGeometry(points, w, h, pad), 'class': 'nfd-chart-line', 'vector-effect': 'non-scaling-stroke' }));
    return svg;
}

// Stored reports are validated exactly like RPC reports before use.
var archiveKey = 'nightfall-doctor-history-v2', enabledKey = 'nightfall-doctor-history-enabled-v2';
function decodeArchive(raw, now) {
    if (typeof raw !== 'string' || raw.length > 300000) return [];
    try {
        var list = JSON.parse(raw);
        if (!Array.isArray(list)) return [];
        return list.slice(-30).map(function(item) {
            try {
                if (!item || !Number.isSafeInteger(item.time) || item.time < 1700000000000 || item.time > now + 300000 ||
                    !Number.isFinite(item.elapsed) || item.elapsed < 0 || item.elapsed > 300000) return null;
                return { time: item.time, elapsed: item.elapsed, report: validateReport(item.report, true) };
            } catch (e) { return null; }
        }).filter(Boolean).sort(function(a,b) { return a.time-b.time; });
    } catch (e) { return []; }
}
function validateCollector(data) {
    if (!data || data.schema !== 1 || !Array.isArray(data.points) || data.points.length > 240) throw new Error('Invalid Collector history');
    var last = 0;
    return data.points.map(function(p) {
        if (!Array.isArray(p) || p.length !== 2 || !Number.isSafeInteger(p[0]) || p[0] < 1700000000 || p[0] > 4102444800 ||
            p[0] <= last || !Number.isSafeInteger(p[1]) || p[1] < 0 || p[1] > 10000000) throw new Error('Invalid Collector point');
        last = p[0];
        return { time: p[0]*1000, value: p[1] };
    });
}
function interactiveChart(points, code, tr, language) {
    var values = points.map(function(p) { return p.value; });
    var min = Math.min.apply(null, values), max = Math.max.apply(null, values);
    var svg = lineChart(points, false, tr('Manual scan history'));
    var coords = chartGeometry(points, 640, 180, 12).split(' ').map(function(s) { return s.split(',').map(Number); });
    var marker = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    marker.setAttribute('r', '5'); marker.setAttribute('class', 'nfd-chart-marker'); svg.appendChild(marker);
    var readout = E('div', { 'class': 'nfd-chart-readout', 'data-chart-value': 'true', 'aria-live': 'polite' }, '');
    var range = E('input', { type: 'range', min: 0, max: points.length-1, step: 1, 'class': 'nfd-chart-range', 'aria-label': tr('Selected measurement') });
    function choose(index) {
        index = Math.max(0, Math.min(points.length-1, Math.round(Number(index) || 0)));
        range.value = index;
        marker.setAttribute('cx', coords[index][0]); marker.setAttribute('cy', coords[index][1]);
        var p = points[index];
        readout.textContent = new Date(p.time).toLocaleString(language === 'ru' ? 'ru-RU' : 'en-US') + ' · ' + formatMeasurement(code,p.value,tr,language);
        range.setAttribute('aria-valuetext', readout.textContent);
    }
    range.addEventListener('input', function() { choose(range.value); });
    svg.addEventListener('pointermove', function(ev) {
        if (ev.pointerType === 'touch') return;
        var box = svg.getBoundingClientRect();
        if (!box.width) return;
        var x = (ev.clientX-box.left)*640/box.width, nearest = 0;
        coords.forEach(function(p,i) { if(Math.abs(p[0]-x)<Math.abs(coords[nearest][0]-x)) nearest=i; });
        choose(nearest);
    });
    var axis = E('div', { 'class': 'nfd-chart-axis' }, [
        E('span', {}, max===min?'':formatMeasurement(code,max,tr,language)),
        E('span', {}, formatMeasurement(code,(min+max)/2,tr,language)),
        E('span', {}, max===min?'':formatMeasurement(code,min,tr,language))
    ]);
    choose(points.length-1);
    return E('div', { 'class': 'nfd-chart-panel' }, [E('div', { 'class': 'nfd-chart-layout' }, [axis,svg]),readout,range]);
}

return view.extend({
    handleSaveApply: null, handleSave: null, handleReset: null,
    render: function() {
        var language = initialLanguage(), report = null, filter = 'all', phase = 'idle', stamp = null;
        var lastMode = null, started = 0, elapsed = null, collapsed = Object.create(null), expanded = Object.create(null);
        var filters = ['all', 'issues', 'unverified'].concat(statusOrder);
        var history = Object.create(null), modalTrigger = null, archive = [], archiveView = -1, historyEnabled = false, historyError = false;
        try {
            historyEnabled = window.localStorage.getItem(enabledKey) === '1';
            if (historyEnabled) archive = decodeArchive(window.localStorage.getItem(archiveKey), Date.now());
        } catch (e) { historyEnabled = false; }
        archive.forEach(function(item) { addSamples(history,item.report,item.time); });
        if (archive.length) {
            var saved = archive[archive.length-1]; archiveView = archive.length-1;
            report = saved.report; stamp = new Date(saved.time); elapsed = saved.elapsed; lastMode = report.active; phase = 'done';
        }
        function persistArchive() {
            if (!historyEnabled) return;
            try { window.localStorage.setItem(archiveKey, JSON.stringify(archive)); window.localStorage.setItem(enabledKey, '1'); historyError = false; }
            catch (e) { historyError = true; historyEnabled = false; try { window.localStorage.removeItem(enabledKey); window.localStorage.removeItem(archiveKey); } catch (ignore) {} }
        }
        function selectFilter(next) {
            filter = filters.indexOf(next) >= 0 ? next : 'all';
            // A filter always exposes its matching categories; manual collapse remains available.
            collapsed = Object.create(null);
            filterSelect.value = filter;
            renderResults();
        }
        function tr(s) { return language === 'ru' && own(russian, s) ? russian[s] : s; }
        var result = E('div', { 'class': 'nfd-results', 'aria-live': 'polite' }, []);
        var heading = E('p', { 'class': 'nfd-subtitle' }, '');
        var readonly = E('span', { 'class': 'nfd-readonly' }, '');
        var intro = E('p', { 'class': 'nfd-muted' }, '');
        var local = E('button', { 'class': 'btn cbi-button cbi-button-action', 'type': 'button', 'data-action': 'local' }, '');
        var network = E('button', { 'class': 'btn cbi-button', 'type': 'button', 'data-action': 'network' }, '');
        var download = E('button', { 'class': 'btn cbi-button', 'type': 'button', 'disabled': true, 'data-action': 'download' }, '');
        var repeat = E('button', { 'class': 'btn cbi-button', type: 'button', disabled: true, 'data-action': 'repeat' }, '');
        var languageLabel = E('span', {}, '');
        var languageSelect = E('select', { 'data-action': 'language' }, [
            E('option', { value: 'ru' }, 'Русский'), E('option', { value: 'en' }, 'English')
        ]);
        languageSelect.value = language;
        var filterLabel = E('span', {}, '');
        var filterAll = E('option', { value: 'all' }, '');
        var filterIssues = E('option', { value: 'issues' }, '');
        var filterUnverified = E('option', { value: 'unverified' }, '');
        var statusOptions = statusOrder.map(function(s) { return E('option', { value: s }, ''); });
        var filterSelect = E('select', { 'data-action': 'filter', disabled: true }, [filterAll, filterIssues, filterUnverified].concat(statusOptions));
        filterSelect.value = filter;
        var archiveToggle = E('input', { type: 'checkbox', 'data-action': 'archive-toggle' });
        var archiveLabel = E('span', {}, '');
        var archiveSelect = E('select', { 'data-action': 'archive-select' }, []);
        var archiveTitle = E('span', {}, '');
        var archiveClear = E('button', { type: 'button', 'class': 'nfd-mini', 'data-action': 'archive-clear' }, '');
        var archiveNote = E('p', { 'class': 'nfd-muted' }, '');
        var detailDialog = E('dialog', { 'class': 'nfd-detail-dialog', 'aria-label': 'Nightfall Doctor' }, []);
        detailDialog.addEventListener('close', function() {
            if (modalTrigger && modalTrigger.isConnected !== false && typeof modalTrigger.focus === 'function') modalTrigger.focus({ preventScroll: true });
            modalTrigger = null;
        });
        var root = E('div', { 'class': 'nfd', lang: language }, [
            E('link', { rel: 'stylesheet', href: L.resource('view/nightfall-doctor/dashboard.css') }),
            E('div', { 'class': 'nfd-header' }, [
                E('div', { 'class': 'nfd-brand' }, [
                    E('img', { 'class': 'nfd-logo', src: L.resource('view/nightfall-doctor/logo.svg'), alt: '', width: 56, height: 56 }),
                    E('div', {}, [E('h2', {}, ['Nightfall Doctor', E('span', { 'class': 'nfd-version', 'data-version': version }, 'v' + version)]), heading, readonly])
                ]),
                E('label', { 'class': 'nfd-field' }, [languageLabel, languageSelect])
            ]),
            intro,
            E('div', { 'class': 'nfd-controls' }, [
                E('div', { 'class': 'nfd-actions' }, [local, network, repeat, download]),
                E('div', { 'class': 'nfd-toolbar' }, [E('label', { 'class': 'nfd-field' }, [filterLabel, filterSelect])])
            ]),
            E('div', { 'class': 'nfd-archive' }, [
                E('label', { 'class': 'nfd-archive-toggle' }, [archiveToggle,archiveLabel]),
                E('label', { 'class': 'nfd-field' }, [archiveTitle,archiveSelect]), archiveClear, archiveNote
            ]), result, detailDialog
        ]);
        function renderChrome() {
            root.setAttribute('lang', language);
            heading.textContent = tr('Router diagnostics');
            readonly.textContent = tr('Read only');
            intro.textContent = tr('Read-only diagnostics. Local checks do not contact external hosts. Network checks send a ping to 1.1.1.1 and resolve example.com from the router.');
            local.textContent = tr('Local checks');
            network.textContent = tr('Network checks');
            download.textContent = tr('Download JSON');
            repeat.textContent = tr('Repeat diagnostics');
            repeat.disabled = lastMode === null || phase === 'running';
            languageLabel.textContent = tr('Language');
            filterLabel.textContent = tr('Select filter');
            filterAll.textContent = tr('All checks');
            filterIssues.textContent = tr('Issues and warnings');
            filterUnverified.textContent = tr('Unverified');
            statusOptions.forEach(function(option, i) { option.textContent = tr(statuses[statusOrder[i]]); });
            local.disabled = network.disabled = phase === 'running';
            download.disabled = filterSelect.disabled = !report || phase === 'running';
            archiveToggle.checked = historyEnabled; archiveToggle.disabled = phase === 'running';
            archiveLabel.textContent = tr('Save history on this browser');
            archiveTitle.textContent = tr('Saved diagnostic history');
            archiveClear.textContent = tr('Clear history');
            archiveClear.disabled = !archive.length || phase === 'running';
            archiveSelect.disabled = !archive.length || phase === 'running';
            var options = [E('option', { value: '-1' }, tr('Latest report'))];
            archive.forEach(function(item,i) {
                var stats = summarize(item.report);
                options.push(E('option', { value: String(i) }, new Date(item.time).toLocaleString(language === 'ru' ? 'ru-RU' : 'en-US') + ' · ' + tr(item.report.active ? 'Network mode' : 'Local mode') + ' · ' + stats.counts.warning + '/' + stats.counts.critical));
            });
            archiveSelect.replaceChildren.apply(archiveSelect,options);
            archiveSelect.value = String(archiveView);
            archiveNote.textContent = historyError ? tr('History storage is unavailable.') : tr('Up to 30 reports, stored only on this browser when enabled.');
        }
        function resultValue(c) {
            if (c.code === 'collector_age') return tr('Active') + ' · ' + formatMeasurement(c.code,c.value,tr,language);
            if (c.code === 'steer_up_count') return tr('Active outputs') + ': ' + c.value;
            if (c.code === 'system_error_count') return tr('Log error entries') + ': ' + c.value;
            return formatMeasurement(c.code, c.value, tr, language) || tr(shortResults[c.code] || (c.status === 'unknown' ? 'No measurement' : statuses[c.status]));
        }
        function statusText(c) {
            // A readable thermal sensor does not certify a safe temperature.
            return tr((((priorityChecks.indexOf(c.id) >= 0 || v030Checks.indexOf(c.id) >= 0) && c.status === 'ok') || ['thermal_millidegrees','clock_plausible','uptime_seconds','rtt_variation_us','wan_mtu_bytes','net_error_counters','dns_elapsed_ms','ethernet_links','task_count','blocked_task_count','oom_kill_count','dirty_memory_kib','tcp_established_count','tcp_retransmit_count','tcp_listen_drop_count'].indexOf(c.code) >= 0) ? 'Measured' : (c.code === 'optional_absent' || c.code === 'wg_none' || c.code === 'usb_none' || c.code === 'inode_not_applicable') ? 'Not applicable' : statuses[c.status]);
        }
        function showCheck(c, trigger) {
            if (detailDialog.open) return;
            modalTrigger = trigger;
            var close = E('button', { type: 'button', 'class': 'nfd-dialog-close', 'data-modal-close': 'true', 'aria-label': tr('Close') }, '×');
            close.addEventListener('click', function() { if (typeof detailDialog.close === 'function') detailDialog.close(); else detailDialog.removeAttribute('open'); });
            var children = [
                E('div', { 'class': 'nfd-dialog-head' }, [
                    E('h3', {}, tr(labels[c.id])), close
                ]),
                E('div', { 'class': 'nfd-dialog-current nfd-' + c.status }, [
                    E('div', {}, [E('span', { 'class': 'nfd-muted' }, tr('Current result')), E('strong', { 'class': 'nfd-dialog-value' }, resultValue(c))]),
                    E('span', { 'class': 'nfd-badge nfd-' + c.status }, icons[c.status] + ' ' + statusText(c))
                ]),
                E('p', { 'class': 'nfd-muted nfd-dialog-time' }, tr('Last scan') + ': ' + stamp.toLocaleString(language === 'ru' ? 'ru-RU' : 'en-US'))
            ];
            var head = children;
            var rows = [];
            Object.keys(c.details || {}).forEach(function(k) {
                if (!own(detailFields,k)) return;
                var field=detailFields[k];
                rows.push([tr(field[0]),formatUnit(field[1],c.details[k],tr,language)]);
            });
            var detailContent = [E('p', {}, tr(messages[c.code]))];
            if (rows.length) detailContent.push(E('h4',{},tr('Recorded measurements')), E('div', {'class':'nfd-detail-grid'},rows.map(function(r) {
                return E('div', {'class':'nfd-detail-pair'},[E('span',{},r[0]), E('strong',{},r[1])]);
            })));
            else detailContent.push(E('p', {'class':'nfd-muted'},tr('No additional numeric fields were recorded.')));
            if (['memory','storage','tmp'].indexOf(c.id) >= 0 && c.details && c.details.total_kib > 0 && c.value !== null && c.value <= c.details.total_kib) {
                var pct = Math.max(0,Math.min(100,c.value/c.details.total_kib*100));
                detailContent.push(E('div',{'class':'nfd-detail-share'},[E('span',{},tr('Available share')+': '+pct.toFixed(1)+'%'),E('div',{'class':'nfd-progress'},[E('div',{'class':'nfd-progress-fill',style:'width:'+pct+'%'})])]));
            }
            if (c.id === 'clock') detailContent.push(E('p',{'class':'nfd-muted'},tr('Router clock is displayed in the browser time zone.')));
            var related=(relatedChecks[c.id] || []).map(function(id){return report.checks.find(function(x){return x.id===id;});}).filter(Boolean);
            if (related.length) detailContent.push(E('h4',{},tr('Related checks')), E('div',{'class':'nfd-related'},related.map(function(x) {
                return E('div',{'class':'nfd-related-row nfd-'+x.status},[E('span',{},tr(labels[x.id])),E('strong',{},resultValue(x)),E('span',{'class':'nfd-badge nfd-'+x.status},icons[x.status]+' '+statusText(x))]);
            })));
            var detailsPanel=E('div',{'class':'nfd-dialog-section','data-detail-pane':'details'},detailContent);
            children = [];
            var series = history[c.id];
            if (c.value !== null && series && series.code === c.code) {
                var points = series.points.filter(function(p) { return p.time <= stamp.getTime(); });
                if (!points.length) points = [{ time: stamp.getTime(), value: c.value }];
                var values = points.map(function(p) { return p.value; });
                var min = Math.min.apply(null, values), max = Math.max.apply(null, values);
                var avg = values.reduce(function(a, b) { return a + b; }, 0) / values.length;
                var metrics = [[tr('Minimum'), formatMeasurement(c.code, min, tr, language)], [tr('Average'), formatMeasurement(c.code, avg, tr, language)], [tr('Maximum'), formatMeasurement(c.code, max, tr, language)], [tr('Samples'), String(values.length)]];
                var historyChildren = [
                    E('div', { 'class': 'nfd-history-heading' }, [E('h4', {}, tr('Measurement history')), E('span', { 'class': 'nfd-muted' }, tr(historyEnabled ? 'Saved in this browser' : 'This session only'))]),
                    E('div', { 'class': 'nfd-history-metrics' }, metrics.map(function(m) {
                        return E('div', {}, [E('span', {}, m[0]), E('strong', {}, m[1])]);
                    }))
                ];
                if (points.length > 1) {
                    historyChildren.push(interactiveChart(points,c.code,tr,language));
                    historyChildren.push(E('div', { 'class': 'nfd-chart-times' }, [
                        E('span', {}, new Date(points[0].time).toLocaleTimeString(language === 'ru' ? 'ru-RU' : 'en-US')),
                        E('span', {}, new Date(points[points.length - 1].time).toLocaleTimeString(language === 'ru' ? 'ru-RU' : 'en-US'))
                    ]));
                } else historyChildren.push(E('p', { 'class': 'nfd-muted' }, tr('Repeat diagnostics to collect more measurements.')));
                historyChildren.push(E('p', { 'class': 'nfd-muted' }, tr('Numeric manual readings, up to 30.')));
                children.push(E('div', { 'class': 'nfd-dialog-section', 'data-history': c.id, 'data-series': c.id }, historyChildren));
            } else children.push(E('p', { 'class': 'nfd-muted' }, tr('No time series for this check.')));
            if ((c.id === 'latency' || c.id === 'collector') && report.checks.some(function(x) { return x.id === 'collector' && x.code !== 'optional_absent'; })) {
                var collectButton = E('button', { type:'button', 'class':'nfd-mini', 'data-collector-load':'true' }, tr('Load Collector latency history'));
                var collectBody = E('div', { 'class':'nfd-collector-chart', 'data-series':'latency' }, []);
                collectButton.addEventListener('click', function() {
                    if (collectButton.disabled) return;
                    collectButton.disabled = true; collectBody.textContent = tr('Loading…');
                    Promise.resolve().then(collectorHistory).then(function(data) {
                        var samples = validateCollector(data);
                        if (!samples.length) { collectBody.textContent = tr('No compatible Collector samples available.'); return; }
                        var nodes = [E('h4', {}, tr('Collector latency (separate source)')), E('p', { 'class':'nfd-muted' }, tr('Collector samples cover at most the last hour; they are not mixed with Doctor probes.'))];
                        if (samples.length > 1) nodes.push(interactiveChart(samples,'ping_average_us',tr,language));
                        else nodes.push(E('p', {}, formatMeasurement('ping_average_us',samples[0].value,tr,language)));
                        collectBody.replaceChildren.apply(collectBody,nodes);
                    }).catch(function() { collectBody.textContent = tr('Collector history could not be loaded.'); }).finally(function() { collectButton.disabled = false; });
                });
                children.push(E('div', { 'class':'nfd-dialog-section' }, [E('h4',{},tr('Collector history')),collectButton,collectBody]));
            }
            var historyPanel=E('div',{'data-detail-pane':'history'},children);
            children=[];
            if (c.id === 'system_log') {
                var logBody = E('div', {}, []);
                var logButton = E('button', { type:'button', 'class':'nfd-mini', 'data-log-load':'true' }, tr('Load current log breakdown'));
                logButton.addEventListener('click', function() {
                    if (logButton.disabled) return;
                    logButton.disabled = true;
                    logBody.textContent = tr('Loading…');
                    Promise.resolve().then(logSummary).then(function(data) {
                        if (!data || data.schema !== 1 || data.available !== true ||
                            !['cron','steer','other','cron_routine'].every(function(k) { return Number.isSafeInteger(data[k]) && data[k] >= 0 && data[k] <= 200; }) ||
                            data.cron + data.steer + data.other + data.cron_routine > 200) throw new Error('Invalid log summary');
                        logBody.replaceChildren(E('p', {}, tr('Cron') + ': ' + data.cron + ' · ' + tr('Steer') + ': ' + data.steer + ' · ' + tr('Other sources') + ': ' + data.other), E('p', {}, tr('Routine Cron launches (excluded)') + ': ' + data.cron_routine), E('p', {'class':'nfd-muted'}, tr('Current Steer warnings can be compared with the Steer output check; a log entry alone does not establish a current outage.')));
                    }).catch(function() { logBody.textContent = tr('Log breakdown unavailable.'); }).finally(function() { logButton.disabled = false; });
                });
                children.push(E('div', { 'class':'nfd-dialog-section' }, [E('h4',{},tr('Current log breakdown')),E('p',{'class':'nfd-muted'},tr('This is a new read of the last 200 messages, not the saved report.')),logButton,logBody]));
            }
            children.push(E('div', { 'class': 'nfd-dialog-section' }, [
                E('h4', {}, tr('What this check means')), E('p', {}, tr(messages[c.code])),
                E('h4', {}, tr('Recommendation')), E('p', {}, tr(recommendation(c)))
            ]));
            var analysisPanel=E('div',{'data-detail-pane':'analysis'},children);
            var technicalPanel=E('div',{'class':'nfd-dialog-section','data-detail-pane':'technical'},[
                E('h4',{},tr('Source and scope')), E('code',{},checkSources[c.id] || ''),
                E('p',{},tr('Diagnostic result code')+': '+c.code),
                E('p',{},tr('Reported status')+': '+statusText(c)),
                E('p',{'class':'nfd-muted'},tr('Read-only evidence from this report. No new diagnostic probe is launched when opening a card.'))
            ]);
            var panes=[detailsPanel,historyPanel,analysisPanel,technicalPanel], buttons=[];
            function selectDetail(index) {
                panes.forEach(function(p,i){p.hidden=i!==index;});
                buttons.forEach(function(b,i){b.setAttribute('aria-pressed',i===index?'true':'false');});
            }
            ['Diagnostic details','History','Analysis','Technical'].forEach(function(label,i){
                var button=E('button', {type:'button','class':'nfd-mini','data-detail-tab':['details','history','analysis','technical'][i],'aria-pressed':'false'},tr(label));
                button.addEventListener('click',function(){selectDetail(i);});
                buttons.push(button);
            });
            head.push(E('div',{'class':'nfd-detail-tabs',role:'group','aria-label':tr('Details')},buttons));
            head.push.apply(head,panes);
            selectDetail(0);
            detailDialog.replaceChildren.apply(detailDialog, head);
            detailDialog.setAttribute('aria-label', tr(labels[c.id]));
            detailDialog.setAttribute('data-modal-check', c.id);
            // Match the active theme's text polarity, including manually selected dark themes.
            if (typeof getComputedStyle === 'function' && detailDialog.style) {
                var color = getComputedStyle(root).color.match(/\d+(\.\d+)?/g);
                if (color && color.length >= 3)
                    detailDialog.style.colorScheme = .2126 * Number(color[0]) + .7152 * Number(color[1]) + .0722 * Number(color[2]) > 140 ? 'dark' : 'light';
            }
            if (typeof detailDialog.showModal === 'function') detailDialog.showModal();
            else detailDialog.setAttribute('open', '');
            if (typeof close.focus === 'function') close.focus();
        }
        function renderIssues() {
            var issues = report.checks.filter(function(c) { return matches(c, 'issues'); }).sort(function(a, b) {
                return (a.status === 'critical' ? 0 : 1) - (b.status === 'critical' ? 0 : 1);
            });
            var children = [E('h3', {}, tr('Detected issues') + ' · ' + issues.length)];
            if (!issues.length) children.push(E('p', { 'class': 'nfd-muted' }, tr('No issues in completed checks')));
            issues.forEach(function(c) {
                var open = !!expanded[c.id];
                var details = E('div', { 'class': 'nfd-issue-detail', 'data-issue-detail': c.id }, [
                    E('p', {}, tr(messages[c.code])),
                    E('strong', {}, tr('Recommendation')),
                    E('p', {}, tr(recommendation(c)))
                ]);
                details.hidden = !open;
                var toggle = E('button', { type: 'button', 'class': 'nfd-mini', 'data-detail': c.id, 'aria-expanded': open ? 'true' : 'false' }, tr(open ? 'Hide details' : 'Details'));
                toggle.addEventListener('click', function() {
                    open = !open; expanded[c.id] = open; details.hidden = !open;
                    toggle.textContent = tr(open ? 'Hide details' : 'Details');
                    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
                });
                children.push(E('div', { 'class': 'nfd-issue nfd-' + c.status }, [
                    E('div', { 'class': 'nfd-issue-head' }, [
                        E('strong', {}, icons[c.status] + ' ' + tr(labels[c.id])),
                        E('span', { 'class': 'nfd-badge nfd-' + c.status }, tr(statuses[c.status])),
                        toggle
                    ]), details
                ]));
            });
            return E('div', { 'class': 'nfd-panel nfd-issues', 'data-issues': 'true' }, children);
        }
        function renderConnectionOverview() {
            var steps=['wan','route4','gateway','ping','dns'].map(function(id){return report.checks.find(function(c){return c.id===id;});}).filter(Boolean);
            return E('div',{'class':'nfd-panel nfd-connection','data-connection-overview':'true'},[
                E('h3',{},tr('Connection overview')),
                E('div',{'class':'nfd-connection-steps'},steps.map(function(c){
                    var button=E('button',{type:'button','class':'nfd-path-step nfd-'+c.status,'data-path-step':c.id},[
                        E('span',{},tr(labels[c.id])), E('strong',{},resultValue(c)),
                        E('span',{'class':'nfd-badge nfd-'+c.status},icons[c.status]+' '+statusText(c))
                    ]);
                    button.addEventListener('click',function(){showCheck(c,button);});return button;
                })),
                E('p',{'class':'nfd-muted'},tr('Logical evidence, not a verified traffic path.')+' '+tr('Connection overview is not a verdict for clients or VPN traffic.'))
            ]);
        }
        function renderResults() {
            var stats = summarize(report);
            var total = report ? report.checks.length : Object.keys(rules).length;
            var optional = report ? report.checks.filter(notApplicable).length : 0;
            var applicable = total - optional;
            var health = E('div', { 'class': 'nfd-panel nfd-health nfd-' + stats.state }, [
                E('div', { 'class': 'nfd-health-main' }, [
                    E('span', { 'class': 'nfd-muted' }, tr('Health overview')),
                    E('h3', { 'data-health': stats.state }, icons[stats.state] + ' ' + tr(stats.title)),
                    E('p', { 'class': 'nfd-muted' }, tr('Coverage is limited to the checks in this report; it is not a security or connectivity guarantee.'))
                ]),
                E('div', { 'class': 'nfd-coverage' }, [
                    E('strong', {}, stats.completed + ' / ' + applicable),
                    E('span', { 'class': 'nfd-muted' }, tr('Completed checks') + ' · ' + tr('Applicable checks')),
                    E('span', { 'class': 'nfd-muted' }, tr('Not applicable checks') + ': ' + optional),
                    E('div', { 'class': 'nfd-progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': applicable, 'aria-valuenow': stats.completed, 'aria-label': tr('Completed checks') }, [
                        E('div', { 'class': 'nfd-progress-fill', style: 'width:' + (applicable ? stats.completed * 100 / applicable : 0) + '%' })
                    ])
                ])
            ]);
            var cards = E('div', { 'class': 'nfd-cards', 'aria-label': tr('Diagnostic summary') }, statusOrder.map(function(status) {
                var card = E('button', { type: 'button', 'class': 'nfd-panel nfd-stat nfd-' + status, 'data-filter-card': status,
                    'aria-pressed': filter === status ? 'true' : 'false', disabled: !report || phase === 'running' }, [
                    E('span', { 'class': 'nfd-stat-label' }, icons[status] + ' ' + tr(statuses[status])),
                    E('strong', { 'data-count': status }, report ? String(stats.counts[status]) : '—')
                ]);
                card.disabled = !report || phase === 'running';
                card.addEventListener('click', function() {
                    if (card.disabled) return;
                    selectFilter(filter === status ? 'all' : status);
                    // Restore keyboard focus after replacing the summary DOM.
                    if (typeof result.querySelector === 'function') {
                        var replacement = result.querySelector('[data-filter-card="' + status + '"]');
                        if (replacement && typeof replacement.focus === 'function') replacement.focus({ preventScroll: true });
                    }
                });
                return card;
            }));
            var content = [health, cards];
            if (phase === 'running') content.push(E('div', { 'class': 'nfd-panel nfd-notice', role: 'status' }, [
                E('span', { 'class': 'nfd-spinner', 'aria-hidden': 'true' }), ' ', tr('Running diagnostics…'), ' · ', tr(lastMode ? 'Network mode' : 'Local mode')
            ]));
            else if (phase === 'error') content.push(E('div', { 'class': 'nfd-panel nfd-notice nfd-critical', role: 'alert' }, tr('Diagnostics failed. Check rpcd and permissions.')));
            else if (!report) content.push(E('div', { 'class': 'nfd-panel nfd-notice' }, tr('Start local or network diagnostics to see results.')));
            else {
                content.push(E('p', { 'class': 'nfd-muted nfd-meta' }, tr('Last scan') + ': ' +
                    stamp.toLocaleString(language === 'ru' ? 'ru-RU' : 'en-US') + (archiveView >= 0 ? ' · ' + tr('Saved report') : '') + ' · ' + tr(report.active ? 'Network mode' : 'Local mode') + ' · ' +
                    tr('Elapsed time') + ': ' + (elapsed / 1000).toLocaleString(language === 'ru' ? 'ru-RU' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' ' + tr('s')));
                content.push(renderConnectionOverview());
                content.push(renderIssues());
                var shown = 0;
                groups.forEach(function(group) {
                    var items = group.ids.map(function(id) { return report.checks.find(function(c) { return c.id === id; }); }).filter(function(c) { return c && matches(c, filter); });
                    if (!items.length) return;
                    shown += items.length;
                    var closed = !!collapsed[group.key];
                    var rows = E('div', { 'class': 'nfd-rows nfd-rows-' + items.length, 'data-group-rows': group.key }, items.map(function(c) {
                            var value = formatMeasurement(c.code, c.value, tr, language);
                            var children = [
                                E('span', { 'class': 'nfd-check-title' }, [
                                    E('span', { 'class': 'nfd-check-label' }, tr(labels[c.id])),
                                    E('span', { 'class': 'nfd-badge nfd-' + c.status }, icons[c.status] + ' ' + statusText(c))
                                ]),
                                E('strong', { 'class': value ? 'nfd-value' : 'nfd-finding' }, resultValue(c))
                            ];
                            var series = history[c.id];
                            if (value && series && series.code === c.code) {
                                var visiblePoints = series.points.filter(function(p) { return p.time <= stamp.getTime(); });
                                if (visiblePoints.length > 1) children.push(lineChart(visiblePoints, true, ''));
                            }
                            children.push(E('span', { 'class': 'nfd-card-more' }, tr('Open details') + ' ›'));
                            var tile = E('button', { type: 'button', 'class': 'nfd-check nfd-' + c.status, 'data-check': c.id, 'data-series': c.id, 'aria-haspopup': 'dialog' }, children);
                            tile.addEventListener('click', function() { showCheck(c, tile); });
                            return tile;
                        }));
                    rows.hidden = closed;
                    var chevron = E('span', { 'class': 'nfd-chevron', 'aria-hidden': 'true' }, closed ? '▸' : '▾');
                    var toggle = E('button', { type: 'button', 'class': 'nfd-group-toggle', 'data-group': group.key, 'aria-expanded': closed ? 'false' : 'true' }, [
                        E('span', { 'class': 'nfd-group-icon', 'aria-hidden': 'true' }, group.icon),
                        E('strong', {}, tr(group.title)), E('span', { 'class': 'nfd-group-count' }, String(items.length)), chevron
                    ]);
                    toggle.addEventListener('click', function() {
                        closed = !closed; collapsed[group.key] = closed; rows.hidden = closed;
                        toggle.setAttribute('aria-expanded', closed ? 'false' : 'true'); chevron.textContent = closed ? '▸' : '▾';
                    });
                    content.push(E('div', { 'class': 'nfd-panel nfd-group' }, [toggle, rows]));
                });
                if (!shown) content.push(E('div', { 'class': 'nfd-panel nfd-notice' }, tr('No matching checks')));
            }
            result.replaceChildren.apply(result, content);
            result.setAttribute('aria-busy', phase === 'running' ? 'true' : 'false');
            renderChrome();
        }
        function run(scan, active) {
            if (phase === 'running') return;
            phase = 'running'; report = null; stamp = null; lastMode = active; archiveView = -1;
            started = performance.now(); elapsed = null; expanded = Object.create(null);
            renderResults();
            return Promise.resolve().then(scan).then(function(data) {
                var checked = validateReport(data);
                if (checked.active !== active) throw new Error('Unexpected diagnostic mode');
                report = checked; stamp = new Date(); addSamples(history, checked, stamp.getTime()); elapsed = Math.max(0, performance.now() - started); phase = 'done';
                archive.push({ time: stamp.getTime(), elapsed: elapsed, report: checked });
                if (archive.length > 30) archive.shift();
                persistArchive();
                renderResults();
            }).catch(function() {
                report = null; stamp = null; phase = 'error';
                renderResults();
            });
        }
        local.addEventListener('click', function() { run(localScan, false); });
        network.addEventListener('click', function() { run(networkScan, true); });
        repeat.addEventListener('click', function() { if (lastMode !== null) run(lastMode ? networkScan : localScan, lastMode); });
        filterSelect.addEventListener('change', function() {
            selectFilter(filterSelect.value);
        });
        languageSelect.addEventListener('change', function() {
            language = languageSelect.value === 'en' ? 'en' : 'ru';
            try { window.localStorage.setItem('nightfall-doctor-language', language); } catch (e) {}
            renderResults();
        });
        archiveToggle.addEventListener('change', function() {
            if (phase === 'running') return;
            historyEnabled = !!archiveToggle.checked; historyError = false;
            if (historyEnabled) persistArchive();
            else { try { window.localStorage.removeItem(enabledKey); window.localStorage.removeItem(archiveKey); } catch (e) { historyError = true; } }
            renderResults();
        });
        archiveSelect.addEventListener('change', function() {
            if (phase === 'running' || !archive.length) return;
            var index = Number(archiveSelect.value);
            if (!Number.isInteger(index) || index < -1 || index >= archive.length) return;
            var item = archive[index < 0 ? archive.length-1 : index];
            report = item.report; stamp = new Date(item.time); elapsed = item.elapsed; archiveView = index; phase = 'done';
            renderResults();
        });
        archiveClear.addEventListener('click', function() {
            if (phase === 'running') return;
            archive = []; history = Object.create(null); archiveView = -1; report = null; stamp = null; phase = 'idle';
            if (historyEnabled) persistArchive();
            else { try { window.localStorage.removeItem(archiveKey); } catch (e) { historyError = true; } }
            renderResults();
        });
        download.addEventListener('click', function() {
            if (!report || phase !== 'done') return;
            var url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2) + '\n'], { type: 'application/json' }));
            var a = E('a', { href: url, download: 'nightfall-doctor.json' });
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
        });
        renderResults();
        return root;
    }
});
