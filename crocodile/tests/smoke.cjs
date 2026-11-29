'use strict';
const {launch}=require('./browser-common.cjs');
(async()=>{const [file,out]=process.argv.slice(2),b=await launch(file,out);try{
  await b.shot('first-title');await b.page.locator('[data-act=start]').click();
  await b.page.keyboard.down('ArrowRight');await b.page.waitForTimeout(1550);await b.page.keyboard.up('ArrowRight');
  await b.shot('first-swim');console.log(JSON.stringify({m:await b.stats(),errors:b.errors,game:await b.page.evaluate(()=>{const g=livingCanvas.getGame();return [g.eaten,g.behaviour,g.xp];})}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
