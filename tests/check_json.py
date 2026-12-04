"""File download/upload integration; uses Chromium and temporary instrumentation only."""
import json, os, shutil, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
s=(ROOT/'docs/index.html').read_text();needle='      autoInitWelcome();'
assert needle in s
s=s.replace(needle,needle+'''
window.__j={board:()=>captureBoardSnapshot(),store:()=>deepClone(projectsStore),log:()=>deepClone(autoState.log),events:()=>deepClone(autoState.events),state:()=>({replay:autoState.replay,running:autoState.running}),
config:()=>{spawnRobot('red');const r=getSelectedRobot();r.widthMm=537;r.name='試作機 <&> 日本語';r.holders[0].id='holder-98';r.frontHolders[0].id='fholder-99';r.releasers[0].id='releaser-97';r.id='robot-99';selectedRobotId=r.id;matchState.redFouls=2;commentsState.push({id:'test',text:'日本語 <&>',timestamp:'test'});saveActiveProjectState();},
spawn:()=>{spawnRobot('red');return deepClone(getSelectedRobot())},
record:()=>{autoState.robotId=robots[0].id;autoState.elapsed=0;autoState.log=[];autoState.events=[];autoRecord(true);autoEvent('日本語ログ');autoState.elapsed=1;robots[0].x+=20;autoRecord(true);},
add:()=>addNewProjectAndStartFresh(),switchTo:id=>switchToProject(id),live:()=>robots[0].x};''')
with tempfile.TemporaryDirectory() as td, sync_playwright() as pw:
    td=Path(td);source=td/'test.html';source.write_text(s)
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox']);ctx=b.new_context(accept_downloads=True,viewport={'width':1440,'height':1000});ctx.route('https://**/*',lambda r:r.abort());p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    def boot():
        p.set_content(s,wait_until='load');p.locator('#autoWelcomeStart').evaluate('(e)=>e.click()')
    def download(id):
        with p.expect_download() as event:p.locator('#'+id).evaluate('(e)=>e.click()')
        d=event.value;assert not d.failure(),d.failure();path=td/d.suggested_filename;d.save_as(path);return path
    def load(path,id='projectJsonFileInput'):
        p.locator('#'+id).set_input_files(str(path));p.wait_for_timeout(250)
    boot();p.evaluate('__j.config()');first=p.evaluate('__j.store().activeProjectId');p.evaluate('__j.add()');p.evaluate('(id)=>__j.switchTo(id)',first)
    expected=p.evaluate('__j.store()');path=download('saveProjectDataBtn');data=json.loads(path.read_text());assert path.suffix=='.json' and data['format']=='harurobo-project';assert len(data['projectsStore']['projects'])==2
    p.evaluate('__j.add()');load(path);after=p.evaluate('__j.store()');assert after==data['projectsStore'],(after['activeProjectId'],data['projectsStore']['activeProjectId']);assert p.evaluate('__j.board().robots.find(r=>r.id==="robot-99").widthMm')==537
    # Restart with a clean context; imported high IDs cannot collide with newly spawned robot/holders.
    p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));boot();load(path);r=p.evaluate('__j.spawn()');assert int(r['id'].split('-')[-1])>99 and int(r['holders'][0]['id'].split('-')[-1])>98 and int(r['frontHolders'][0]['id'].split('-')[-1])>99,r
    print('PASS: actual project JSON download/upload, two projects, Japanese and special characters, robot/holder IDs')
    # HTML export is still a standalone application, even with special characters in JSON.
    html=download('saveProjectJsonBtn');assert html.suffix=='.html';p2=ctx.new_page();p2.on('pageerror',lambda e:errors.append(str(e)));p2.set_content(html.read_text(),wait_until='load');assert p2.evaluate('__j.board().robots.some(r=>r.name==="試作機 <&> 日本語")');p2.close();print('PASS: standalone HTML export/reopen')
    p.evaluate('__j.record()');log=download('autoExport');ld=json.loads(log.read_text());assert ld['format']=='harurobo-replay' and len(ld['frames'])==2 and ld['events'][0]['text']=='日本語ログ'
    live=p.evaluate('__j.board()');p.locator('#autoStop').evaluate('(e)=>e.click()');load(log,'autoImportInput');assert p.evaluate('__j.state().replay');assert p.evaluate('__j.live()')==ld['frames'][0]['board']['robots'][0]['x'];p.locator('#autoReplayRange').evaluate('(e)=>{e.value=1;e.dispatchEvent(new Event("input"))}');assert p.evaluate('__j.live()')==ld['frames'][1]['board']['robots'][0]['x'];assert p.evaluate('__j.board()')==live;p.locator('#autoReplayExit').evaluate('(e)=>e.click()');assert p.evaluate('__j.board()')==live
    old=td/'old.json';old.write_text(json.dumps({k:v for k,v in ld.items() if k in ['version','frames','events']},ensure_ascii=False));load(old);assert p.evaluate('__j.state().replay');p.locator('#autoReplayExit').evaluate('(e)=>e.click()');assert p.evaluate('__j.board()')==live
    print('PASS: actual replay download, dedicated and legacy generic import, scrub and restore live board')
    corrupt=td/'bad.json';corrupt.write_text('{"frames":[{"time":0}]}');before=p.evaluate('__j.board()');beforelog=p.evaluate('__j.log()');load(corrupt);assert p.evaluate('__j.board()')==before and p.evaluate('__j.log()')==beforelog;assert '読込できません' in p.locator('#toastMsg').inner_text()
    corrupt.write_text('{"projectsStore":{"projects":[{"id":"x","name":"bad","boardSnapshot":{}}]}}');load(corrupt);assert p.evaluate('__j.board()')==before and p.evaluate('__j.log()')==beforelog
    print('PASS: malformed JSON does not overwrite board or replay log')
    assert not errors,errors;b.close()
