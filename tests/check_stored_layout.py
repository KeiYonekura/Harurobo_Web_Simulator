"""v14.8: verify contained balls in actual SVG and shared video/replay canvas."""
import shutil, os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
s=(root/'docs/index.html').read_text().replace('      autoInitWelcome();','''      autoInitWelcome();
window.__storedTest=()=>{
 const b=basketsState[0], f=basketsState.find(b=>b.type==='front'), r=robots[0];
 r.x=b.x;r.y=b.y;
 const ids=suppliesState.map(s=>s.id), radii=suppliesState.map(s=>s.radius);
 const check=(cond,msg)=>{if(!cond)throw Error(msg)};
 const svgCheck=(basket,layer,scale)=>{
   const bg=layer.querySelector(`[data-id="${basket.id}"]`), center=bg.transform.baseVal.getItem(0).matrix;
   const circle=bg.querySelector('circle'), rim=+circle.getAttribute('r');
   for(const id of basket.storedSupplyIds){const g=layer.querySelector(`[data-id="${id}"]`), c=g.querySelector('circle'), p=g.transform.baseVal.getItem(0).matrix;
     check(Math.hypot(p.e-center.e,p.f-center.f)+Number(c.getAttribute('r'))+Number(c.getAttribute('stroke-width'))/2 < rim,`SVG outside ${id} ${scale}`);
   }
 };
 for(let n=1;n<=ids.length;n++){
   b.storedSupplyIds=ids.slice(0,n);renderFieldObjects();
   svgCheck(b,basketsLayer.parentNode,1);svgCheck(b,detailAObjectsLayer,DETAIL_A_SCALE);
   const slots=b.storedSupplyIds.map((id,i)=>getStoredSlotOffset(i,n,b.radius,suppliesState[i].radius));
   for(let i=0;i<slots.length;i++)for(let j=0;j<i;j++)check(Math.hypot(slots[i].dx-slots[j].dx,slots[i].dy-slots[j].dy)+1e-8>=slots[i].drawRadius+slots[j].drawRadius,`overlap ${n}`);
   check(suppliesState.every((s,i)=>s.radius===radii[i]),'physical radius changed');
 }
 b.storedSupplyIds=ids.slice(0,15);f.storedSupplyIds=ids.slice(15);renderFieldObjects();
 const report=computeCurrentScoreReport(), credit=frontLiftCredits('red');
 b.x+=18;b.y+=6;renderFieldObjects();svgCheck(b,basketsLayer.parentNode,1);svgCheck(f,basketsLayer.parentNode,1);
 const snap=captureBoardSnapshot();
 // Deliberately bad historical stored coordinates must not affect replay/video.
 for(const s of snap.suppliesState){s.x=-999;s.y=-999;}
 const cv=document.createElement('canvas');cv.width=1280;cv.height=960;const ctx=cv.getContext('2d');const arcs=[];const orig=ctx.arc.bind(ctx);ctx.arc=(x,y,r,...args)=>{arcs.push({x,y,r});return orig(x,y,r,...args)};
 cleanFieldPaint(ctx,{board:snap,score:{red:0,blue:0},time:0});
 for(const basket of [b,f])for(const [i,id] of basket.storedSupplyIds.entries()){
   const s=suppliesState.find(s=>s.id===id), slot=getStoredSlotOffset(i,basket.storedSupplyIds.length,basket.radius,s.radius);
   check(arcs.some(a=>Math.abs(a.x-basket.x-slot.dx)<1e-8&&Math.abs(a.y-basket.y-slot.dy)<1e-8&&Math.abs(a.r-slot.drawRadius)<1e-8),'missing video ball '+id);
 }
 check(credit===frontLiftCredits('red')&&report.red.total===computeCurrentScoreReport().red.total,'score/credit changed');
 applyBoardSnapshot(snap,true);const restored=basketsState[0];svgCheck(restored,basketsLayer.parentNode,1);check(suppliesState.every((s,i)=>s.radius===radii[i]),'restored physical radius');
 // Removing a ball restores its ordinary rendered radius.
 const removed=suppliesState[0];removeSupplyFromAllBaskets(removed.id);renderFieldObjects();check(+suppliesLayer.querySelector(`[data-id="${removed.id}"] circle`).getAttribute('r')===removed.radius,'free ball size');
 return {count:ids.length,canvasArcs:arcs.length,credit};
};''')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox']);p=b.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.route('https://**/*',lambda r:r.abort());p.set_content(s,wait_until='load');p.locator('#autoWelcomeStart').click();print('PASS:',p.evaluate('__storedTest()'));assert not errors,errors;b.close()
