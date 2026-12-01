import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'msedge' });
async function login(base, email){ const c=await b.newContext({viewport:{width:1300,height:900}}); const p=await c.newPage(); await p.goto(base+'/admin/login'); await p.waitForLoadState('networkidle'); await p.locator('input[type=email]').fill(email); await p.locator('input[type=password]').fill('QaPass!234'); await p.getByRole('button',{name:/sign in/i}).click(); await p.waitForURL(u=>!u.pathname.includes('login')); return {c,p}; }
const st = async (p,u)=>{ const r=await p.goto(u); return r.status()+' '+p.url().replace(/^https?:\/\/[^/]+/,''); };
const out=[];
let {p, c} = await login('http://127.0.0.1:8101','qa-hubeditor@example.test');
for (const u of ['/admin/ea-categories','/admin/ea-categories/create','/admin/currency-pairs','/admin/currency-pairs/create','/admin/users']) out.push('HUB editor '+u+' -> '+await st(p,'http://127.0.0.1:8101'+u));
await c.close();
({p, c} = await login('http://127.0.0.1:8101','qa-hubadmin@example.test'));
for (const u of ['/admin/ea-categories','/admin/ea-categories/create','/admin/currency-pairs']) out.push('HUB admin  '+u+' -> '+await st(p,'http://127.0.0.1:8101'+u));
// reserved slug via UI as admin
await p.goto('http://127.0.0.1:8101/admin/currency-pairs/create'); await p.waitForLoadState('networkidle');
const inputs = await p.locator('input[type=text]').evaluateAll(l=>l.map(i=>i.id)); out.push('hub pair form inputs: '+inputs.join(','));
await c.close();
({p, c} = await login('http://127.0.0.1:9101','qa-editor@example.test'));
for (const u of ['/admin/ea-categories','/admin/ea-categories/create','/admin/currency-pairs','/admin/currency-pairs/create']) out.push('STORE editor '+u+' -> '+await st(p,'http://127.0.0.1:9101'+u));
await p.goto('http://127.0.0.1:9101/admin/ea-categories'); await p.waitForLoadState('networkidle'); out.push('store editor list: create button='+await p.getByRole('link',{name:/New|Create/i}).count()+' delete='+await p.getByRole('button',{name:/Delete/i}).count());
await c.close();
const c2=await b.newContext(); const p2=await c2.newPage();
for (const u of ['http://127.0.0.1:9101/admin/ea-categories','http://127.0.0.1:8101/admin/ea-categories']) out.push('logged-out '+u+' -> '+await st(p2,u));
console.log(out.join('\n')); await b.close();
