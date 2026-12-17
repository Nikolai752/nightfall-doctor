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
        { id: 'dns', status: 'skipped', code: 'active_disabled', value: null }
    ]
};
const sanitized = validate(report);
assert.equal(sanitized.checks.length, 8);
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
    r => { r.active = true; }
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
console.log('Report contract tests passed (valid, active, redacted, 13 invalid cases)');
