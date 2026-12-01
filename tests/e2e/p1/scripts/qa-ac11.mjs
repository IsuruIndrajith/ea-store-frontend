import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'msedge' });
const out=[];
async function login(base, email){ const c=await b.newContext({viewport:{width:1300,height:1000}}); const p=await c.newPage(); await p.goto(base+'/admin/login'); await p.waitForLoadState('networkidle'); await p.locator('input[type=email]').fill(email); await p.locator('input[type=password]').fill('QaPass!234'); await p.getByRole('button',{name:/sign in/i}).click(); await p.waitForURL(u=>!u.pathname.includes('login')); return p; }
const S='http://127.0.0.1:9101', H='http://127.0.0.1:8101';
// STORE admin
let p = await login(S,'qa-admin@example.test');
await p.goto(S+'/admin/ea-categories'); await p.waitForLoadState('networkidle');
await p.goto(S+'/admin/ea-categories/12/edit'); await p.waitForLoadState('networkidle');
const inputs = await p.locator('input[type=text],textarea').evaluateAll(l=>l.map(i=>i.id)); out.push('store category edit fields: '+inputs.join(','));
await p.locator('input[id="data.name"]').fill('Source Code QA-RENAMED');
await p.getByRole('button',{name:/Save changes/i}).first().click(); await p.waitForTimeout(2500);
// AC24 store: reserved slug on pair create
await p.goto(S+'/admin/currency-pairs/create'); await p.waitForLoadState('networkidle');
await p.locator('input[id="data.symbol"]').fill('TOOLS'); await p.locator('input[id="data.slug"]').fill('tools');
await p.getByRole('button',{name:/^Create$/}).first().click(); await p.waitForTimeout(2000);
out.push('STORE reserved slug "tools" message: '+((await p.locator('body').innerText()).match(/[^\n]*reserved[^\n]*/i)||['<none>'])[0]);
await p.locator('input[id="data.symbol"]').fill('USDJPY'); await p.locator('input[id="data.slug"]').fill('usdjpy');
await p.getByRole('button',{name:/^Create$/}).first().click(); await p.waitForTimeout(2500);
out.push('store usdjpy created url='+p.url().replace(/^https?:\/\/[^/]+/,''));
// category path reserved
await p.goto(S+'/admin/ea-categories/create'); await p.waitForLoadState('networkidle');
out.push('store category create fields: '+(await p.locator('input[type=text],textarea').evaluateAll(l=>l.map(i=>i.id))).join(','));
await p.locator('input[id="data.name"]').fill('Bad'); await p.locator('input[id="data.slug"]').fill('bad-one'); await p.locator('input[id="data.path"]').fill('tools/x');
await p.getByRole('button',{name:/^Create$/}).first().click(); await p.waitForTimeout(2000);
out.push('STORE path "tools/x" message: '+((await p.locator('body').innerText()).match(/[^\n]*reserved[^\n]*/i)||['<none>'])[0]);
await p.context().close();
// HUB admin
p = await login(H,'qa-hubadmin@example.test');
await p.goto(H+'/admin/currency-pairs/create'); await p.waitForLoadState('networkidle');
await p.locator('input[id="form.symbol"]').fill('TOOLS'); await p.locator('input[id="form.slug"]').fill('tools');
await p.getByRole('button',{name:/^Create$/}).first().click(); await p.waitForTimeout(2000);
out.push('HUB reserved slug "tools" message: '+((await p.locator('body').innerText()).match(/[^\n]*reserved[^\n]*/i)||['<none>'])[0]);
await p.locator('input[id="form.symbol"]').fill('USDJPY'); await p.locator('input[id="form.slug"]').fill('usdjpy');
await p.getByRole('button',{name:/^Create$/}).first().click(); await p.waitForTimeout(2500);
out.push('hub usdjpy created url='+p.url().replace(/^https?:\/\/[^/]+/,''));
await p.goto(H+'/admin/eas/create'); await p.waitForLoadState('networkidle');
out.push('hub EA form shows USDJPY checkbox: '+await p.locator('label',{hasText:'USDJPY'}).count());
await p.context().close();
console.log(out.join('\n')); await b.close();
