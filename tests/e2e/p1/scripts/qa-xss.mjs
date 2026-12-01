import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'msedge' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
let dialogs=0; p.on('dialog', d=>{dialogs++; d.dismiss();});
const out=[];
for (const u of ['/tools?q=XSS','/forex-ea/mt5?page=2','/forex-ea/mt5?page=1','/pairs/xauusd','/product/qa-xss','/tools?q=%3Cscript%3Ealert(9)%3C/script%3E']) {
  await p.goto('http://127.0.0.1:3101'+u); await p.waitForLoadState('networkidle'); await p.waitForTimeout(500);
  const injected = await p.evaluate(()=>({img: document.querySelectorAll('img[src="x"]').length, script: [...document.querySelectorAll('script')].filter(s=>s.textContent.includes('alert(')).length, jsLinks: [...document.querySelectorAll('a')].filter(a=>a.href.startsWith('javascript:')).length}));
  out.push(u+' '+JSON.stringify(injected));
}
console.log(out.join('\n')); console.log('dialogs fired:', dialogs);
const html = await (await fetch('http://127.0.0.1:3101/product/qa-xss')).text();
console.log('SSR raw "<img src=x onerror" occurrences:', (html.match(/<img src=x onerror/g)||[]).length, '| raw "<script>alert(" :', (html.match(/<script>alert\(/g)||[]).length);
await b.close();
