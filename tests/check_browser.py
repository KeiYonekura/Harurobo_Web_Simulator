"""v14.6: Chromium integration, keyboard enemy model, crop, retreat, collision, replay.
External CDN blocked; tests use a temporary hook not included in the delivered HTML.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, shutil
ROOT=Path(__file__).resolve().parents[1]
s=(ROOT/'docs/index.html').read_text();needle='      autoInitWelcome();'
s=s.replace(needle,needle+'''\nwindow.__t={autoState,autoRobot,autoTick,autoPlanNext,autoWorld,autoBandLocked,autoSupplyContact,autoChassisContact,autoEscapePlan,autoOverlapBand,autoOther,autoDraw,autoStop,report:()=>computeCurrentScoreReport(),board:()=>captureBoardSnapshot(),baskets:()=>basketsState,supplies:()=>suppliesState,robots:()=>robots,keys:enemyKeys,bands:TRENCH_BANDS,frontLiftCredits,pickupContact,autoApplyTask,pickupRadius,getLocalCircleWorldPos,match:()=>matchState};''')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox']);p=b.new_page(viewport={'width':1440,'height':1000});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.route('https://**/*',lambda r:r.abort());p.set_content(s,wait_until='load');el=lambda id:p.locator('#'+id)
    js=p.evaluate
    el('autoWelcomeStart').click();el('toggleRedDetailBtn').evaluate('(e)=>e.click()');el('toggleBlueDetailBtn').evaluate('(e)=>e.click()');el('autoOpen').click();el('autoCount').evaluate('(e)=>e.closest("details").open=true');el('autoCount').uncheck();el('autoStart').click();assert js('__t.autoState.running'),el('autoStatus').inner_text()
    assert el('cadSvg').get_attribute('viewBox')=='550 70 512 700';assert p.locator('#robots-layer [data-id="robot-2"]').count()==0
    assert js('__t.robots()[1].visible') is True
    # No implicit credit, one K press = one camp ball, key repeat must not add a second.
    assert js('__t.frontLiftCredits("blue")')==0
    p.keyboard.down('1');p.keyboard.press('f');assert not js('__t.autoBandLocked(1,"red")');assert js('__t.report().blue.hzFronts')==0;p.keyboard.up('1')
    p.keyboard.down('k');p.keyboard.down('k');p.keyboard.up('k');assert js('__t.frontLiftCredits("blue")')==1
    p.keyboard.down('1');p.keyboard.down('f');assert js('__t.baskets().find(b=>b.id==="front-1").strategyHeldBy')=='blue';assert js('__t.autoBandLocked(1,"red")');assert js('__t.frontLiftCredits("blue")')==0
    p.keyboard.up('f');assert not js('__t.autoBandLocked(1,"red")');assert js('__t.report().blue.hzFronts')==1;assert js('__t.report().blue.d')==0;p.keyboard.up('1');assert js('__t.report().blue.d')==5;assert not js('__t.autoBandLocked(1,"red")')
    p.keyboard.down('2');p.keyboard.press('f');assert not js('__t.autoBandLocked(2,"red")');p.keyboard.up('2')
    p.keyboard.press('k');p.keyboard.down('2');p.keyboard.down('f');assert not js('__t.autoBandLocked(1,"red")');assert js('__t.autoBandLocked(2,"red")');p.keyboard.up('f');assert not js('__t.autoBandLocked(2,"red")');p.keyboard.up('2');assert js('__t.report().blue.d')==10;assert js('__t.frontLiftCredits("blue")')==0
    print('PASS: K credit, no implicit deposit, repeat ignored, F release unlocks immediately, digit release scores')
    result=js('''()=>{for(let i=0;i<1100&&__t.autoState.running;i++)__t.autoTick(.05);const s=__t.report();return {red:s.red,blue:s.blue,status:document.getElementById('autoStatus').textContent}}''')
    print('strategy result:', result['red']['total'], 'vs',result['blue']['total'], result['status'])
    assert result['red']['hzFronts']>=1,result
    if js('__t.autoState.running'):el('autoStop').click()
    assert el('cadSvg').get_attribute('viewBox')=='475 36 815 812';assert p.locator('#robots-layer [data-id="robot-2"]').count()==1
    before=js('__t.board()');el('autoReplayRange').evaluate('(e)=>{e.value=0;e.dispatchEvent(new Event("input"))}');assert 'リプレイ' in el('autoStatus').inner_text();el('autoReplayExit').evaluate('(e)=>e.closest("details").open=true');el('autoReplayExit').click();after=js('__t.board()');assert before['basketsState']==after['basketsState'];assert before['suppliesState']==after['suppliesState'];print('PASS: replay and restore')
    el('resetObjectsBtn').click();assert not js('__t.autoBandLocked(2,"red")');el('autoStart').click();
    # Put friendly in trench 1, before an enemy takes the front. The automatic plan must evacuate.
    js('''()=>{const r=__t.autoRobot();r.x=820;r.y=132.72;r.holders.forEach(h=>h.heldSupplyId=null);__t.autoPlanNext()}''')
    p.keyboard.press('k');p.keyboard.down('1');p.keyboard.down('f');assert js('__t.autoState.task.kind')=='evacuate',el('autoStatus').inner_text();assert js('__t.autoBandLocked(1,"red")')
    js('''()=>{for(let i=0;i<60&&__t.autoState.task?.kind==='evacuate';i++)__t.autoTick(.05)}''');assert not js('__t.autoOverlapBand(__t.autoRobot(),__t.bands[0])');p.keyboard.up('f');p.keyboard.up('1');print('PASS: priority retreat from occupied trench')
    # Pause stops time but keyboard must not move allies. Test F repeat does not duplicate supply.
    el('autoPause').click();before=js('__t.autoRobot().x');p.keyboard.press('d');assert js('__t.autoRobot().x')==before;el('autoStop').click();el('resetObjectsBtn').click()
    el('autoRobot').select_option('robot-2');el('autoStart').click();assert el('cadSvg').get_attribute('viewBox')=='744 70 512 700';assert p.locator('#robots-layer [data-id="robot-1"]').count()==0
    p.keyboard.press('k');p.keyboard.down('4');p.keyboard.down('f');p.keyboard.up('f');p.keyboard.up('4');assert js('__t.report().red.hzFronts')==1;assert js('__t.report().red.d')==5;print('PASS: blue crop and symmetric key control')
    el('autoStop').click();el('resetObjectsBtn').click();
    result=js('''()=>{const r=__t.robots()[0],s=__t.supplies().find(s=>s.team==='red');r.x=650;r.y=320;r.angle=0;s.x=682;s.y=320;const old=s.x;const hit=__t.autoSupplyContact(r,{kind:'route'},1000,0);return {old,x:s.x,vx:s.vxMm,hit,overlap:__t.autoChassisContact(r,s)}}''');assert result['x']>result['old'] and result['vx']>0 and result['overlap'] is None,result;print('PASS: supply contact displacement and velocity')
    el('resetObjectsBtn').click();el('autoRobot').select_option('robot-1');el('autoMode').select_option('route');el('autoRouteFields').evaluate('(e)=>e.open=true');el('autoX').fill('1400');el('autoY').fill('5700');el('autoStart').click();result=js('''()=>{for(let i=0;i<300&&__t.autoState.running;i++)__t.autoTick(.05);return {x:__t.autoRobot().x,status:document.getElementById('autoStatus').textContent}}''');assert '到達' in result['status'],result;print('PASS: direct coordinate travel')
    el('resetObjectsBtn').click()
    # Geometric threshold: 0.01 SVG unit beyond actual contact fails; exact tangent succeeds.
    result=js('''()=>{const t=__t,r=t.robots()[0],h=r.holders[0],s=t.supplies().find(s=>s.team===r.team),f=t.baskets().find(b=>b.type==='front'),fh=r.frontHolders[0];const test=(slot,o)=>{const c=t.getLocalCircleWorldPos(r,slot),d=t.pickupRadius(slot,o);o.x=c.x+d+.01;o.y=c.y;const outside=t.pickupContact(r,slot,o);o.x=c.x+d;return [outside,t.pickupContact(r,slot,o)]};const supply=test(h,s),front=test(fh,f);return {supply,front}}''');assert result=={'supply':[False,True],'front':[False,True]},result;print('PASS: strict supply/front circle boundary')
    # Actual acquisition guards (not just the geometry helper).
    result=js('''()=>{const t=__t,r=t.robots()[0],h=r.holders[0],s=t.supplies().find(s=>s.team===r.team),f=t.baskets().find(b=>b.type==='front'),fh=r.frontHolders[0],camp=t.baskets().find(b=>b.type==='camp'&&b.team===r.team);const put=(slot,o,extra)=>{const c=t.getLocalCircleWorldPos(r,slot);o.x=c.x+t.pickupRadius(slot,o)+extra;o.y=c.y};const pickup={kind:'pickup',id:s.id,slot:h.id};put(h,s,.01);const pickupOutside=t.autoApplyTask(r,pickup);put(h,s,-.01);const pickupInside=t.autoApplyTask(r,pickup);h.heldSupplyId=null;const lift={kind:'lift',id:f.id,slot:fh.id};put(fh,f,-.01);const noCredit=t.autoApplyTask(r,lift);camp.storedSupplyIds.push(s.id);put(fh,f,.01);const liftOutside=t.autoApplyTask(r,lift);put(fh,f,-.01);const liftInside=t.autoApplyTask(r,lift);return {pickupOutside,pickupInside,noCredit,liftOutside,liftInside,credits:t.frontLiftCredits(r.team),used:t.match()[r.team+'FrontLifts']}}''');assert result=={'pickupOutside':False,'pickupInside':True,'noCredit':False,'liftOutside':False,'liftInside':True,'credits':0,'used':1},result;print('PASS: actual acquisition refuses outside contact and insufficient quota')
    assert not errors,errors;b.close()
