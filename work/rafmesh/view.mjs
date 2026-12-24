import {createServer} from 'vite'
import {chromium} from 'playwright'
const s=await createServer({server:{host:'127.0.0.1',port:5196,open:false,hmr:false}})
await s.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
const p=await browser.newPage({viewport:{width:1200,height:960}})
p.on('pageerror',e=>console.log(e.message))
p.on('console',m=>{if(m.type()==='error') console.log(m.text().slice(0,250))})
await p.goto(s.resolvedUrls.local[0]+'drape.html#cpg-raf-greatcoat')
await p.waitForSelector('#view',{timeout:90000})
await p.waitForTimeout(5000)
await p.mouse.move(480,470);await p.mouse.down();await p.mouse.move(825,458,{steps:3});await p.mouse.up()
await p.mouse.wheel(0,145)
await p.waitForTimeout(2500)
await p.screenshot({path:'work/rafmesh/finalearly.png'})
await p.waitForFunction(()=>/settled:|settled in/.test(document.querySelector("#readout")?.textContent),null,{timeout:240000}).catch(()=>{})
console.log((await p.locator('body').innerText()).slice(-500))

await p.waitForTimeout(2200)
await p.screenshot({path:'work/rafmesh/raf.png'})
await p.mouse.move(825,458);await p.mouse.down();await p.mouse.move(511,458,{steps:3});await p.mouse.up()
await p.waitForTimeout(1000)
await p.screenshot({path:'work/rafmesh/fore.png'})
}finally{await browser.close();await s.close()}
