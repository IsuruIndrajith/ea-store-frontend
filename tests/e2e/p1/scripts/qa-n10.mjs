import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'msedge' });
const S='http://127.0.0.1:9101', ID=process.argv[2];
async function ed(){ const c=await b.newContext({viewport:{width:1300,height:1000}}); const p=await c.newPage(); await p.goto(S+'/admin/login'); await p.waitForLoadState('networkidle'); await p.locator('input[type=email]').fill('qa-editor@example.test'); await p.locator('input[type=password]').fill('QaPass!234'); await p.getByRole('button',{name:/sign in/i}).click(); await p.waitForURL(u=>!u.pathname.includes('login')); await p.goto(S+`/admin/products/${ID}/edit`); await p.waitForLoadState('networkidle'); return p; }
const A=await ed(), B=await ed();
await A.getByRole('tab',{name:/Short Description/}).click(); await A.locator('[id="data.short_description"]').fill('EDITOR A TEXT');
await A.getByRole('button',{name:'Save changes'}).first().click(); await A.getByText('Saved',{exact:true}).first().waitFor();
await B.getByRole('tab',{name:/Thumbnail/}).click(); await B.locator('input[type=file]').first().setInputFiles('D:/EA_FOREX/Development/Top10EA.com/ea-store-frontend/tests/e2e/p1/fixtures/qa-gallery.png'); await B.waitForTimeout(2500);
await B.getByRole('button',{name:'Save changes'}).first().click(); await B.waitForTimeout(3000);
console.log('B saved; B page text has Saved:', (await B.locator('body').innerText()).includes('Saved'));
await b.close();
