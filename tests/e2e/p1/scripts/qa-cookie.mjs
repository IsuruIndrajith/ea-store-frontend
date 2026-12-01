import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'msedge' });
const c = await b.newContext(); const p = await c.newPage();
async function login(base, email){ await p.goto(base+'/admin/login'); await p.waitForLoadState('networkidle'); await p.locator('input[type=email]').fill(email); await p.locator('input[type=password]').fill('QaPass!234'); await p.getByRole('button',{name:/sign in/i}).click(); await p.waitForURL(u=>!u.pathname.includes('login')); }
await login('http://127.0.0.1:8101','qa-hubadmin@example.test'); await login('http://127.0.0.1:9101','qa-admin@example.test');
const names = (await c.cookies()).map(k=>k.name).sort(); console.log('cookie names:', names.join(', '));
const chk = async (u)=>{ await p.goto(u); await p.waitForLoadState('networkidle'); return p.url().replace(/^https?:\/\/[^/]+/,''); };
console.log('after both logged in -> hub /admin/eas:', await chk('http://127.0.0.1:8101/admin/eas'), '| store /admin/products:', await chk('http://127.0.0.1:9101/admin/products'));
await p.reload(); console.log('reload ok', p.url().replace(/^https?:\/\/[^/]+/,''));
// logout of hub
await chk('http://127.0.0.1:8101/admin/eas'); await p.locator('.fi-user-menu button, button[aria-label*="User"]').first().click().catch(()=>{}); await p.getByRole('button',{name:/sign out/i}).click().catch(async()=>{ await p.evaluate(()=>document.querySelector('form[action$="/admin/logout"]').submit()); });
await p.waitForTimeout(1500);
console.log('after hub logout -> hub /admin/eas:', await chk('http://127.0.0.1:8101/admin/eas'), '| store /admin/products:', await chk('http://127.0.0.1:9101/admin/products'));
await b.close();
