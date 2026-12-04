"""Actual robot-only file round-trip, controls and simplified SVG guides."""
import json, shutil, tempfile, os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
s=(root/'docs/index.html').read_text().replace('      autoInitWelcome();','''      autoInitWelcome();
window.__profile={board:()=>captureBoardSnapshot(),robots:()=>robots,select:id=>{selectedRobotId=id;syncInspectorUI();renderRobots();},setup:()=>{const r=robots[0];Object.assign(r,{name:'試作機 A',widthMm:537,lengthMm:580,maxSpeedMm:4200,pickupSec:.45,releaseSec:.7,showTurnCircle:false});r.holders[0].offsetXMm=-420;r.holders.push({id:'test-holder',offsetXMm:100,offsetYMm:350,diameterMm:130,heldSupplyId:null});matchState.redFouls=2;autoState.events=[{time:1,text:'保持するログ'}];saveActiveProjectState();syncInspectorUI();renderRobots();},setControlMode,keys:()=>[...pressedDriveKeys],renderRobots,spawnRobot,applyRobotProfile,buildRobotProfile,events:()=>autoState.events,guide:()=>{robots[0].showTurnCircle=true;renderRobots();},held:()=>{robots[1].holders[0].heldSupplyId=suppliesState[0].id;},clear:()=>{robots[1].holders[0].heldSupplyId=null;},removeBlue:()=>{robots=robots.filter(r=>r.team!=='blue');syncInspectorUI();renderRobots();}};''')
if os.getenv('HARU_TEST_CSS'):s=s.replace('<script src="https://cdn.tailwindcss.com"></script>','<style>'+Path(os.environ['HARU_TEST_CSS']).read_text()+'</style>')
with tempfile.TemporaryDirectory() as td,sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox']);p=b.new_page(viewport={'width':1440,'height':900},accept_downloads=True);p.set_default_timeout(4000);p.route('https://**/*',lambda r:r.abort());errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(s,wait_until='load');el=lambda id:p.locator('#'+id);el('autoWelcomeStart').click();p.evaluate('__profile.setup()');
 assert p.locator('.robot-selected-ring,.robot-turn-guide').count()==0
 assert p.locator('[data-id^="robot-"] [stroke-dasharray]').count()==0
 el('toggleRobotGuidesBtn').evaluate('(e)=>e.click()')
 for cl in ['robot-holder-circle','robot-release-circle','robot-front-circle']:assert p.locator('.'+cl).count()>0
 p.evaluate('__profile.guide()');assert p.locator('.robot-turn-guide').count()>0
 p.evaluate('__profile.setControlMode(true);__profile.renderRobots()');assert p.locator('.robot-turn-guide').count()==0
 a=p.evaluate('__profile.robots()[0].angle');p.keyboard.down('e');p.wait_for_timeout(350);assert 'e' in p.evaluate('__profile.keys()');p.keyboard.up('e');a2=p.evaluate('__profile.robots()[0].angle');assert a2>a,(a,a2);p.wait_for_timeout(500);p.keyboard.down('r');assert 'r' not in p.evaluate('__profile.keys()');p.keyboard.up('r');p.keyboard.down('q');assert 'q' in p.evaluate('__profile.keys()');p.keyboard.up('q');p.evaluate('__profile.setControlMode(false)');print('PASS: E right rotation, Q left key, R not a drive key; simplified guides')
 def open_file_menu():
  p.locator('#compactHeader summary').filter(has_text='ファイル').first.click()
 open_file_menu();el('saveRobotProfileBtn').click();assert el('robotProfileDialog').is_visible();el('robotProfileTeam').select_option('red');
 with p.expect_download() as ev:el('robotProfileApply').click()
 path=Path(td)/ev.value.suggested_filename;ev.value.save_as(path);data=json.loads(path.read_text());assert data['format']=='harurobo-robot-profile' and data['team']=='red';settings=data['settings'];assert settings['widthMm']==537 and settings['maxSpeedMm']==4200 and len(settings['holders'])==2 and settings['pickupSec']==.45
 assert not {'id','x','y','angle','team','vxMm','carriedFrontId'}&settings.keys();assert all('id' not in h and 'heldSupplyId' not in h for h in settings['holders']);assert 'board' not in data
 before=p.evaluate('__profile.board()');blue=next(r for r in before['robots'] if r['team']=='blue');red=next(r for r in before['robots'] if r['team']=='red');events=p.evaluate('__profile.events()');el('robotProfileInput').set_input_files(str(path));el('robotProfileDialog').wait_for(state='visible');el('robotProfileTeam').select_option('blue');el('robotProfileApply').click();assert not el('robotProfileDialog').is_visible(),el('robotProfileError').inner_text();after=p.evaluate('__profile.board()');rb=next(r for r in after['robots'] if r['team']=='blue');rr=next(r for r in after['robots'] if r['team']=='red');assert rr==red
 for k in ['id','team','x','y','angle','startSide']:assert rb[k]==blue[k],k
 assert rb['holders'][0]['id']==blue['holders'][0]['id'] and rb['holders'][1]['id']!=red['holders'][1]['id'];assert rb['widthMm']==537 and rb['pickupSec']==.45 and len(rb['holders'])==2 and rb['name']=='試作機 A'
 for k in ['basketsState','suppliesState','matchState','scoreConfig','wallConfig']:assert before[k]==after[k],k
 assert p.evaluate('__profile.events()')==events
 print('PASS: actual robot JSON download/import, cross-team apply, settings and IDs, board and scores preserved')
 el('projectJsonFileInput').set_input_files(str(path));el('robotProfileDialog').wait_for(state='visible');el('robotProfileTeam').select_option('blue');p.evaluate('__profile.held()');el('robotProfileApply').click();assert el('robotProfileDialog').is_visible() and '保持物' in el('robotProfileError').inner_text();p.evaluate('__profile.clear()');el('robotProfileDialog').evaluate('(e)=>e.close()');
 bad=Path(td)/'bad.json';bad.write_text(json.dumps({**data,'settings':{**settings,'widthMm':-1}}));before=p.evaluate('__profile.board()');el('robotProfileInput').set_input_files(str(bad));p.wait_for_timeout(100);assert not el('robotProfileDialog').is_visible() and p.evaluate('__profile.board()')==before
 p.evaluate('__profile.removeBlue()');el('robotProfileInput').set_input_files(str(path));el('robotProfileDialog').wait_for(state='visible');el('robotProfileTeam').select_option('blue');el('robotProfileApply').click();assert not el('robotProfileDialog').is_visible(),el('robotProfileError').inner_text();assert p.evaluate('__profile.robots().filter(r=>r.team==="blue").length')==1
 print('PASS: generic import, rejects held items and invalid files, adds missing team')
 assert not errors,errors;b.close()
