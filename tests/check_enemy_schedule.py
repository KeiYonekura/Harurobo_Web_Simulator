"""v15 UI + schedule simulation clock, failure, project roundtrip."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil,json,os
s=(Path(__file__).resolve().parents[1]/'docs/index.html').read_text()
if os.getenv('HARU_TEST_CSS'):
    s=s.replace('<script src="https://cdn.tailwindcss.com"></script>','<style>'+Path(os.environ['HARU_TEST_CSS']).read_text()+'</style>')
s=s.replace('      autoInitWelcome();','''      autoInitWelcome(); window.__q={enemySchedule,autoState,autoTick,autoStop,autoRobot,autoBandLocked,frontLiftCredits,report:()=>computeCurrentScoreReport(),match:()=>matchState,payload:buildProjectPayload,importProjectData,board:()=>captureBoardSnapshot(),baskets:()=>basketsState};''')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox']); p=b.new_page(viewport={'width':1440,'height':1000}); p.route('https://**/*',lambda r:r.abort()); errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(s,wait_until='load'); el=lambda id:p.locator('#'+id); js=p.evaluate
    el('autoWelcomeStart').click();assert el('dimensions-layer').evaluate('(e)=>getComputedStyle(e).display')=='none';assert el('toggleDimText').text_content()=='寸法線: OFF'
    help_menu=p.locator('#compactActions details').filter(has=p.locator('summary',has_text='ヘルプ'));help_menu.locator('summary').click();assert help_menu.locator('a.help-link').count()==2; assert help_menu.locator('a.help-link').first.get_attribute('href').endswith('Rule_2.00.pdf');el('autoCodeHelpOpen').click();assert el('autoCodeHelp').is_visible();el('autoCodeHelp').locator('button').click();help_menu.locator('summary').click();el('autoHelpOpen').click();assert el('autoHelp').locator('section').count()==6;el('autoHelp').locator('button').click()
    el('autoOpen').click();el('autoCount').evaluate('(e)=>e.closest("details").open=true');el('autoCount').uncheck();assert el('enemySchedulePanel').is_visible();el('enemySchedulePanel').evaluate('(e)=>e.open=true')
    def add():
        el('enemyScheduleAdd').click();return p.locator('#enemyScheduleList details').last
    def setfield(row,key,value):
        loc=row.locator('[data-field='+key+']'); loc.evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("change"))}',str(value))
    # Build out of order; stable sorted display.
    add();row=p.locator('[data-id="queue-0"]');setfield(row,'type','deposit');setfield(row,'front',1);setfield(row,'start',5);setfield(row,'duration',1)
    add();row=p.locator('[data-id="queue-1"]');setfield(row,'start',0);setfield(row,'duration',1)
    add();row=p.locator('[data-id="queue-2"]');setfield(row,'type','move');setfield(row,'front',1);setfield(row,'start',2);setfield(row,'duration',2)
    assert js('__q.enemySchedule.rows.map(a=>a.start)')==[0,2,5]
    # A fourth conflicting entry must stop before starting.
    add();row=p.locator('[data-id="queue-3"]');setfield(row,'start',3);el('autoStart').click();assert not js('__q.autoState.running');assert '重複' in el('autoStatus').inner_text();row.locator('button').click()
    # Preserve schedule in exported project, verify project separation and import.
    payload=js('__q.payload()');assert len(payload['projectsStore']['projects'][0]['enemySchedule']['rows'])==3
    el('addProjectBtn').click();assert js('__q.enemySchedule.rows.length')==0
    js('(x)=>__q.importProjectData(x)',payload);assert js('__q.enemySchedule.rows.map(a=>a.start)')==[0,2,5]
    el('autoStart').click();assert js('__q.autoState.running'),el('autoStatus').inner_text()
    # deterministic tick, no browser frame interleaving within evaluate
    result=js('''()=>{const q=__q;const until=t=>{while(q.autoState.elapsed<t&&q.autoState.running)q.autoTick(.02)};until(1.2);const credit=q.frontLiftCredits('blue');until(2.3);const lock=q.autoBandLocked(1,'red');const used=q.frontLiftCredits('blue');until(4.2);const unlocked=!q.autoBandLocked(1,'red');const placed=q.report().blue.hzFronts;until(6.2);return {credit,lock,used,unlocked,placed,score:q.report().blue.d,status:[...q.enemySchedule.status.values()].map(x=>x.state)}}''')
    print(result);assert result=={'credit':1,'lock':True,'used':0,'unlocked':True,'placed':1,'score':5,'status':['done','done','done']},result
    # Manual keys are ignored in schedule mode; reset retains plan, clears results.
    p.keyboard.press('k');assert js('__q.frontLiftCredits("blue")')==0
    el('autoPause').click();elapsed=js('__q.autoState.elapsed');p.wait_for_timeout(200);assert js('__q.autoState.elapsed')==elapsed
    el('autoStop').click();el('resetObjectsBtn').click();assert js('__q.enemySchedule.rows.length')==3;assert js('__q.enemySchedule.status.size')==0
    el('enemyScheduleEnabled').uncheck();el('autoStart').click();p.keyboard.press('k');assert js('__q.frontLiftCredits("blue")')==1;el('autoStop').click()
    assert not errors,errors;b.close();print('PASS: default dimensions, help, queue sort/validation/clock/credits/lock/unlock/deposit, pause, project save/import, manual mode')
