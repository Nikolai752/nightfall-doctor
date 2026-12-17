#!/usr/bin/env python3
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1] / 'luci-app-nightfall-doctor'
LIB = ROOT / 'root/usr/libexec'

class ScanTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.base = Path(self.tmp.name)
        self.bin = self.base / 'bin'
        self.bin.mkdir()
        self.busybox = shutil.which('busybox')
        if not self.busybox:
            self.fail('BusyBox is required')
        for app in ('awk', 'readlink', 'cat', 'tail'):
            (self.bin / app).symlink_to(self.busybox)
        self.mounts = self.base / 'mounts'
        self.memory = self.base / 'meminfo'
        self.mounts.write_text('/dev/test /overlay ext4 rw 0 0\n')
        self.memory.write_text('MemTotal: 262144 kB\nMemAvailable: 65536 kB\nDirty: 2048 kB\n')
        self.proc = self.base / 'proc'
        self.proc.mkdir()
        (self.proc / 'vmstat').write_text('oom_kill 2\n')
        (self.proc / 'file-nr').write_text('80 10 100\n')
        (self.proc / 'ip_forward').write_text('1\n')
        (self.proc / 'ipv6_forwarding').write_text('0\n')
        (self.proc / 'uptime').write_text('12345.50 100.00\n')
        (self.proc / 'net').mkdir()
        (self.proc / 'net/snmp').write_text('Tcp: RetransSegs CurrEstab\nTcp: 30 4\n')
        (self.proc / 'net/netstat').write_text('TcpExt: Other ListenDrops\nTcpExt: 7 3\n')
        (self.proc / 'net/dev').write_text('Inter-| Receive | Transmit\n  lo: 0 0 99 0 0 0 0 0 0 0 99 0 0 0 0 0\neth0: 100 10 2 3 0 0 0 0 200 20 4 5 0 0 0 0\n')
        (self.proc / 'stat').write_text('cpu 1 2 3\ncpu0 1 2 3\ncpu1 1 2 3\nprocs_blocked 1\n')
        (self.proc / 'loadavg').write_text('0.50 0.30 0.10 1/10 1\n')
        self.ct = self.proc / 'netfilter'
        self.ct.mkdir()
        (self.ct / 'nf_conntrack_count').write_text('20\n')
        (self.ct / 'nf_conntrack_max').write_text('100\n')
        self.sys = self.base / 'sys'
        self.thermal = self.sys / 'class/thermal/thermal_zone0'
        self.thermal.mkdir(parents=True)
        (self.thermal / 'temp').write_text('55000\n')
        self.block = self.sys / 'class/block'
        self.block.mkdir(parents=True)
        self.eth = self.sys / 'class/net/eth0'
        self.eth.mkdir(parents=True)
        (self.eth / 'device').mkdir()
        for name, value in {'type':'1','carrier':'1','speed':'1000','duplex':'full','mtu':'1500'}.items():
            (self.eth / name).write_text(value + '\n')
        bridge = self.sys / 'class/net/br-lan'
        bridge.mkdir()
        (bridge / 'type').write_text('1\n')
        (bridge / 'carrier').write_text('1\n')
        (bridge / 'phys_port_name').write_text('')
        wifi = self.sys / 'class/net/wlan0'
        wifi.mkdir()
        (wifi / 'device').mkdir()
        (wifi / 'wireless').mkdir()
        (wifi / 'type').write_text('1\n')
        (wifi / 'carrier').write_text('1\n')
        self.mounts.write_text('/dev/test /overlay ext4 rw 0 0\nnone /tmp tmpfs rw 0 0\n')
        self.script = self.base / 'scan'
        self.checks_file = self.base / 'checks'
        self.checks_file.write_text((LIB / 'nightfall-doctor-checks').read_text()
            .replace('/tmp/nightfall/hist.fine', str(self.base / 'hist.fine'))
            .replace('/usr/libexec/nightfall-history', str(self.base / 'no-history'))
            .replace('/etc/init.d/podkop', str(self.base / 'podkop')).replace('/etc/init.d/openvpn', str(self.base / 'openvpn'))
            .replace('/proc/mounts', str(self.mounts)).replace('/proc/meminfo', str(self.memory))
            .replace('/proc/stat', str(self.proc / 'stat')).replace('/proc/loadavg', str(self.proc / 'loadavg'))
            .replace('/proc/vmstat', str(self.proc / 'vmstat')).replace('/proc/sys/fs/file-nr', str(self.proc / 'file-nr'))
            .replace('/proc/net/snmp', str(self.proc / 'net/snmp')).replace('/proc/net/netstat', str(self.proc / 'net/netstat'))
            .replace('/proc/sys/net/ipv4/ip_forward', str(self.proc / 'ip_forward')).replace('/proc/sys/net/ipv6/conf/all/forwarding', str(self.proc / 'ipv6_forwarding'))
            .replace('/proc/pressure/', str(self.proc / 'pressure') + '/').replace('/proc/diskstats', str(self.proc / 'diskstats'))
            .replace('/proc/sys/kernel/random/entropy_avail', str(self.proc / 'entropy_avail'))
            .replace('/tmp/nightfall/dns-observer.map', str(self.base / 'observer.map'))
            .replace('/usr/libexec/nightfall-tg-store-lib', str(self.base / 'tg-store'))
            .replace('/etc/init.d/miniupnpd', str(self.base / 'miniupnpd')).replace('/etc/init.d/zapret', str(self.base / 'zapret'))
            .replace('/tmp/dhcp.leases', str(self.base / 'dhcp.leases'))
            .replace('/proc/net/udp', str(self.proc / 'net/udp'))
            .replace('/proc/net/tcp', str(self.proc / 'net/tcp'))
            .replace('/proc/uptime', str(self.proc / 'uptime')).replace('/proc/net/dev', str(self.proc / 'net/dev'))
            .replace('/proc/sys/net/netfilter', str(self.ct)).replace('/proc/sys/net/nf_conntrack_max', str(self.proc / 'nf_conntrack_max')).replace('/sys/class/', str(self.sys / 'class') + '/'))
        # Only test copies are rewritten; no production environment overrides.
        self.script.write_text((LIB / 'nightfall-doctor').read_text()
            .replace('PATH=/usr/sbin:/usr/bin:/sbin:/bin', 'PATH=' + str(self.bin))
            .replace('/usr/libexec/nightfall-doctor-checks', str(self.checks_file)))
        self.stub('df', "printf 'Filesystem 1024-blocks Used Available Capacity Mounted on\\n/dev/test 10000 2000 8000 20%% /overlay\\n'")
        self.stub('ip', 'if [ "$1" = -4 ]; then echo "default via SECRET"; fi')
        self.stub('apk', 'exit 0')
        self.stub('ubus', 'case "$4:$5:$6" in network.interface.wan:status:) echo true ;; network.interface.lan:status:) echo false ;; service:list:*dnsmasq*) printf "true\\ntrue\\n" ;; service:list:*odhcpd*) echo false ;; service:list:*sysntpd*) echo true ;; network.wireless:status:) printf "true\\nfalse\\n" ;; *) exit 1 ;; esac')
        self.stub('jsonfilter', 'if [ "$2" = "@.l3_device" ]; then echo eth0; else while IFS= read -r state; do printf "%s\\n" "$state"; done; fi')
        self.stub('date', 'echo 1797500000')
        self.stub('nft', 'printf "table inet fw4\\ntable inet SECRET\\n"')
        self.stub('timeout', 'shift; exec "$@"')
        self.stub('ping', f'echo ping >> "{self.base}/calls"; echo SECRET; exit 0')
        self.stub('nslookup', f'echo dns >> "{self.base}/calls"; echo SECRET; exit 1')

    def stub(self, name, body):
        path = self.bin / name
        path.write_text('#!/bin/sh\n' + body + '\n')
        path.chmod(0o755)

    def scan(self, *args):
        p = subprocess.run([self.busybox, 'ash', str(self.script), *args], capture_output=True, text=True, timeout=5, check=True)
        self.assertNotIn('SECRET', p.stdout)
        result = json.loads(p.stdout)
        self.assertEqual(result['schema'], 1)
        self.assertEqual(result['version'], '0.3.0')
        self.assertEqual(len(result['checks']), 100)
        checks = {c['id']: c for c in result['checks']}
        self.assertEqual(len(checks), 100)
        return result, checks

    def test_local(self):
        result, c = self.scan()
        self.assertFalse(result['active'])
        self.assertEqual(c['storage']['value'], 8000)
        self.assertEqual(c['storage']['status'], 'ok')
        self.assertEqual(c['memory']['status'], 'ok')
        self.assertEqual(c['route4']['status'], 'ok')
        self.assertEqual(c['route6']['status'], 'unknown')
        self.assertEqual(c['packages']['code'], 'apk_present')
        self.assertEqual(c['dns']['status'], 'skipped')
        self.assertEqual(c['wan']['code'], 'interface_up')
        self.assertEqual(c['lan']['code'], 'interface_down')
        self.assertEqual(c['firewall']['code'], 'fw4_present')
        self.assertEqual(c['dnsmasq']['code'], 'service_running')
        self.assertEqual(c['odhcpd']['code'], 'service_stopped')
        self.assertEqual(c['wireless']['code'], 'wireless_mixed')
        self.assertEqual(c['load']['value'], 25)
        self.assertEqual(c['temperature']['value'], 55000)
        self.assertEqual(c['conntrack']['value'], 2000)
        self.assertEqual(c['tmp']['value'], 8000)
        self.assertEqual(c['overlay_mode']['code'], 'overlay_rw')
        self.assertEqual(c['overlay_backing']['status'], 'unknown')
        self.assertEqual(c['usb']['code'], 'usb_none')
        self.assertFalse((self.base / 'calls').exists())

    def test_v030(self):
        (self.proc / 'pressure').mkdir()
        for kind in ('cpu','memory','io'):
            (self.proc / 'pressure' / kind).write_text('some avg10=1.25 avg60=0.00 avg300=0.00 total=42\n')
        (self.proc / 'entropy_avail').write_text('256\n')
        (self.proc / 'diskstats').write_text('8 0 SECRET 10 0 0 0 20 0 0 0 2 0 0\n')
        (self.base / 'observer.map').write_text('192.0.2.1|SECRET|1797600000|192.0.2.2|SECRET\n')
        (self.base / 'tg-store').touch()
        self.stub('uci', 'printf "%s\\n" "firewall.@zone[0]=zone" "firewall.@zone[0].name=wan" "firewall.@zone[0].input=ACCEPT" "firewall.@redirect[0]=redirect"')
        self.stub('dmesg', 'printf "%s\\n" "Out of memory: Killed process SECRET" "NETDEV WATCHDOG: SECRET"')
        self.stub('wg', 'case "$*" in "show interfaces") echo wg0;; "show all latest-handshakes") printf "wg0 SECRET 1797499990\\nwg0 SECRET 0\\n";; *) exit 1;; esac')
        _, c = self.scan()
        expected = {"cpu_pressure":125,"memory_pressure":125,"io_pressure":125,"entropy":256,"block_entries":1,"block_reads":10,"block_writes":20,"block_inflight":2,"wan_accept":1,"firewall_redirects":1,"wg_peers":2,"wg_recent":1,"oom_log":1,"network_log":1,"observer_entries":1,"telegram_component":1}
        for name, value in expected.items():
            self.assertEqual(c[name]['value'], value, name)
        self.assertEqual(c['wan_accept']['status'],'warning')
        self.assertEqual(c['oom_log']['status'],'warning')
        self.assertFalse((self.base / 'calls').exists())
        (self.proc / 'pressure/cpu').write_text('some avg10=101.00\n')
        (self.proc / 'diskstats').write_text('SECRET\n')
        _, c = self.scan()
        self.assertEqual(c['cpu_pressure']['status'],'unknown')
        self.assertEqual(c['block_reads']['status'],'unknown')

    def test_priority_network(self):
        for name, rows in {
            'udp': [('0035','07'),('0043','07'),('0035','01')],
            'udp6': [('0223','07'),('0035','07')],
            'tcp': [('0035','0A'),('0035','01'),('0016','0A'),('0050','0A'),('01BB','0A')], 'tcp6': []
        }.items():
            (self.proc / 'net' / name).write_text('sl local_address rem_address st\n' + ''.join(
                f'{i}: 00000000:{port} 00000000:0000 {state}\n' for i,(port,state) in enumerate(rows)))
        (self.base / 'dhcp.leases').write_text('1797600000 aa:bb:cc:dd:ee:ff 192.0.2.1 SECRET *\n1797400000 aa:bb:cc:dd:ee:ee 192.0.2.2 SECRET *\n0 aa:bb:cc:dd:ee:aa 192.0.2.3 SECRET *\n')
        self.stub('jsonfilter', 'case "$2" in "@.l3_device") echo eth0;; "@[*].disabled") printf "false\\ntrue\\n";; "@[*].pending") printf "false\\nfalse\\n";; *) while IFS= read -r state; do printf "%s\\n" "$state"; done;; esac')
        self.stub('iw', 'case "$*" in dev) printf "phy#0\\n Interface wlan0\\n  type AP\\n  channel 1 (2412 MHz), width: 20 MHz\\n Interface wlan1\\n  type managed\\n  channel 36 (5180 MHz), width: 80 MHz\\n";; "dev wlan0 station dump") printf "Station aa:bb:cc:dd:ee:ff (on wlan0)\\n signal: -80 dBm\\n tx retries: 17\\nStation aa:bb:cc:dd:ee:ee (on wlan0)\\n signal: -55 dBm\\n tx retries: 3\\n";; *) exit 1;; esac')
        self.stub('ip', 'case "$*" in "-4 route show table main") printf "default via SECRET\\n192.0.2.0/24 dev eth0\\n";; "-6 route show table main") echo "fe80::/64 dev eth0";; "-4 rule show"|"-6 rule show") printf "0: from all lookup local\\n32766: from all lookup main\\n";; "-4 neigh show") echo "192.0.2.2 dev eth0 FAILED";; "-6 neigh show") echo "fe80::1 dev eth0 INCOMPLETE";; "-4 addr show dev eth0 scope global") echo " inet 192.0.2.1/24 scope global eth0";; "-6 addr show dev eth0 scope global") :;; "-4 route show default") echo "default via SECRET";; *) :;; esac')
        result, c = self.scan()
        expected = {"wifi_disabled":1,"wifi_pending":0,"wifi_ap":1,"wifi_sta":1,"wifi_channels":2,"wifi_clients":2,"wifi_width":80,"dns_udp":2,"dns_tcp":1,"dhcp4_socket":1,"dhcp6_socket":1,"dhcp_leases":2,"dhcp_expired":1,"routes4":2,"routes6":1,"rules4":2,"rules6":2,"neighbors_unresolved":2,"wan_addresses4":1,"wan_addresses6":0}
        for name, value in expected.items():
            self.assertEqual(c[name]['value'], value, name)
        self.assertEqual(c['wan_addresses6']['status'], 'unknown')
        self.assertEqual(c['neighbors_unresolved']['details'], {'failed4':1,'incomplete4':0,'failed6':0,'incomplete6':1})
        self.assertEqual(c['wifi_weak']['value'],1)
        self.assertEqual(c['wifi_weak']['status'],'warning')
        self.assertEqual(c['wifi_retries']['value'],20)
        for name in ('ssh_port','http_port','https_port'):
            self.assertEqual(c[name]['value'],1,name)
        self.assertNotIn('192.0.2.', json.dumps(result))
        self.assertNotIn('aa:bb:', json.dumps(result))
        self.assertNotIn('wlan0', json.dumps(result))
        self.assertFalse((self.base / 'calls').exists())
        self.stub('iw', 'exit 1')
        (self.proc / 'net/udp6').unlink()
        (self.base / 'dhcp.leases').write_text('SECRET\n')
        _, c = self.scan()
        for name in ('wifi_ap','wifi_clients','wifi_weak','wifi_retries','dns_udp','dhcp6_socket','dhcp_leases','dhcp_expired'):
            self.assertEqual(c[name]['status'], 'unknown', name)
        self.assertEqual(c['dhcp4_socket']['value'],1)

    def test_extra_aggregates(self):
        _, c = self.scan()
        for name, value in {"tasks":10,"blocked_tasks":1,"oom":2,"dirty_memory":2048,"file_handles":7000,"tcp_established":4,"tcp_retransmits":30,"tcp_listen_drops":3,"forward4":1,"forward6":0}.items():
            self.assertEqual(c[name]['value'], value, name)
        self.assertEqual(c['forward6']['status'], 'unknown')
        self.assertFalse((self.base / 'calls').exists())
        (self.proc / 'file-nr').write_text('96 0 100\n')
        (self.proc / 'net/snmp').write_text('Tcp: RetransSegs CurrEstab\nTcp: SECRET\n')
        (self.proc / 'vmstat').unlink()
        _, c = self.scan()
        self.assertEqual(c['file_handles']['status'], 'critical')
        self.assertEqual(c['tcp_established']['status'], 'unknown')
        self.assertEqual(c['oom']['status'], 'unknown')
        (self.proc / 'file-nr').write_text('100 0 9223372036854775807\n')
        _, c = self.scan()
        self.assertEqual(c['file_handles']['value'], 0)

    def test_v020_local_details(self):
        _, c = self.scan()
        self.assertEqual(c['memory']['details'], {'total_kib':262144,'used_kib':196608})
        self.assertEqual(c['storage']['details'], {'total_kib':10000,'used_kib':2000})
        self.assertEqual(c['load']['details'], {'cpus':2})
        self.assertEqual(c['temperature']['details'], {'sensors':1})
        self.assertEqual(c['conntrack']['details'], {'entries':20,'limit':100})
        self.assertEqual(c['dnsmasq']['details'], {'running':2,'instances':2})
        self.assertEqual(c['wireless']['details'], {'radios_up':1,'radios_total':2})
        self.assertEqual(c['clock']['code'], 'clock_plausible')
        self.assertEqual(c['clock']['details'], {'ntp_running':1,'ntp_instances':1})
        self.assertEqual(c['uptime']['value'], 12345)
        self.assertEqual(c['mtu']['value'], 1500)
        self.assertEqual(c['interface_errors']['value'], 14)
        self.assertEqual(c['interface_errors']['details'], {'rx_errors':2,'tx_errors':4,'rx_dropped':3,'tx_dropped':5,'interfaces':1})
        self.assertEqual(c['ethernet']['details'], {'ports_total':1,'ports_up':1,'speed_min_mbps':1000,'half_duplex':0})
        for name in ('gateway','jitter','dns_latency'):
            self.assertEqual(c[name]['status'],'skipped')
        self.assertFalse((self.base / 'calls').exists())

    def test_v020_gateway_variation_and_dns(self):
        self.stub('ip', 'if [ "$1" = -4 ]; then echo "default via 192.0.2.1 dev eth0"; fi')
        self.stub('ping', 'printf "64 bytes from SECRET: seq=0 ttl=64 time=10.000 ms\\n64 bytes from SECRET: seq=1 ttl=64 time=12.000 ms\\n64 bytes from SECRET: seq=2 ttl=64 time=15.000 ms\\n3 packets transmitted, 3 packets received, 0%% packet loss\\nround-trip min/avg/max = 10.000/12.333/15.000 ms\\n"')
        self.stub('nslookup', f'echo "12345.62 100.00" > "{self.proc / "uptime"}"; exit 0')
        result, c = self.scan('--network')
        self.assertNotIn('192.0.2.1',json.dumps(result))
        self.assertNotIn('eth0',json.dumps(result))
        self.assertEqual(c['gateway']['value'],12333)
        self.assertEqual(c['gateway']['details'],{'sent':3,'received':3,'loss_bp':0,'min_us':10000,'max_us':15000})
        self.assertEqual(c['jitter']['value'],2500)
        self.assertEqual(c['jitter']['details'],{'pairs':2})
        self.assertEqual(c['dns_latency']['value'],120)
        self.assertEqual(c['latency']['details'],{'min_us':10000,'max_us':15000})
        self.assertEqual(c['loss']['details'],{'sent':3,'received':3})

    def test_v020_unavailable_and_ambiguous_evidence(self):
        self.stub('ip','if [ "$1" = -4 ]; then printf "default via 192.0.2.1 dev eth0\\ndefault via 192.0.2.2 dev eth0 metric 20\\n"; fi')
        _, c = self.scan('--network')
        self.assertEqual(c['gateway']['code'],'gateway_unavailable')
        self.assertEqual((self.base / 'calls').read_text(),'ping\ndns\n')
        self.stub('ip','if [ "$1" = -4 ]; then echo "default via 192.0.2.1 dev eth0"; fi')
        self.stub('ping','printf "3 packets transmitted, 0 packets received, 100%% packet loss\\n"; exit 1')
        _, c = self.scan('--network')
        self.assertEqual(c['gateway']['code'],'gateway_no_reply')
        self.assertEqual(c['gateway']['status'],'unknown')
        self.assertEqual(c['gateway']['details']['loss_bp'],10000)
        self.assertEqual(c['jitter']['code'],'variation_unavailable')
        self.stub('date','echo 1000')
        (self.eth / 'carrier').write_text('0\n')
        (self.eth / 'mtu').write_text('SECRET\n')
        (self.proc / 'net/dev').write_text('eth0: SECRET\n')
        _, c = self.scan()
        self.assertEqual(c['clock']['status'],'warning')
        self.assertEqual(c['ethernet']['code'],'ethernet_no_link')
        self.assertEqual(c['mtu']['status'],'unknown')
        self.assertEqual(c['interface_errors']['status'],'unknown')

    def test_active(self):
        result, c = self.scan('--network')
        self.assertTrue(result['active'])
        self.assertEqual(c['ping']['code'], 'ping_reply')
        self.assertEqual(c['dns']['code'], 'dns_no_reply')
        self.assertEqual((self.base / 'calls').read_text(), 'ping\ndns\n')

    def test_missing(self):
        self.mounts.write_text('')
        self.memory.write_text('MemFree: 64 kB\n')
        for name in ('ip', 'apk', 'ubus', 'timeout'):
            (self.bin / name).unlink()
        _, c = self.scan('--network')
        for name in ('storage', 'memory', 'route4', 'route6', 'packages', 'ubus', 'ping', 'dns', 'wan', 'lan', 'firewall', 'dnsmasq', 'odhcpd', 'wireless'):
            self.assertEqual(c[name]['status'], 'unknown', name)

    def test_opkg_and_thresholds(self):
        (self.bin / 'apk').unlink()
        self.stub('opkg', 'exit 0')
        self.memory.write_text('MemAvailable: 8191 kB\n')
        for free, status in ((0, 'critical'), (2047, 'critical'), (2048, 'warning'), (5119, 'warning'), (5120, 'ok')):
            self.stub('df', f"printf 'header\\n/dev/test 10000 2000 {free} 20%% /overlay\\n'")
            _, c = self.scan()
            self.assertEqual(c['storage']['status'], status)
            self.assertEqual(c['memory']['status'], 'critical')
            self.assertEqual(c['packages']['code'], 'opkg_present')
        for free, status in ((8192, 'warning'), (16383, 'warning'), (16384, 'ok')):
            self.memory.write_text(f'MemAvailable: {free} kB\n')
            _, c = self.scan()
            self.assertEqual(c['memory']['status'], status)

    def test_df_failure_with_partial_output(self):
        self.stub('df', "printf 'header\\n/dev/test 10000 2000 8000 20%% /overlay\\n'; exit 1")
        _, c = self.scan()
        self.assertEqual(c['storage']['status'], 'unknown')
        self.assertIsNone(c['storage']['value'])

    def test_non_forwarding_default_routes(self):
        self.stub('ip', 'printf "blackhole default\\nunreachable default\\nprohibit default\\nthrow default\\n"')
        _, c = self.scan()
        self.assertEqual(c['route4']['status'], 'warning')
        self.assertEqual(c['route6']['status'], 'unknown')
        self.stub('ip', 'echo "unicast default dev SECRET"')
        _, c = self.scan()
        self.assertEqual(c['route4']['status'], 'ok')
        self.assertEqual(c['route6']['status'], 'ok')

    def test_interface_missing_and_firewall_missing(self):
        self.stub('ubus', 'exit 4')
        self.stub('nft', 'printf "table inet fw4-other\\ntable ip fw4\\n"')
        _, c = self.scan()
        self.assertEqual(c['wan']['code'], 'interface_unavailable')
        self.assertEqual(c['lan']['status'], 'unknown')
        self.assertEqual(c['firewall']['code'], 'fw4_absent')

    def test_interface_invalid_and_firewall_failure(self):
        self.stub('jsonfilter', 'echo SECRET')
        self.stub('nft', 'echo "table inet fw4"; exit 1')
        _, c = self.scan()
        self.assertEqual(c['wan']['status'], 'unknown')
        self.assertEqual(c['firewall']['code'], 'firewall_unavailable')
        (self.bin / 'jsonfilter').unlink()
        (self.bin / 'nft').unlink()
        _, c = self.scan()
        self.assertEqual(c['lan']['code'], 'interface_tools_unavailable')
        self.assertEqual(c['firewall']['code'], 'firewall_tools_unavailable')

    def test_service_mixed_and_radios_up(self):
        self.stub('ubus', 'case "$4:$6" in service:*dnsmasq*) printf "true\\nfalse\\n" ;; service:*odhcpd*) exit 0 ;; network.wireless:) printf "true\\ntrue\\n" ;; *) exit 1 ;; esac')
        _, c = self.scan()
        self.assertEqual(c['dnsmasq']['code'], 'service_partial')
        self.assertEqual(c['odhcpd']['code'], 'service_unavailable')
        self.assertEqual(c['wireless']['code'], 'wireless_all_up')

    def test_service_and_radio_unknown(self):
        self.stub('ubus', 'case "$4" in service) printf "true\\nSECRET\\n" ;; network.wireless) printf "false\\nfalse\\n" ;; *) exit 1 ;; esac')
        _, c = self.scan()
        self.assertEqual(c['dnsmasq']['status'], 'unknown')
        self.assertEqual(c['odhcpd']['status'], 'unknown')
        self.assertEqual(c['wireless']['code'], 'wireless_all_down')
        self.assertEqual(c['wireless']['status'], 'unknown')
        (self.bin / 'jsonfilter').unlink()
        _, c = self.scan()
        self.assertEqual(c['dnsmasq']['code'], 'service_tools_unavailable')
        self.assertEqual(c['wireless']['code'], 'wireless_tools_unavailable')

    def test_system_storage_thresholds_and_usb(self):
        (self.proc / 'loadavg').write_text('2.50 0.30 0.10 1/10 1\n')
        (self.ct / 'nf_conntrack_count').write_text('96\n')
        self.mounts.write_text('/dev/sda1 /overlay ext4 ro 0 0\n/dev/sda1 /mnt/SECRET ext4 rw 0 0\nnone /tmp tmpfs rw 0 0\n')
        target = self.sys / 'devices/usb1/1-1/block/sda/sda1'
        target.mkdir(parents=True)
        (self.block / 'sda1').symlink_to(target)
        _, c = self.scan()
        self.assertEqual(c['load']['status'], 'warning')
        self.assertEqual(c['load']['value'], 125)
        self.assertEqual(c['conntrack']['status'], 'critical')
        self.assertEqual(c['overlay_mode']['status'], 'critical')
        self.assertEqual(c['overlay_backing']['code'], 'overlay_block')
        self.assertEqual(c['usb']['value'], 2)
        (self.ct / 'nf_conntrack_count').write_text('80\n')
        _, c = self.scan()
        self.assertEqual(c['conntrack']['status'], 'warning')

    def test_system_missing_and_invalid_values(self):
        (self.proc / 'loadavg').write_text('SECRET\n')
        (self.ct / 'nf_conntrack_max').write_text('0\n')
        (self.thermal / 'temp').write_text('99999999\n')
        self.mounts.write_text('/dev/sda1 /mnt/SECRET ext4 rw 0 0\n')
        _, c = self.scan()
        for key in ('load', 'temperature', 'conntrack', 'tmp', 'overlay_mode', 'overlay_backing', 'usb'):
            self.assertEqual(c[key]['status'], 'unknown', key)
            self.assertIsNone(c[key]['value'])

    def test_conntrack_procfs_read_and_precision(self):
        # A final line without a newline must not be rejected by shell read.
        (self.ct / 'nf_conntrack_count').write_text('261')
        (self.ct / 'nf_conntrack_max').write_text('31232')
        _, c = self.scan()
        self.assertEqual(c['conntrack']['code'], 'conntrack_basis_points')
        self.assertEqual(c['conntrack']['value'], 83)
        self.assertEqual(c['conntrack']['status'], 'ok')
        (self.ct / 'nf_conntrack_max').unlink()
        (self.proc / 'nf_conntrack_max').write_text('31232\n')
        _, c = self.scan()
        self.assertEqual(c['conntrack']['value'], 83)
        (self.ct / 'nf_conntrack_count').write_text('0\n')
        _, c = self.scan()
        self.assertEqual(c['conntrack']['value'], 0)
        (self.ct / 'nf_conntrack_count').write_text('1\n2\n')
        _, c = self.scan()
        self.assertEqual(c['conntrack']['status'], 'unknown')
        (self.ct / 'nf_conntrack_count').unlink()
        _, c = self.scan()
        self.assertEqual(c['conntrack']['status'], 'unknown')

    def test_conntrack_exact_thresholds(self):
        (self.ct / 'nf_conntrack_max').write_text('10000\n')
        for n, status in ((7999, 'ok'), (8000, 'warning'), (9499, 'warning'), (9500, 'critical'), (11000, 'critical')):
            (self.ct / 'nf_conntrack_count').write_text(str(n))
            _, c = self.scan()
            self.assertEqual(c['conntrack']['status'], status)
            self.assertEqual(c['conntrack']['value'], min(n, 10000))

    def test_expanded_network(self):
        self.stub('ping', 'printf "3 packets transmitted, 2 packets received, 33%% packet loss\\nround-trip min/avg/max = 12.100/30.500/49.000 ms\\n"; exit 0')
        _, c = self.scan('--network')
        self.assertEqual(c['latency']['value'], 30500)
        self.assertEqual(c['loss']['value'], 3300)
        self.assertEqual(c['loss']['status'], 'warning')
        _, c = self.scan()
        self.assertEqual(c['latency']['status'], 'skipped')
        self.assertEqual(c['loss']['status'], 'skipped')

    def test_expanded_storage_and_adapters(self):
        self.mounts.write_text('/dev/sda1 /overlay exfat rw 0 0\nnone /tmp tmpfs rw 0 0\n')
        target = self.sys / 'devices/usb1/1-1/block/sda/sda1'
        target.mkdir(parents=True)
        (self.block / 'sda1').symlink_to(target)
        self.stub('wg', 'echo SECRET')
        self.stub('steer', 'printf "true\\nfalse\\n"')
        self.stub('dmesg', 'printf "EXT4-fs error SECRET\\nordinary\\n"')
        self.stub('logread', 'printf "Thu Dec 17 14:08:13 2026 daemon.err SECRET\\nordinary\\n"')
        self.memory.write_text('MemAvailable: 65536 kB\nSwapTotal: 1000 kB\nSwapFree: 750 kB\n')
        _, c = self.scan()
        self.assertEqual(c['extroot']['code'], 'extroot_usb')
        self.assertEqual(c['usb_fs']['code'], 'usb_fs_exfat')
        self.assertEqual(c['usb_free']['value'], 8000)
        self.assertEqual(c['usb_usage']['value'], 20)
        self.assertEqual(c['usb_access']['code'], 'usb_read_write')
        self.assertEqual(c['inode']['value'], 20)
        self.assertEqual(c['swap']['value'], 25)
        self.assertEqual(c['wireguard']['value'], 1)
        self.assertEqual(c['steer']['value'], 1)
        self.assertEqual(c['kernel_log']['value'], 1)
        self.assertEqual(c['system_log']['value'], 1)
        self.assertEqual(c['podkop']['status'], 'skipped')
        self.mounts.write_text('/dev/sda1 /overlay exfat ro 0 0\n')
        _, c = self.scan()
        self.assertEqual(c['usb_access']['code'], 'usb_read_only')

    def test_collector_history_is_bounded_and_redacted(self):
        self.stub('date', 'echo 1797500000')
        data = self.base / 'hist.fine'
        data.write_text('1797495000 1 2 3 4 5 6 7 0 9\n1797499998 1 2 3 4 5 6 30.5 0 9\n1797499999 1 2 3 4 5 6 -1 0 9\n1797500000 1 2 3 4 5 6 SECRET 0 9\n')
        raw = subprocess.check_output([self.busybox, 'ash', str(self.script), '--collector-history'], text=True, timeout=5)
        self.assertEqual(json.loads(raw), {'schema': 1, 'points': [[1797499998, 30500]]})
        _, c = self.scan()
        self.assertEqual(c['collector']['value'], 0)
        data.unlink()
        self.assertEqual(json.loads(subprocess.check_output([self.busybox, 'ash', str(self.script), '--collector-history'], text=True)), {'schema': 1, 'points': []})

    def test_inode_busybox_without_option(self):
        self.mounts.write_text('/dev/ubi0_2 /overlay ubifs rw 0 0\n')
        self.stub('df', 'case "$1" in -Pi) exit 1 ;; *) printf "Filesystem 1024-blocks Used Available Capacity Mounted on\\n/dev/test 10000 2000 8000 20%% /overlay\\n" ;; esac')
        _, c = self.scan()
        self.assertEqual(c['inode']['code'], 'inode_not_applicable')
        self.assertEqual(c['inode']['status'], 'skipped')
        self.stub('stat', 'echo "100 5"')
        _, c = self.scan()
        self.assertEqual(c['inode']['value'], 95)
        self.assertEqual(c['inode']['status'], 'warning')

    def test_log_summary_redacted(self):
        self.stub('logread', 'printf "Thu Dec 17 14:06:00 2026 cron.err crond[123]: SECRET\\nThu Dec 17 14:08:13 2026 daemon.err steerd[456]: SECRET\\nThu Dec 17 14:08:43 2026 daemon.crit other: SECRET\\n"')
        raw = subprocess.check_output([self.busybox,'ash',str(self.script),'--log-summary'],text=True)
        self.assertEqual(json.loads(raw), {'schema':1,'available':True,'cron':1,'steer':1,'other':1,'cron_routine':0})
        self.assertNotIn('SECRET',raw)

    def test_cron_launch_is_not_an_error(self):
        self.stub('logread', 'printf "Thu Dec 17 14:06:00 2026 cron.err crond[2175]: USER root pid 13021 cmd SECRET\\nThu Dec 17 14:08:13 2026 daemon.err steerd[16474]: steer[warn] SECRET\\nThu Dec 17 14:10:00 2026 cron.err crond[2175]: failed to fork\\nThu Dec 17 14:11:00 2026 daemon.info other: payload daemon.err SECRET\\n"')
        _, c = self.scan()
        self.assertEqual(c['system_log']['value'], 2)
        raw = subprocess.check_output([self.busybox,'ash',str(self.script),'--log-summary'],text=True)
        self.assertEqual(json.loads(raw), {'schema':1,'available':True,'cron':1,'steer':1,'other':0,'cron_routine':1})
        self.assertNotIn('SECRET',raw)
        self.stub('logread', 'printf "Thu Dec 17 14:06:00 2026 cron.err crond[2175]: USER root pid 13021 cmd SECRET\\n"')
        _, c = self.scan()
        self.assertEqual(c['system_log']['status'], 'ok')
        self.assertEqual(c['system_log']['value'], 0)
        self.stub('logread', 'echo "unsupported log format"')
        _, c = self.scan()
        self.assertEqual(c['system_log']['status'], 'unknown')

    def test_storage_and_routes_require_bounded_commands(self):
        (self.bin / 'timeout').unlink()
        _, c = self.scan()
        for key in ('storage', 'tmp', 'route4', 'route6'):
            self.assertEqual(c[key]['status'], 'unknown', key)
        self.stub('timeout', 'case "$2" in df|ip) exit 124 ;; *) shift; exec "$@" ;; esac')
        _, c = self.scan()
        for key in ('storage', 'tmp', 'route4', 'route6'):
            self.assertEqual(c[key]['status'], 'unknown', key)

    def test_bad_values(self):
        self.memory.write_text('MemAvailable: 0001 kB\n')
        self.stub('df', "printf 'header\\n/dev/test 10000 2000 invalid 20%% /overlay\\n'")
        _, c = self.scan()
        self.assertEqual(c['memory']['status'], 'unknown')
        self.assertIsNone(c['storage']['value'])

    def test_reject_arguments(self):
        for args in (['--help'], ['--network', 'evil'], [';touch /tmp/evil']):
            p = subprocess.run([self.busybox, 'ash', str(self.script), *args], capture_output=True, timeout=5)
            self.assertEqual(p.returncode, 2)
            self.assertEqual(p.stdout, b'')

    def test_rpc_contract(self):
        plugin = LIB / 'rpcd/luci.nightfall-doctor'
        r = subprocess.check_output([self.busybox, 'ash', str(plugin), 'list'], text=True)
        self.assertEqual(json.loads(r), {'scan': {}, 'scan_network': {}, 'collector_history': {}, 'log_summary': {}})
        for args in (['call', 'evil'], ['call', 'scan', 'evil'], ['list', 'evil']):
            p = subprocess.run([self.busybox, 'ash', str(plugin), *args], capture_output=True)
            self.assertEqual(p.returncode, 1)
        acl = json.loads((ROOT / 'root/usr/share/rpcd/acl.d/luci-app-nightfall-doctor.json').read_text())
        self.assertEqual(acl, {'luci-app-nightfall-doctor': {'description': 'Read-only Nightfall Doctor checks', 'read': {'ubus': {'luci.nightfall-doctor': ['scan', 'scan_network', 'collector_history', 'log_summary']}}}})

if __name__ == '__main__':
    unittest.main(verbosity=2)
