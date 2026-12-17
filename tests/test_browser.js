'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.join(__dirname,'../luci-app-nightfall-doctor/htdocs/luci-static/resources/view/nightfall-doctor');
const script = fs.readFileSync(path.join(root,'overview.js'),'utf8');
const css = fs.readFileSync(path.join(root,'dashboard.css'),'utf8');
const fixture = fs.readFileSync(path.join(__dirname,'test_view.js'),'utf8');
const literal = fixture.match(/const report = (\{[\s\S]*?\n\});/)[1];
const report = new Function('return ('+literal+')')();
report.active = true;
for (const c of report.checks) {
    if(c.id==='ping') Object.assign(c,{status:'ok',code:'ping_reply',value:null});
    if(c.id==='dns') Object.assign(c,{status:'ok',code:'dns_reply',value:null});
    if(c.id==='latency') Object.assign(c,{status:'ok',code:'ping_average_us',value:30500});
    if(c.id==='loss') Object.assign(c,{status:'ok',code:'packet_loss',value:0});
    if(c.id==='gateway') Object.assign(c,{status:'ok',code:'gateway_average_us',value:4200,details:{sent:3,received:3,loss_bp:0,min_us:3800,max_us:4700}});
    if(c.id==='jitter') Object.assign(c,{status:'ok',code:'rtt_variation_us',value:1400,details:{pairs:2}});
    if(c.id==='dns_latency') Object.assign(c,{status:'ok',code:'dns_elapsed_ms',value:40});
    if(c.id==='collector') Object.assign(c,{status:'ok',code:'collector_age',value:5});
}
async function mount(page) {
    await page.evaluate(({source, report}) => {
        let calls = 0;
        function E(tag, attrs, children) {
            const node = document.createElement(tag);
            for(const [k,v] of Object.entries(attrs||{})) {
                if(typeof v==='boolean') { if(v) node.setAttribute(k,''); }
                else node.setAttribute(k,String(v));
            }
            const list = Array.isArray(children)?children:children===undefined?[]:[children];
            for(const c of list) node.appendChild(c instanceof Node?c:document.createTextNode(String(c)));
            return node;
        }
        const rpc = {declare: ({method})=>async()=>{
            if(method==='collector_history') return {schema:1,points:[[1797500000,28000],[1797500030,31000]]};
            const data = structuredClone(report);
            if(method==='scan') {
                data.active=false;
                for(const c of data.checks) if(['ping','dns','latency','loss','gateway','jitter','dns_latency'].includes(c.id)) Object.assign(c,{status:'skipped',code:'active_disabled',value:null});
            }
            const memory=data.checks.find(c=>c.id==='memory'); memory.value += (++calls)*1024; memory.details.used_kib=memory.details.total_kib-memory.value;
            return data;
        }};
        const v = new Function('rpc','view','E','L',source)(rpc,{extend:x=>x},E,{resource:p=>'/'+p});
        document.body.replaceChildren(v.render());
    },{source:script,report});
    await page.addStyleTag({content:'html,body{margin:0;padding:8px;font:14px Arial,sans-serif;}button,input,select{font:inherit;}'+css});
}
(async()=>{
    const browser = await chromium.launch({headless:true});
    try {
        for(const width of [1440,390,320]) {
            const context=await browser.newContext({viewport:{width,height:width===1440?900:844}});
            const page=await context.newPage();
            const errors=[];page.on('pageerror',e=>errors.push(String(e)));
            await page.route('**/*',route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Doctor fixture</title>'}));
            await page.goto('https://doctor.test/');
            await mount(page);
            await page.locator('[data-action="archive-toggle"]').check();
            for(let i=0;i<2;i++) {
                await page.locator('[data-action="network"]').click();
                await page.waitForFunction(()=>document.querySelectorAll('[data-check]').length===100);
            }
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1), 'page overflow at '+width);
            await page.locator('[data-check="memory"]').click();
            await page.locator('dialog[open]').waitFor();
            const box=await page.locator('dialog').boundingBox();
            assert.ok(box.x>=-1&&box.y>=-1&&box.x+box.width<=width+1&&box.y+box.height<=page.viewportSize().height+1,'modal overflow at '+width);
            assert.ok(await page.locator('[data-detail-pane="details"]').isVisible());
            assert.ok((await page.locator('[data-detail-pane="details"]').textContent()).includes('256.0 МиБ'));
            await page.locator('[data-detail-tab="technical"]').click();
            assert.ok(await page.locator('[data-detail-pane="technical"]').isVisible());
            await page.locator('[data-detail-tab="analysis"]').click();
            assert.ok(await page.locator('[data-detail-pane="analysis"]').isVisible());
            await page.locator('[data-detail-tab="history"]').click();
            const slider=page.locator('dialog input[type="range"]');
            await slider.focus();
            await slider.press('ArrowLeft');
            assert.equal(await slider.inputValue(),'0');
            assert.ok((await page.locator('[data-chart-value]').textContent()).includes('МиБ'));
            await page.keyboard.press('Escape');
            await page.locator('dialog[open]').waitFor({state:'hidden'});
            await page.waitForFunction(()=>document.activeElement?.getAttribute('data-check')==='memory');
            await page.locator('[data-check="latency"]').click();
            await page.locator('[data-detail-tab="history"]').click();
            await page.locator('[data-collector-load]').click();
            await page.locator('.nfd-collector-chart svg').waitFor();
            await page.locator('[data-modal-close]').click();
            await page.locator('dialog[open]').waitFor({state:'hidden'});
            await page.locator('[data-path-step="gateway"]').click();
            assert.ok((await page.locator('[data-detail-pane="details"]').textContent()).includes('4.7 мс'));
            await page.locator('[data-modal-close]').click();
            await page.reload();
            await mount(page);
            await page.waitForFunction(()=>document.querySelectorAll('[data-check]').length===100);
            assert.ok(await page.locator('[data-action="archive-toggle"]').isChecked());
            assert.ok((await page.locator('.nfd-meta').textContent()).includes('Сохранённый отчёт'));
            await page.locator('[data-action="archive-clear"]').click();
            assert.equal(await page.locator('[data-check]').count(),0);
            assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('nightfall-doctor-history-v2')).length),0);
            assert.deepEqual(errors,[]);
            await context.close();
            console.log('Browser fixture passed at '+width+'px');
        }
    } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
