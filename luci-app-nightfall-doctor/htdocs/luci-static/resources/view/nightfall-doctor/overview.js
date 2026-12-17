'use strict';
'require view';
'require rpc';

// SPDX-License-Identifier: Apache-2.0
var localScan = rpc.declare({ object: 'luci.nightfall-doctor', method: 'scan' });
var networkScan = rpc.declare({ object: 'luci.nightfall-doctor', method: 'scan_network' });

var labels = {
    dnsmasq: _('dnsmasq service (DNS/DHCP)'), odhcpd: _('odhcpd service (DHCPv6/RA)'), wireless: _('Wi-Fi radio state'),
    storage: _('Writable flash'), memory: _('Available memory'),
    route4: _('IPv4 default route'), route6: _('IPv6 default route'),
    packages: _('Package manager'), ubus: _('ubus utility'),
    ping: _('Public IPv4 ping'), dns: _('DNS lookup'),
    wan: _('WAN interface'), lan: _('LAN interface'), firewall: _('Firewall4 table')
};
var statuses = {
    ok: _('OK'), warning: _('Warning'), critical: _('Critical'),
    unknown: _('Unknown'), skipped: _('Not checked')
};
var messages = {
    service_tools_unavailable: _('ubus or jsonfilter is unavailable; service state was not checked.'),
    service_unavailable: _('No readable registered service instances. This service may be absent, disabled or replaced by another implementation.'),
    service_running: _('All reported service instances are running according to procd. DNS and DHCP functionality is not established by this check.'),
    service_stopped: _('All reported service instances are stopped. Inspect the service and logs if it is expected to run.'),
    service_partial: _('Some reported service instances are stopped. Check whether this is intentional.'),
    wireless_tools_unavailable: _('ubus or jsonfilter is unavailable; radio state was not checked.'),
    wireless_unavailable: _('No readable radio states. The device may have no Wi-Fi or use another implementation.'),
    wireless_all_up: _('All reported radios are up according to netifd. Access point and client connectivity are not tested.'),
    wireless_all_down: _('All reported radios are down. Wi-Fi may be intentionally disabled; inspect wireless settings if needed.'),
    wireless_mixed: _('Some reported radios are up and others are down. Check whether this matches your configuration.'),
    interface_tools_unavailable: _('ubus or jsonfilter is unavailable; interface state was not checked.'),
    interface_unavailable: _('The standard logical interface is missing or its state cannot be read. Check the interface name in Network → Interfaces.'),
    interface_up: _('The logical interface is up according to netifd. This does not prove connectivity.'),
    interface_down: _('The logical interface is down. Check its configuration and physical link if this interface is expected to be active.'),
    firewall_tools_unavailable: _('nft or timeout is unavailable; firewall table was not checked.'),
    firewall_unavailable: _('The nftables table list could not be read. Inspect firewall service and permissions.'),
    fw4_present: _('The standard inet fw4 table exists. Rules and security policy have not been audited.'),
    fw4_absent: _('The standard inet fw4 table is absent. Check whether Firewall4 or a custom firewall is intended.'),
    overlay_kib: _('Free space on /overlay. Below 5 MiB: warning; below 2 MiB: critical.'),
    overlay_unavailable: _('Separate /overlay mount not detected or unreadable; inspect the writable filesystem manually.'),
    memory_kib: _('MemAvailable. Below 16 MiB: warning; below 8 MiB: critical. Thresholds are indicative.'),
    memory_unavailable: _('MemAvailable is not readable.'),
    default_present: _('A default route exists in the main routing table. This does not prove connectivity.'),
    default_absent: _('No default route in the main table. This can be intentional with IPv6 disabled or policy routing.'),
    route_unavailable: _('Routing table could not be read.'),
    apk_present: _('apk executable detected; package database not checked.'),
    opkg_present: _('opkg executable detected; package database not checked.'),
    package_manager_unknown: _('Neither apk nor opkg was detected.'),
    ubus_present: _('ubus executable detected; daemon health not checked.'),
    ubus_unavailable: _('ubus executable not detected.'),
    active_disabled: _('Run network checks to test this item.'),
    ping_reply: _('ICMP reply received by the router from 1.1.1.1.'),
    ping_no_reply: _('No successful ICMP reply. ICMP may be blocked; this alone does not establish an outage.'),
    dns_reply: _('The default resolver returned a successful lookup for example.com.'),
    dns_no_reply: _('Lookup failed or timed out; inspect DNS configuration.'),
    probe_unavailable: _('Required probe tools or timeout utility not detected.')
};
var own = function(o, k) { return Object.prototype.hasOwnProperty.call(o, k); };

// Each check accepts only its own known codes and matching status/value shape.
// Numeric measurements are bounded by the shell scanner's decimal contract.
var interfaceRules = { interface_up: ['ok'], interface_down: ['warning'], interface_unavailable: ['unknown'], interface_tools_unavailable: ['unknown'] };
var serviceRules = { service_running: ['ok'], service_stopped: ['warning'], service_partial: ['warning'], service_unavailable: ['unknown'], service_tools_unavailable: ['unknown'] };
var rules = {
    dnsmasq: serviceRules, odhcpd: serviceRules,
    wireless: { wireless_all_up: ['ok'], wireless_all_down: ['unknown'], wireless_mixed: ['unknown'], wireless_unavailable: ['unknown'], wireless_tools_unavailable: ['unknown'] },
    wan: interfaceRules, lan: interfaceRules,
    firewall: { fw4_present: ['ok'], fw4_absent: ['warning'], firewall_unavailable: ['unknown'], firewall_tools_unavailable: ['unknown'] },
    storage: { overlay_kib: ['ok', 'warning', 'critical'], overlay_unavailable: ['unknown'] },
    memory: { memory_kib: ['ok', 'warning', 'critical'], memory_unavailable: ['unknown'] },
    route4: { default_present: ['ok'], default_absent: ['warning'], route_unavailable: ['unknown'] },
    route6: { default_present: ['ok'], default_absent: ['warning'], route_unavailable: ['unknown'] },
    packages: { apk_present: ['ok'], opkg_present: ['ok'], package_manager_unknown: ['unknown'] },
    ubus: { ubus_present: ['ok'], ubus_unavailable: ['unknown'] },
    ping: { ping_reply: ['ok'], ping_no_reply: ['warning'], probe_unavailable: ['unknown'], active_disabled: ['skipped'] },
    dns: { dns_reply: ['ok'], dns_no_reply: ['warning'], probe_unavailable: ['unknown'], active_disabled: ['skipped'] }
};
function validateReport(data) {
    if (!data || data.schema !== 1 || data.version !== '0.1.0-dev' || typeof data.active !== 'boolean' ||
        !Array.isArray(data.checks) || data.checks.length !== Object.keys(rules).length)
        throw new Error('Invalid diagnostic response');
    var seen = new Set();
    var checks = data.checks.map(function(c) {
        if (!c || !own(rules, c.id) || seen.has(c.id) || !own(rules[c.id], c.code) ||
            rules[c.id][c.code].indexOf(c.status) < 0)
            throw new Error('Invalid diagnostic check');
        seen.add(c.id);
        var measured = c.code === 'overlay_kib' || c.code === 'memory_kib';
        // Some ubus JSON bridges omit unspecified fields; normalize only an absent
        // value of a non-measurement. Never pass arbitrary RPC fields to export.
        if (measured ? (!Number.isSafeInteger(c.value) || c.value < 0 || c.value > 9999999999) :
            (c.value != null))
            throw new Error('Invalid diagnostic measurement');
        if ((c.id === 'ping' || c.id === 'dns') && ((c.status === 'skipped') === data.active))
            throw new Error('Inconsistent diagnostic mode');
        return { id: c.id, status: c.status, code: c.code, value: measured ? c.value : null };
    });
    return { schema: 1, version: '0.1.0-dev', active: data.active, checks: checks };
}

return view.extend({
    handleSaveApply: null, handleSave: null, handleReset: null,
    render: function() {
        var result = E('div', { 'aria-live': 'polite' }, _('Select a diagnostic mode.'));
        var local = E('button', { 'class': 'btn cbi-button cbi-button-action', 'type': 'button' }, _('Local checks'));
        var network = E('button', { 'class': 'btn cbi-button', 'type': 'button' }, _('Network checks'));
        var download = E('button', { 'class': 'btn cbi-button', 'type': 'button', 'disabled': true }, _('Download JSON'));
        var report = null;
        function show(data) {
            var checked = validateReport(data);
            var counts = { ok: 0, warning: 0, critical: 0, unknown: 0, skipped: 0 };
            checked.checks.forEach(function(c) { counts[c.status]++; });
            var summary = E('div', { 'class': 'cbi-section', 'style': 'display:grid;grid-template-columns:repeat(auto-fit,minmax(8rem,1fr));gap:.75rem', 'aria-label': _('Diagnostic summary') },
                Object.keys(counts).map(function(status) {
                    return E('div', { 'class': 'cbi-section-node', 'style': 'padding:.75rem;min-width:0' }, [
                        E('strong', { 'style': 'font-size:1.5em;display:block' }, String(counts[status])),
                        E('span', {}, statuses[status])
                    ]);
                }));
            var table = E('table', { 'class': 'table' }, [E('tr', { 'class': 'tr table-titles' }, [
                E('th', { 'class': 'th' }, _('Check')), E('th', { 'class': 'th' }, _('Status')),
                E('th', { 'class': 'th' }, _('Details'))])]);
            checked.checks.forEach(function(c) {
                var icon = { ok: '✓', warning: '!', critical: '✕', unknown: '?', skipped: '–' }[c.status];
                var details = messages[c.code] + (c.value === null ? '' : ' — ' + (c.value / 1024).toFixed(1) + ' MiB');
                table.appendChild(E('tr', { 'class': 'tr' }, [E('td', { 'class': 'td' }, labels[c.id]),
                    E('td', { 'class': 'td' }, icon + ' ' + statuses[c.status]), E('td', { 'class': 'td' }, details)]));
            });
            result.replaceChildren(summary, E('div', { 'style': 'max-width:100%;overflow-x:auto' }, table));
            report = checked;
        }
        function run(scan) {
            local.disabled = network.disabled = download.disabled = true;
            result.setAttribute('aria-busy', 'true');
            report = null;
            result.textContent = _('Running diagnostics…');
            return Promise.resolve().then(scan).then(show).catch(function() {
                result.textContent = _('Diagnostics failed. Check rpcd and permissions.');
            }).finally(function() {
                result.setAttribute('aria-busy', 'false');
                local.disabled = network.disabled = false;
                download.disabled = !report;
            });
        }
        local.addEventListener('click', function() { run(localScan); });
        network.addEventListener('click', function() { run(networkScan); });
        download.addEventListener('click', function() {
            if (!report) return;
            var url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2) + '\n'], { type: 'application/json' }));
            var a = E('a', { href: url, download: 'nightfall-doctor.json' });
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
        });
        return E('div', {}, [E('h2', {}, 'Nightfall Doctor'),
            E('p', {}, _('Read-only diagnostics. Local checks do not contact external hosts. Network checks send a ping to 1.1.1.1 and resolve example.com from the router.')),
            E('div', { 'class': 'cbi-page-actions' }, [local, ' ', network, ' ', download]), result]);
    }
});
