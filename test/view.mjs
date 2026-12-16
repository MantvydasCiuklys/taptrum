import { chromium } from 'playwright'
const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
const page = await browser.newPage()
page.on('pageerror',err=>console.log(err))
page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())})
await page.goto('http://localhost:3000/',{waitUntil:'networkidle'})
for(const [width,height] of [[1440,900],[1280,720],[390,844],[1024,768],[820,1180]]){
 await page.setViewportSize({width,height})
 await page.evaluate(()=>document.fonts.ready)
 await page.screenshot({path:'/tmp/pop-'+width+'.png',fullPage:true})
}
await browser.close()
