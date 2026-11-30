// Run with Playwright installed: node tests/thermocup.cjs
// CHROME_PATH may select an installed Chromium executable.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),output=path.resolve(process.env.TEST_OUTPUT||path.join(root,'test-results'));
fs.mkdirSync(output,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{
 const route=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/Maketeka-demo\//,'/');
 const file=path.resolve(root,'.'+(route==='/'?'/index.html':route));
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 fs.readFile(file,(error,data)=>{if(error){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(data);});
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base=process.env.TEST_URL||`http://127.0.0.1:${server.address().port}/Maketeka-demo/`;
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
  await page.goto(base);await page.locator('#modelCategories button').filter({hasText:'Посуда'}).click();
  await page.locator('[data-model="thermocup"]').click();
  await page.locator('#motion').click();
  await page.waitForFunction(()=>document.querySelector('#demoName').textContent==='Термокружка');
  await page.screenshot({path:path.join(output,'thermocup-catalog.png'),fullPage:true});
  await page.locator('#openPreview').click();await page.locator('#studio').waitFor({state:'visible'});
  assert.equal(await page.locator('#docname').textContent(),'Термокружка');
  const canvas=page.locator('#canvas');await canvas.screenshot({path:path.join(output,'thermocup-editor.png')});
  const initial=await canvas.screenshot();
  await page.locator('#artInput').setInputFiles({name:'test-logo.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="360" height="160"><rect width="360" height="160" rx="24" fill="#ffffff"/><text x="180" y="105" text-anchor="middle" font-family="Arial" font-size="64" fill="#125b56">TEST</text></svg>')});
  await page.waitForFunction(()=>document.querySelectorAll('#layers button').length===2);
  await page.locator('#placement summary').click();
  await page.locator('#size').fill('50');await page.locator('#size').dispatchEvent('change');
  await page.locator('#angle').fill('15');await page.locator('#angle').dispatchEvent('change');
  await page.locator('#undo').click();await page.waitForFunction(()=>document.querySelector('#angle').value==='0');
  await page.locator('#redo').click();await page.waitForFunction(()=>document.querySelector('#angle').value==='15');
  await page.locator('#bothSides').check();
  await page.locator('#finish summary').click();await page.locator('#method').selectOption('gold');
  await page.locator('#base summary').click();
  await page.locator('#coverPalette button').nth(1).click();
  await page.locator('#handlePalette button').nth(1).click();
  assert.notDeepEqual(await canvas.screenshot(),initial,'Edits must affect rendered pixels');
  const box=await canvas.boundingBox();
  await page.mouse.move(box.x+box.width*.8,box.y+box.height*.4);await page.mouse.down();await page.mouse.move(box.x+box.width*.65,box.y+box.height*.48,{steps:8});await page.mouse.up();
  await page.locator('#plus').click();await page.locator('#resetview').click();
  await page.locator('#exports').click();
  const [saved]=await Promise.all([page.waitForEvent('download'),page.locator('#save').click()]);
  const project=path.join(output,'thermocup-project.maketeka');await saved.saveAs(project);
  const state=JSON.parse(fs.readFileSync(project,'utf8'));assert.equal(state.mode,'thermocup');assert.equal(state.layers.length,2);assert.equal(state.layers[1].bothSides,true);
  await page.locator('#home').click();await page.locator('#projectInput').setInputFiles(project);await page.locator('#studio').waitFor({state:'visible'});
  assert.equal(await page.locator('#docname').textContent(),'Термокружка');
  await page.locator('#exports').click();await page.locator('#transparentPng').check();
  const [png]=await Promise.all([page.waitForEvent('download'),page.locator('#png').click()]);
  const pngFile=path.join(output,'thermocup-export.png');await png.saveAs(pngFile);
  const bytes=fs.readFileSync(pngFile);assert.equal(bytes.subarray(1,4).toString(),'PNG');assert(bytes.readUInt32BE(16)>1000);assert(bytes.readUInt32BE(20)>1000);
  await page.locator('#saveModel').click();await page.locator('#modelForm input').fill('Термокружка — проверка');await page.locator('#modelForm button').click();
  await page.locator('#collection').click();await page.locator('#collectionDialog').waitFor({state:'visible'});
  assert((await page.locator('#modelList').textContent()).includes('Термокружка — проверка'));
  await page.locator('#collectionDialog [data-close]').click();
  await page.locator('#saveModel').click();await page.locator('#modelForm input').fill('Термокружка — копия');await page.locator('#modelForm button').click();
  await page.locator('#collection').click();await page.locator('#modelList input[type="checkbox"]').nth(0).check();await page.locator('#modelList input[type="checkbox"]').nth(1).check();
  await page.locator('#buildScene').click();await page.locator('#sceneDialog').waitFor({state:'visible'});
  await page.locator('#scenePreview').screenshot({path:path.join(output,'thermocup-scene.png')});
  await page.locator('#sceneDialog [data-close]').click();
  await page.locator('#home').click();
  // Existing rounded product remains available after the renderer change.
  await page.locator('[data-model="water"]').click();await page.locator('#openPreview').click();await page.locator('#studio').waitFor({state:'visible'});
  assert.equal(await page.locator('#docname').textContent(),'Бутылка для воды');
  await page.locator('#home').click();await page.setViewportSize({width:390,height:844});
  await page.locator('#modelCategories button').filter({hasText:'Посуда'}).click();await page.locator('[data-model="thermocup"]').click();
  await page.screenshot({path:path.join(output,'thermocup-mobile.png'),fullPage:true});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No mobile horizontal overflow');
  await page.locator('#openPreview').click();await page.locator('#studio').waitFor({state:'visible'});
  await page.screenshot({path:path.join(output,'thermocup-mobile-editor.png'),fullPage:true});
  assert.deepEqual(errors,[]);console.log(JSON.stringify({result:'PASS',projectLayers:state.layers.length,png:[bytes.readUInt32BE(16),bytes.readUInt32BE(20)],output}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
