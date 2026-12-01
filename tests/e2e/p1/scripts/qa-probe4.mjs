import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'msedge' });
for (const delay of [0, 1500]) {
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://127.0.0.1:3101/tools'); await p.waitForLoadState('networkidle');
const u=()=>p.url().replace('http://127.0.0.1:3101','');
await p.getByLabel('Platform').selectOption('MT4'); await p.waitForURL(/platform=MT4/);
await p.getByLabel('Currency pair').selectOption('xauusd'); await p.waitForURL(/currency_pair/);
await p.getByLabel('Platform').selectOption('MT5'); await p.waitForURL(/platform=MT5/); await p.waitForLoadState('networkidle');
if (delay) await p.waitForTimeout(delay);
console.log('delay',delay,'before search', u(), 'select value', await p.getByLabel('Platform').inputValue());
await p.getByLabel('Search tools').fill('EA 2'); await p.getByRole('button',{name:'Search'}).click(); await p.waitForTimeout(1500);
console.log('delay',delay,'after search ', u(), await p.getByTestId('tools-count').innerText());
await p.close();}
await b.close();
