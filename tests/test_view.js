'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../luci-app-nightfall-doctor/htdocs/luci-static/resources/view/nightfall-doctor/overview.js'), 'utf8');
const validate = new Function('_', 'rpc', 'view',
    source.replace('return view.extend({', 'return validateReport;\n/* return view.extend({') + '\n*/'
)(x => x, { declare: () => () => {} }, {});
const report = {
    schema: 1, version: '0.3.0', active: false, extra: 'SECRET',
    checks: [
        { id: 'storage', status: 'ok', code: 'overlay_kib', value: 8192, secret: 'SECRET' },
        { id: 'memory', status: 'ok', code: 'memory_kib', value: 65536, details:{total_kib:262144,used_kib:196608,private:'SECRET'} },
        { id: 'route4', status: 'ok', code: 'default_present', value: null },
        { id: 'route6', status: 'warning', code: 'default_absent', value: null },
        { id: 'packages', status: 'ok', code: 'apk_present', value: null },
        { id: 'ubus', status: 'ok', code: 'ubus_present' },
        { id: 'ping', status: 'skipped', code: 'active_disabled', value: null },
        { id: 'dns', status: 'skipped', code: 'active_disabled', value: null },
        { id: 'wan', status: 'ok', code: 'interface_up', value: null },
        { id: 'lan', status: 'unknown', code: 'interface_unavailable', value: null },
        { id: 'firewall', status: 'warning', code: 'fw4_absent', value: null },
        { id: 'dnsmasq', status: 'ok', code: 'service_running', value: null },
        { id: 'odhcpd', status: 'unknown', code: 'service_unavailable', value: null },
        { id: 'wireless', status: 'unknown', code: 'wireless_mixed', value: null },
        { id: 'load', status: 'ok', code: 'load_per_cpu', value: 25 },
        { id: 'temperature', status: 'ok', code: 'thermal_millidegrees', value: 55000 },
        { id: 'conntrack', status: 'ok', code: 'conntrack_basis_points', value: 83 },
        { id: 'tmp', status: 'ok', code: 'tmp_kib', value: 8000 },
        { id: 'overlay_mode', status: 'ok', code: 'overlay_rw', value: null },
        { id: 'overlay_backing', status: 'ok', code: 'overlay_flash', value: null },
        { id: 'usb', status: 'ok', code: 'usb_mount_count', value: 1 },
        {"id":"usb_free","status":"unknown","code":"usb_detail_unavailable","value":null},
        {"id":"usb_usage","status":"unknown","code":"usb_detail_unavailable","value":null},
        {"id":"usb_fs","status":"unknown","code":"usb_detail_unavailable","value":null},
        {"id":"usb_access","status":"unknown","code":"usb_read_only","value":null},
        {"id":"extroot","status":"unknown","code":"extroot_unverified","value":null},
        {"id":"inode","status":"unknown","code":"inode_unavailable","value":null},
        {"id":"swap","status":"unknown","code":"swap_unavailable","value":null},
        {"id":"latency","status":"skipped","code":"active_disabled","value":null},
        {"id":"loss","status":"skipped","code":"active_disabled","value":null},
        {"id":"kernel_log","status":"unknown","code":"log_unavailable","value":null},
        {"id":"system_log","status":"unknown","code":"log_unavailable","value":null},
        {"id":"wireguard","status":"unknown","code":"optional_state_unknown","value":null},
        {"id":"steer","status":"unknown","code":"steer_no_up","value":null},
        {"id":"podkop","status":"unknown","code":"optional_state_unknown","value":null},
        {"id":"openvpn","status":"unknown","code":"optional_state_unknown","value":null},
        {"id":"collector","status":"unknown","code":"optional_state_unknown","value":null},
        {"id":"gateway","status":"skipped","code":"active_disabled","value":null},
        {"id":"clock","status":"unknown","code":"clock_unavailable","value":null},
        {"id":"uptime","status":"unknown","code":"uptime_unavailable","value":null},
        {"id":"jitter","status":"skipped","code":"active_disabled","value":null},
        {"id":"mtu","status":"unknown","code":"mtu_unavailable","value":null},
        {"id":"interface_errors","status":"unknown","code":"counters_unavailable","value":null},
        {"id":"dns_latency","status":"skipped","code":"active_disabled","value":null},
        {"id":"ethernet","status":"unknown","code":"ethernet_unavailable","value":null},
        {"id":"tasks","status":"ok","code":"task_count","value":0},
        {"id":"blocked_tasks","status":"ok","code":"blocked_task_count","value":0},
        {"id":"oom","status":"ok","code":"oom_kill_count","value":0},
        {"id":"dirty_memory","status":"ok","code":"dirty_memory_kib","value":0},
        {"id":"file_handles","status":"ok","code":"file_handle_bp","value":0},
        {"id":"tcp_established","status":"ok","code":"tcp_established_count","value":0},
        {"id":"tcp_retransmits","status":"ok","code":"tcp_retransmit_count","value":0},
        {"id":"tcp_listen_drops","status":"ok","code":"tcp_listen_drop_count","value":0},
        {"id":"forward4","status":"ok","code":"forwarding_state","value":1},
        {"id":"forward6","status":"ok","code":"forwarding_state","value":1},
        {"id":"wifi_disabled","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"wifi_pending","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"wifi_ap","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"wifi_sta","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"wifi_channels","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"wifi_clients","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"wifi_width","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"dns_udp","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"dns_tcp","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"dhcp4_socket","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"dhcp6_socket","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"dhcp_leases","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"dhcp_expired","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"routes4","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"routes6","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"rules4","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"rules6","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"neighbors_unresolved","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"wan_addresses4","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"wan_addresses6","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"cpu_pressure","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"memory_pressure","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"io_pressure","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"entropy","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"block_entries","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"block_reads","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"block_writes","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"block_inflight","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"wifi_weak","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"wifi_retries","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"ssh_port","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"http_port","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"https_port","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"upnp","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"wan_accept","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"firewall_redirects","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"steer_down","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"wg_peers","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"wg_recent","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"podkop_instances","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"zapret","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"oom_log","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"network_log","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"observer_entries","status":"unknown","code":"aggregate_unavailable","value":null},
        {"id":"telegram_component","status":"unknown","code":"aggregate_unavailable","value":null}
    ]
};
const prior = JSON.parse(JSON.stringify(report)); prior.version='0.2.0'; prior.checks = prior.checks.slice(0,45);
assert.throws(()=>validate(prior));
assert.equal(validate(prior,true).checks.length,45);
const prior55 = JSON.parse(JSON.stringify(report)); prior55.version='0.2.0'; prior55.checks = prior55.checks.slice(0,55);
assert.throws(()=>validate(prior55));
assert.equal(validate(prior55,true).checks.length,55);
const priority = JSON.parse(JSON.stringify(report));
Object.assign(priority.checks.find(c=>c.id==='wifi_width'),{status:'ok',code:'wifi_width_mhz',value:80});
Object.assign(priority.checks.find(c=>c.id==='dns_udp'),{status:'unknown',code:'dns_udp_count',value:0});
assert.equal(validate(priority).checks.find(c=>c.id==='wifi_width').value,80);
Object.assign(priority.checks.find(c=>c.id==='dns_udp'),{status:'ok'}); assert.throws(()=>validate(priority));
const prior75=JSON.parse(JSON.stringify(report)); prior75.version='0.2.0'; prior75.checks=prior75.checks.slice(0,75);
assert.throws(()=>validate(prior75)); assert.equal(validate(prior75,true).checks.length,75);
const v030=JSON.parse(JSON.stringify(report)); Object.assign(v030.checks.find(c=>c.id==='wan_accept'),{status:'warning',code:'wan_accept_count',value:1}); assert.equal(validate(v030).checks.find(c=>c.id==='wan_accept').value,1); Object.assign(v030.checks.find(c=>c.id==='wan_accept'),{status:'ok'}); assert.throws(()=>validate(v030));
const neighbors = JSON.parse(JSON.stringify(report));
Object.assign(neighbors.checks.find(c=>c.id==='neighbors_unresolved'),{status:'ok',code:'neighbor_unresolved_count',value:3,details:{failed4:1,incomplete4:0,failed6:0,incomplete6:2,private:'SECRET'}});
assert.deepEqual(validate(neighbors).checks.find(c=>c.id==='neighbors_unresolved').details,{failed4:1,incomplete4:0,failed6:0,incomplete6:2});
neighbors.checks.find(c=>c.id==='neighbors_unresolved').details.failed4=2;
assert.equal(validate(neighbors).checks.find(c=>c.id==='neighbors_unresolved').details,undefined);
const sanitized = validate(report);
assert.equal(sanitized.checks.length, 100);
assert.equal(sanitized.checks[5].value, null);
assert.ok(!JSON.stringify(sanitized).includes('SECRET'));
assert.deepEqual(sanitized.checks[1].details,{total_kib:262144,used_kib:196608});
const invalidDetails=JSON.parse(JSON.stringify(report)); invalidDetails.checks[1].details={total_kib:100,used_kib:200};
assert.equal(validate(invalidDetails).checks[1].details,undefined);
for (const mutate of [
    r => { r.schema = 2; },
    r => { r.version = 'unknown'; },
    r => { r.active = 'false'; },
    r => { r.checks.pop(); },
    r => { r.checks[1] = r.checks[0]; },
    r => { r.checks[0].value = -1; },
    r => { r.checks[0].value = 1e10; },
    r => { delete r.checks[0].value; },
    r => { r.checks[0].code = 'memory_kib'; },
    r => { r.checks[0].status = 'skipped'; },
    r => { r.checks[2].value = 42; },
    r => { r.checks[6].status = 'ok'; r.checks[6].code = 'ping_reply'; },
    r => { r.active = true; },
    r => { r.checks[8].code = 'fw4_present'; },
    r => { r.checks[10].value = 1; },
    r => { r.checks[11].code = 'wireless_all_up'; },
    r => { r.checks[13].status = 'ok'; },
    r => { r.checks[16].value = 10001; },
    r => { r.checks[15].value = 200001; },
    r => { r.checks[20].value = 0; }
]) {
    const input = JSON.parse(JSON.stringify(report));
    mutate(input);
    assert.throws(() => validate(input));
}
const active = JSON.parse(JSON.stringify(report));
active.active = true;
active.checks[6] = { id: 'ping', status: 'ok', code: 'ping_reply', value: null };
active.checks[7] = { id: 'dns', status: 'warning', code: 'dns_no_reply', value: null };
for (const id of ['latency','loss']) Object.assign(active.checks.find(c=>c.id===id), { status:'unknown', code:'probe_summary_unavailable' });
for (const [id,code] of [['gateway','gateway_unavailable'],['jitter','variation_unavailable'],['dns_latency','dns_timing_unavailable']]) Object.assign(active.checks.find(c=>c.id===id),{status:'unknown',code});
assert.equal(validate(active).active, true);
const measured=JSON.parse(JSON.stringify(active));
Object.assign(measured.checks.find(c=>c.id==='gateway'),{status:'ok',code:'gateway_average_us',value:4200,details:{sent:3,received:3,loss_bp:0,min_us:3800,max_us:4700,secret:'SECRET'}});
assert.deepEqual(validate(measured).checks.find(c=>c.id==='gateway').details,{sent:3,received:3,loss_bp:0,min_us:3800,max_us:4700});
for(const [id,code,value] of [['gateway','gateway_average_us',10000001],['mtu','wan_mtu_bytes',67],['dns_latency','dns_elapsed_ms',5001],['clock','clock_plausible',1000],['ethernet','ethernet_links',33]]) {
    const bad=JSON.parse(JSON.stringify(active)); Object.assign(bad.checks.find(c=>c.id===id),{status:'ok',code,value}); assert.throws(()=>validate(bad));
}
const optionalIPv6 = JSON.parse(JSON.stringify(active));
optionalIPv6.checks[3] = { id: 'route6', status: 'unknown', code: 'ipv6_default_unverified', value: null };
assert.equal(validate(optionalIPv6).checks[3].status, 'unknown');
console.log('Report contract tests passed (valid, active, redacted, 20 invalid cases)');



// Render contract fixture. Full browser layout remains a device-test gate.
function element(tag, attrs, children) {
    return {
        tag, attrs, children: (Array.isArray(children) ? children : children === undefined ? [] : [children]).map(c => c === null ? 'null' : c),
        disabled: !!attrs.disabled, events: {}, textContent: '', value: attrs.value,
        open: false, showModal() { this.open = true; }, close() { this.open = false; if (this.events.close) this.events.close(); }, focus() { this.focused = true; },
        appendChild(child) { this.children.push(child); return child; },
        replaceChildren(...nodes) { this.children = nodes; this.textContent = ''; },
        setAttribute(name, value) { this.attrs[name] = value; },
        addEventListener(name, fn) { this.events[name] = fn; },
        click() { if (!this.disabled && this.events.click) this.events.click(); },
        change(value) { this.value = value; if (!this.disabled && this.events.change) this.events.change(); }
    };
}
function findAll(node, pred) {
    if (!node || typeof node !== 'object') return [];
    return (pred(node) ? [node] : []).concat((node.children || []).flatMap(n => findAll(n, pred)));
}
function textOf(node) {
    if (typeof node === 'string') return node;
    if (!node) return '';
    return node.textContent + (node.children || []).map(textOf).join(' ');
}
async function testRender() {
    let calls = [], invalid = false, wrongMode = false;
    const rendered = new Function('_', 'rpc', 'view', 'E', 'L', 'document', source)(
        x => x, { declare: ({method}) => async () => {
            calls.push(method);
            if (invalid) throw new Error('RPC failed');
            return method === 'scan_network' && !wrongMode ? active : report;
        } }, { extend: x => x }, element, { resource: p => '/res/' + p }, { createElementNS: (ns, tag) => element(tag, {}, []) }
    ).render();
    const action = name => findAll(rendered, n => n.attrs['data-action'] === name)[0];
    const checks = () => findAll(rendered, n => !!n.attrs['data-check']);
    const health = () => findAll(rendered, n => !!n.attrs['data-health'])[0];
    const result = findAll(rendered, n => n.attrs.class === 'nfd-results')[0];
    const local = action('local'), network = action('network'), download = action('download'), filter = action('filter'), language = action('language');
    assert.equal(rendered.attrs.lang, 'ru');
    assert.equal(findAll(rendered, n => n.tag === 'header').length, 0, 'Never use the LuCI theme sidebar header tag');
    assert.equal(findAll(rendered, n => n.attrs.class === 'nfd-header')[0].tag, 'div');
    assert.equal(local.textContent, 'Локальная диагностика');
    assert.equal(download.disabled, true);
    assert.equal(action('repeat').disabled, true);
    assert.equal(findAll(rendered, n => n.attrs['data-version'] === '0.3.0').length, 1);
    assert.equal(health().attrs['data-health'], 'unknown');
    local.click();
    assert.equal(local.disabled, true);
    assert.equal(network.disabled, true);
    assert.equal(result.attrs['aria-busy'], 'true');
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, ['scan']);
    assert.equal(download.disabled, false);
    assert.equal(local.disabled, false);
    assert.equal(result.attrs['aria-busy'], 'false');
    assert.equal(checks().length, 100);
    assert.equal(findAll(rendered, n => n.attrs.class === 'nfd-value').length, 17);
    assert.ok(textOf(rendered).includes('55.0 °C'));
    assert.ok(textOf(rendered).includes('25%'));
    assert.ok(textOf(rendered).includes('0,83%'));
    const modal = findAll(rendered, n => n.tag === 'dialog')[0];
    const tile = id => checks().find(n => n.attrs['data-check'] === id);
    assert.equal(tile('memory').tag, 'button');
    assert.ok(!textOf(tile('memory')).includes('MemAvailable'));
    tile('memory').click();
    assert.equal(modal.open, true);
    assert.equal(modal.attrs['data-modal-check'], 'memory');
    assert.ok(textOf(modal).includes('MemAvailable'));
    const pane = name => findAll(modal,n=>n.attrs['data-detail-pane']===name)[0];
    const tab = name => findAll(modal,n=>n.attrs['data-detail-tab']===name)[0];
    assert.equal(pane('details').hidden,false);
    assert.ok(textOf(pane('details')).includes('256.0 МиБ'));
    assert.equal(pane('history').hidden,true);
    tab('technical').click(); assert.equal(pane('technical').hidden,false); assert.ok(textOf(pane('technical')).includes('/proc/meminfo'));
    tab('analysis').click(); assert.equal(pane('analysis').hidden,false);
    tab('history').click(); assert.equal(pane('history').hidden,false);
    assert.equal(calls.length,1);
    assert.ok(textOf(modal).includes('Повторите диагностику'));
    assert.equal(findAll(modal, n => n.tag === 'polyline').length, 0);
    findAll(modal, n => n.attrs['data-modal-close'])[0].click();
    assert.equal(modal.open, false);
    assert.equal(tile('memory').focused, true);
    tile('packages').click();
    assert.ok(textOf(modal).includes('apk'));
    assert.equal(findAll(modal, n => n.attrs['data-history']).length, 0);
    findAll(modal, n => n.attrs['data-modal-close'])[0].click();
    assert.ok(!textOf(rendered).includes('null'), 'LuCI E() stringifies null children');
    assert.equal(findAll(rendered, n => n.attrs.role === 'progressbar')[0].attrs['aria-valuenow'], 26);
    assert.equal(health().attrs['data-health'], 'warning');
    assert.ok(!textOf(rendered).includes('SECRET'));
    assert.equal(action('repeat').disabled, false);
    assert.ok(textOf(rendered).includes('Время выполнения'));
    const card = name => findAll(rendered, n => n.attrs['data-filter-card'] === name)[0];
    const group = name => findAll(rendered, n => n.attrs['data-group'] === name)[0];
    const rows = name => findAll(rendered, n => n.attrs['data-group-rows'] === name)[0];
    const detail = findAll(rendered, n => n.attrs['data-detail'] === 'route6')[0];
    const detailBody = findAll(rendered, n => n.attrs['data-issue-detail'] === 'route6')[0];
    assert.equal(detailBody.hidden, true);
    assert.equal(detail.children[0], 'Подробнее');
    detail.click();
    assert.equal(detailBody.hidden, false);
    assert.equal(detail.attrs['aria-expanded'], 'true');
    assert.ok(textOf(detailBody).includes('Рекомендация'));
    detail.click();
    assert.equal(detailBody.hidden, true);
    group('system').click();
    assert.equal(rows('system').hidden, true);
    group('system').click();
    assert.equal(rows('system').hidden, false);
    card('warning').click();
    assert.equal(checks().length, 2);
    assert.equal(filter.value, 'warning');
    assert.equal(card('warning').attrs['aria-pressed'], 'true');
    card('warning').click();
    assert.equal(checks().length, 100);
    card('critical').click();
    assert.equal(checks().length, 0);
    card('critical').click();
    assert.equal(checks().length, 100);
    filter.change('issues');
    assert.equal(checks().length, 2);
    filter.change('unverified');
    assert.equal(checks().length, 74);
    language.change('en');
    assert.equal(local.textContent, 'Local checks');
    assert.equal(checks().length, 74);
    assert.equal(calls.length, 1);
    filter.change('all');
    network.click();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, ['scan', 'scan_network']);
    assert.equal(checks().length, 100);
    assert.equal(download.disabled, false);
    action('repeat').click();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, ['scan', 'scan_network', 'scan_network']);
    assert.equal(download.disabled, false);
    assert.ok(findAll(tile('memory'), n => n.tag === 'polyline').length === 1);
    tile('memory').click();
    assert.equal(modal.open, true);
    assert.equal(findAll(modal, n => n.tag === 'polyline').length, 1);
    assert.ok(textOf(modal).includes('Samples'));
    findAll(modal, n => n.attrs['data-modal-close'])[0].click();
    wrongMode = true;
    network.click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(download.disabled, true);
    assert.equal(checks().length, 0);
    invalid = true;
    local.click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(download.disabled, true);
    assert.equal(local.disabled, false);
    assert.ok(textOf(result).includes('Diagnostics failed. Check rpcd and permissions.'));
    console.log('Dashboard lifecycle, language, summary cards, collapse, issue details, elapsed time, repeat, mode mismatch and failure tests passed');
}
testRender().catch(error => { console.error(error); process.exitCode = 1; });

const getHelpers = new Function('rpc', 'view', source.replace('return view.extend({', 'return { summarize, matches, groups, rules, russian, addSamples, chartGeometry, decodeArchive, validateCollector, notApplicable, formatMeasurement };\\n/* return view.extend({').replace('\\n/*', '\n/*') + '\n*/');
const helpers = getHelpers({ declare: () => () => {} }, {});
const allIds = helpers.groups.flatMap(g => g.ids);
assert.equal(new Set(allIds).size, Object.keys(helpers.rules).length);
assert.deepEqual(allIds.sort(), Object.keys(helpers.rules).sort());
const full = JSON.parse(JSON.stringify(active));
full.checks = full.checks.map(c => Object.assign(c, { status: 'ok' }));
assert.equal(helpers.summarize(full).state, 'ok');
full.checks[0].status = 'unknown';
assert.equal(helpers.summarize(full).state, 'unknown');
full.checks[1].status = 'critical';
assert.equal(helpers.summarize(full).state, 'critical');

const history = Object.create(null);
for (let i=0;i<35;i++) helpers.addSamples(history, report, i*1000);
assert.equal(history.memory.points.length, 30);
assert.equal(history.memory.points[0].time, 5000);
assert.equal(history.route6, undefined);
assert.equal(helpers.chartGeometry([{time:0,value:1},{time:10,value:1}],100,50,5), '5.00,25.00 95.00,25.00');
assert.equal(helpers.chartGeometry([{time:0,value:1},{time:10,value:2}],100,50,5), '5.00,45.00 95.00,5.00');

const saved = { time: 1797500000000, elapsed: 200, report: active };
const decoded = helpers.decodeArchive(JSON.stringify([saved,{time:0,elapsed:1,report:active}]),1797500001000);
assert.equal(decoded.length,1);
assert.ok(!JSON.stringify(decoded).includes('SECRET'));
assert.equal(helpers.decodeArchive('malformed',1797500001000).length,0);
assert.equal(helpers.decodeArchive(JSON.stringify(Array(35).fill(saved)),1797500001000).length,30);
assert.deepEqual(helpers.validateCollector({schema:1,points:[[1797500000,30000]]}),[{time:1797500000000,value:30000}]);
assert.throws(()=>helpers.validateCollector({schema:1,points:[[1797500000,1],[1797500000,2]]}));
assert.throws(()=>helpers.validateCollector({schema:1,points:[[1797500000,'SECRET']]}));

assert.equal(helpers.notApplicable({status:'skipped',code:'inode_not_applicable'}),true);
assert.equal(helpers.notApplicable({status:'skipped',code:'active_disabled'}),false);
assert.equal(helpers.formatMeasurement('usb_free_kib',30706176,x=>x,'en'),'29.3 GiB');

const legacyReport = JSON.parse(JSON.stringify(active));
legacyReport.version = '0.1.0-dev';
legacyReport.checks=legacyReport.checks.slice(0,37);
assert.throws(() => validate(legacyReport));
assert.equal(helpers.decodeArchive(JSON.stringify([{time:1797500000000,elapsed:100,report:legacyReport}]),1797500001000)[0].report.version,'0.1.0-dev');

legacyReport.version='0.1.0';
assert.equal(helpers.decodeArchive(JSON.stringify([{time:1797500000000,elapsed:100,report:legacyReport}]),1797500001000)[0].report.checks.length,37);
assert.throws(()=>validate(legacyReport));
