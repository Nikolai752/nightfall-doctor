'use strict';
'require view';
'require rpc';

// SPDX-License-Identifier: Apache-2.0
var localScan = rpc.declare({ object: 'luci.nightfall-doctor', method: 'scan' });
var networkScan = rpc.declare({ object: 'luci.nightfall-doctor', method: 'scan_network' });

var labels = {
    storage: _('Writable flash'), memory: _('Available memory'),
    route4: _('IPv4 default route'), route6: _('IPv6 default route'),
    packages: _('Package manager'), ubus: _('ubus utility'),
    ping: _('Public IPv4 ping'), dns: _('DNS lookup')
};
var statuses = {
    ok: _('OK'), warning: _('Warning'), critical: _('Critical'),
    unknown: _('Unknown'), skipped: _('Not checked')
};
var messages = {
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

return view.extend({
    handleSaveApply: null, handleSave: null, handleReset: null,
    render: function() {
        var result = E('div', {}, _('Select a diagnostic mode.'));
        var local = E('button', { 'class': 'btn cbi-button cbi-button-action', 'type': 'button' }, _('Local checks'));
        var network = E('button', { 'class': 'btn cbi-button', 'type': 'button' }, _('Network checks'));
        var download = E('button', { 'class': 'btn cbi-button', 'type': 'button', 'disabled': true }, _('Download JSON'));
        var report = null;
        function show(data) {
            if (!data || data.schema !== 1 || !Array.isArray(data.checks) || data.checks.length !== 8 ||
                new Set(data.checks.map(function(c) { return c && c.id; })).size !== 8 ||
                data.checks.some(function(c) { return !c || !own(labels, c.id) || !own(statuses, c.status) || !own(messages, c.code) || (c.value !== null && !Number.isSafeInteger(c.value)); }))
                throw new Error('Invalid diagnostic response');
            // Export only the explicitly allowed fields, not arbitrary RPC data.
            report = { schema: 1, version: '0.1.0-dev', active: data.active === true,
                checks: data.checks.map(function(c) { return { id: c.id, status: c.status, code: c.code, value: c.value }; }) };
            var table = E('table', { 'class': 'table' }, [E('tr', { 'class': 'tr table-titles' }, [
                E('th', { 'class': 'th' }, _('Check')), E('th', { 'class': 'th' }, _('Status')),
                E('th', { 'class': 'th' }, _('Details'))])]);
            report.checks.forEach(function(c) {
                var icon = { ok: '✓', warning: '!', critical: '✕', unknown: '?', skipped: '–' }[c.status];
                var details = messages[c.code] + (c.value === null ? '' : ' — ' + (c.value / 1024).toFixed(1) + ' MiB');
                table.appendChild(E('tr', { 'class': 'tr' }, [E('td', { 'class': 'td' }, labels[c.id]),
                    E('td', { 'class': 'td' }, icon + ' ' + statuses[c.status]), E('td', { 'class': 'td' }, details)]));
            });
            result.replaceChildren(table);
        }
        function run(scan) {
            local.disabled = network.disabled = download.disabled = true;
            report = null;
            result.textContent = _('Running diagnostics…');
            return Promise.resolve().then(scan).then(show).catch(function() {
                result.textContent = _('Diagnostics failed. Check rpcd and permissions.');
            }).finally(function() {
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
