'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../luci-app-nightfall-doctor/htdocs/luci-static/resources/view/nightfall-doctor/overview.js'), 'utf8');
const validate = new Function('_', 'rpc', 'view',
    source.replace('return view.extend({', 'return validateReport;\n/* return view.extend({') + '\n*/'
)(x => x, { declare: () => () => {} }, {});
const report = {
    schema: 1, version: '0.1.0-dev', active: false, extra: 'SECRET',
    checks: [
        { id: 'storage', status: 'ok', code: 'overlay_kib', value: 8192, secret: 'SECRET' },
        { id: 'memory', status: 'ok', code: 'memory_kib', value: 65536 },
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
        { id: 'wireless', status: 'unknown', code: 'wireless_mixed', value: null }
    ]
};
const sanitized = validate(report);
assert.equal(sanitized.checks.length, 14);
assert.equal(sanitized.checks[5].value, null);
assert.ok(!JSON.stringify(sanitized).includes('SECRET'));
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
    r => { r.checks[13].status = 'ok'; }
]) {
    const input = JSON.parse(JSON.stringify(report));
    mutate(input);
    assert.throws(() => validate(input));
}
const active = JSON.parse(JSON.stringify(report));
active.active = true;
active.checks[6] = { id: 'ping', status: 'ok', code: 'ping_reply', value: null };
active.checks[7] = { id: 'dns', status: 'warning', code: 'dns_no_reply', value: null };
assert.equal(validate(active).active, true);
console.log('Report contract tests passed (valid, active, redacted, 17 invalid cases)');


// Exercise the real render/event path, not just the standalone validator.
// Minimal DOM fixture intentionally models LuCI's E() and browser element methods.
function element(tag, attrs, children) {
    return {
        tag, attrs, children: Array.isArray(children) ? children : [children],
        disabled: !!attrs.disabled, events: {}, textContent: '',
        appendChild(child) { this.children.push(child); return child; },
        replaceChildren(...nodes) { this.children = nodes; this.textContent = ''; },
        setAttribute(name, value) { this.attrs[name] = value; },
        addEventListener(name, fn) { this.events[name] = fn; },
        click() { if (!this.disabled && this.events.click) this.events.click(); }
    };
}
async function testRender() {
    let calls = [];
    let invalid = false;
    const rendered = new Function('_', 'rpc', 'view', 'E', source)(
        x => x, { declare: ({method}) => async () => {
            calls.push(method);
            if (invalid) throw new Error('RPC failed');
            return method === 'scan_network' ? active : report;
        } }, { extend: x => x }, element
    ).render();
    const [local,,network,,download] = rendered.children[2].children;
    const result = rendered.children[3];
    assert.equal(download.disabled, true);
    local.click();
    assert.equal(local.disabled, true);
    assert.equal(network.disabled, true);
    assert.equal(result.attrs['aria-busy'], 'true');
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, ['scan']);
    assert.equal(download.disabled, false);
    assert.equal(local.disabled, false);
    assert.equal(result.attrs['aria-busy'], 'false');
    assert.equal(result.children[0].attrs['aria-label'], 'Diagnostic summary');
    assert.equal(result.children[1].children[0].children.length, 15);
    network.click();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, ['scan', 'scan_network']);
    assert.equal(download.disabled, false);
    assert.equal(result.children[1].children[0].children.length, 15);
    invalid = true;
    local.click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(download.disabled, true);
    assert.equal(local.disabled, false);
    assert.equal(result.textContent, 'Diagnostics failed. Check rpcd and permissions.');
    console.log('Render/event tests passed: local, network, failure');
}
testRender().catch(error => { console.error(error); process.exitCode = 1; });
