const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const base='https://monitor.test/';
    const html=fs.readFileSync('index.html','utf8');
    await page.route(base,route=>route.fulfill({contentType:'text/html',body:html}));
    await page.route('https://vdo.ninja/**',route=>route.fulfill({contentType:'text/html',body:'<title>Câmera simulada</title>'}));
    await page.clock.install();
    await page.goto(base+'#view=ABCDEFGHIJKL&p=abcdefghijkl');
    assert.equal(await page.locator('#password').inputValue(),'abcdefghijkl');
    assert.ok(!page.url().includes('p='));
    await page.click('#start');
    const state=()=>page.locator('#connection').innerText();
    async function sample(n){
      await page.evaluate(n=>{
        const stats={inbound:{[activeCode]:{track:{_decodeFrames:n}}}};
        window.dispatchEvent(new MessageEvent('message',{source:frame.contentWindow,origin,data:{stats,cib:monitor.nonce}}));
      },n);
    }
    assert.equal(await state(),'Conectando');
    await page.clock.fastForward(6500);
    assert.equal(await state(),'Aguardando câmera');
    await sample(4);await sample(6);
    assert.equal(await state(),'Recebendo vídeo');
    await page.click('#full');await page.click('.exit-expanded');
    await page.clock.fastForward(11000);
    assert.equal(await state(),'Conexão instável');
    await sample(6);
    await page.clock.fastForward(12000);
    assert.equal(await state(),'Reconectando');
    await sample(1);await sample(3);
    assert.equal(await state(),'Recebendo vídeo');
    await page.context().setOffline(true);
    await page.waitForFunction(()=>document.getElementById('connection').textContent==='Sem sinal');
    await page.context().setOffline(false);
    for(const ms of [60000,120000,3600000,3600000])await page.clock.fastForward(ms);
    assert.equal(await page.evaluate(()=>monitor.automatic),3);
    assert.equal(await state(),'Sem sinal');
    await page.click('#stop');
    assert.equal(await page.locator('iframe').count(),0);
    console.log('OK · Chromium móvel emulado, provedor e tempo simulados');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
