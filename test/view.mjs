// Save screenshots of the library at common sizes. Start the app first.
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launchBrowser } from './browser.mjs'

const browser = await launchBrowser()
const page = await browser.newPage()
page.on('pageerror',err=>console.log(err))
page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())})
await page.goto(process.env.APP_URL || 'http://localhost:3000/',{waitUntil:'networkidle'})
for(const [width,height] of [[1440,900],[1280,720],[390,844],[1024,768],[820,1180]]){
 await page.setViewportSize({width,height})
 await page.evaluate(()=>document.fonts.ready)
 const path = join(tmpdir(), 'taptrum-'+width+'.png')
 await page.screenshot({path,fullPage:true})
 console.log(path)
}
await browser.close()
