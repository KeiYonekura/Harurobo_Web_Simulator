"""Browser regression: reset keeps robot design, clears only match state."""
import os, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
s = (root/'docs/index.html').read_text(encoding='utf-8')
needle = '      autoInitWelcome();'
assert needle in s
s = s.replace(needle, needle + '''
window.__resetTest = {
 board:()=>captureBoardSnapshot(), initial:()=>getInitialObjects(), centers:()=>({red:RED_START_CENTER,blue:BLUE_START_CENTER}),
 ids:()=>[robotSeq,holderSeq,releaserSeq,frontHolderSeq],
 configure:()=>{
 spawnRobot('red');
 const r=getSelectedRobot();
 Object.assign(r,{name:'試作機A',team:'emerald',widthMm:530,lengthMm:410,shape:'round',armReachMm:100,maxSpeedMm:2300,maxAccelMm:4200,brakePowerMm:6200,frictionMu:.44,massKg:8.7,showDims:false,showTurnCircle:false,x:850,y:330,angle:37,vxMm:12,vyMm:23,omegaDeg:45,isBraking:true,carriedFrontId:'front-1'});
 r.holders=[{id:'test-h1',offsetXMm:111,offsetYMm:-23,diameterMm:140,heldSupplyId:'supply-red-1'},{id:'test-h2',offsetXMm:150,offsetYMm:35,diameterMm:150,heldSupplyId:null}];
 r.releasers=[{id:'test-r1',offsetXMm:90,offsetYMm:60,diameterMm:190}];
 r.frontHolders=[{id:'test-f1',offsetXMm:310,offsetYMm:25,diameterMm:310,heldFrontId:'front-1'}];
 robots.find(a=>a.id==='robot-2').visible=false;
 basketsState[0].storedSupplyIds=['supply-red-2'];
 suppliesState[2].strategyReservedBy='blue';
 basketsState[3].strategyHeldBy='blue';
 Object.assign(matchState,{redTouchedSupply:true,redFouls:2,blueFrontLifts:3,timerRemainingSec:30,timerElapsedSec:150,timerRunning:false});
 autoState.path=[{x:810,y:300}];autoState.goal={x:810,y:300};autoState.trace=[{x:810,y:300}];autoState.log=[{time:0}];autoDraw();
 syncInspectorUI();renderRobots();updateScoreboard();updateTimerUI();
 },
 auto:()=>({path:autoState.path,goal:autoState.goal,trace:autoState.trace,log:autoState.log,running:autoState.running}),
 deleteAll:()=>{robots=[];selectedRobotId=null;syncInspectorUI();renderRobots()},
};''')
with sync_playwright() as p:
    exe=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
    b=p.chromium.launch(**({'executable_path':exe} if exe else {}),headless=True,args=['--no-sandbox'])
    page=b.new_page(viewport={'width':1440,'height':1000}); errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://**/*',lambda route:route.abort());page.set_content(s,wait_until='load')
    page.locator('#autoWelcomeStart').click()
    page.evaluate('()=>__resetTest.configure()')
    before=page.evaluate('()=>__resetTest.board()'); ids=page.evaluate('()=>__resetTest.ids()')
    def design(r):
        r=dict(r)
        for k in ['x','y','angle','vxMm','vyMm','omegaDeg','isBraking','carriedFrontId']:r.pop(k,None)
        for h in r.get('holders',[]):h.pop('heldSupplyId',None)
        for h in r.get('frontHolders',[]):h.pop('heldFrontId',None)
        return r
    import copy
    expected=[design(copy.deepcopy(r)) for r in before['robots']]
    for button in ['resetObjectsBtn','focusResetBtn','resetObjectsBtn']:
        page.locator('#'+button).evaluate('(el)=>el.click()')
        after=page.evaluate('()=>__resetTest.board()'); initial=page.evaluate('()=>__resetTest.initial()')
        assert [design(copy.deepcopy(r)) for r in after['robots']]==expected
        assert before['selectedRobotId']==after['selectedRobotId']; assert page.evaluate('()=>__resetTest.ids()')==ids
        assert after['basketsState']==initial['baskets']; assert after['suppliesState']==initial['supplies']
        centers=page.evaluate('()=>__resetTest.centers()')
        for r in after['robots']:
            assert r['x']==centers[r['startSide']]['x'] and r['angle']==(0 if r['startSide']=='red' else 180)
            assert all(r[k]==0 for k in ['vxMm','vyMm','omegaDeg']) and not r['isBraking'] and not r['carriedFrontId']
            assert not any(h.get('heldSupplyId') for h in r['holders']) and not any(h.get('heldFrontId') for h in r['frontHolders'])
        m=after['matchState'];assert m['timerRemainingSec']==180 and m['timerElapsedSec']==0 and not m['timerRunning'] and not m['redTouchedSupply'] and m['redFouls']==0 and m['blueFrontLifts']==0
        assert page.evaluate('()=>__resetTest.auto()')=={'path':[],'goal':None,'trace':[],'log':[],'running':False}
    print('PASS: normal/focus/repeated reset retains all robot designs, IDs, visibility, selection; clears match, objects and route state')
    page.evaluate('()=>__resetTest.deleteAll()');page.locator('#resetObjectsBtn').evaluate('(el)=>el.click()');assert page.evaluate('()=>__resetTest.board().robots')==[]
    assert not errors,errors
    print('PASS: deleted robots not recreated, including empty board; no JS errors')
    b.close()
