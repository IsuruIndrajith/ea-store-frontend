import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'msedge' });
const out=[];
for (const w of [375,1440]) for (const path of ['/','/tools','/forex-ea/mt5']) {
  const p = await (await b.newContext({viewport:{width:w,height:900}})).newPage();
  const c={pageerror:0,consoleErr:0,consoleWarn:0,http4xx1p:0,http4xx3p:[],failed1p:0,failed3p:0,hydr:0};
  p.on('pageerror',()=>c.pageerror++);
  p.on('console',m=>{ if(m.type()==='error'){ if(/mql5\.com|Failed to load resource/.test(m.text())) c.consoleErr3p=(c.consoleErr3p||0)+1; else c.consoleErr++; } if(m.type()==='warning') c.consoleWarn++; if(/hydrat/i.test(m.text())) c.hydr++; });
  p.on('response',r=>{ if(r.status()>=400){ if(r.url().startsWith('http://127.0.0.1')) c.http4xx1p++; else c.http4xx3p.push(r.status()+' '+new URL(r.url()).host);} });
  p.on('requestfailed',r=>{ if(r.url().startsWith('http://127.0.0.1')) c.failed1p++; else c.failed3p++; });
  await p.goto('http://127.0.0.1:3101'+path);
  for (let i=0;i<20;i++){ await p.waitForLoadState('networkidle'); await p.waitForTimeout(2500); await p.reload(); }
  await p.waitForLoadState('networkidle'); await p.waitForTimeout(2500);
  c.http4xx3p=[...new Set(c.http4xx3p)].join(',');
  out.push(`X9 ${path}@${w} (21 loads, settle 2.5s before each reload): `+JSON.stringify(c));
  await p.context().close();
}
console.log(out.join('\n')); await b.close();
