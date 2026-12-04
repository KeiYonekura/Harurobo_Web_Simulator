"""Friendly queue: command-only execution with physics, score log, supply numbers and persistence."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil,os
s=(Path(__file__).resolve().parents[1]/'docs/index.html').read_text()
if os.getenv('HARU_TEST_CSS'):
    s=s.replace('<script src="https://cdn.tailwindcss.com"></script>','<style>'+Path(os.environ['HARU_TEST_CSS']).read_text()+'</style>')
s=s.replace('      autoInitWelcome();','''      autoInitWelcome(); window.__a={allySchedule,autoState,autoTick,autoStop,autoRobot,report:()=>computeCurrentScoreReport(),match:()=>matchState,payload:buildProjectPayload,importProjectData,baskets:()=>basketsState,history:()=>scoreHistory,importReplayData,board:captureBoardSnapshot};''')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox']);p=b.new_page(viewport={'width':1440,'height':1000});p.route('https://**/*',lambda r:r.abort());errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(s,wait_until='load');el=lambda id:p.locator('#'+id);js=p.evaluate; click=lambda id:el(id).evaluate('(e)=>e.click()')
    click('autoWelcomeStart');click('toggleSupplyNumbersBtn');assert p.locator('#supplies-layer .supply-number').count()==30;click('toggleSupplyNumbersBtn');assert p.locator('.supply-number').count()==0
    click('autoOpen');el('autoCount').evaluate('(e)=>e.closest("details").open=true');el('autoCount').uncheck();el('allySchedulePanel').evaluate('(e)=>e.open=true');el('allyScheduleEnabled').check()
    def add(kind,start,duration,front=1,supply=0):
        click('allyScheduleAdd');row=p.locator('#allyScheduleList details').last
        for key,val in [('type',kind),('duration',duration),('front',front),('supply',supply),('start',start)]:
            row.locator('[data-field='+key+']').evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("change"))}',str(val))
    add('deposit',35,8,1,5);add('camp',2,10,1,8);add('move',14,15,1)
    assert js('__a.allySchedule.rows.map(a=>a.start)')==[2,14,35]
    payload=js('__a.payload()');assert len(payload['projectsStore']['projects'][0]['allySchedule']['rows'])==3
    click('addProjectBtn');assert js('__a.allySchedule.rows.length')==0
    js('(x)=>__a.importProjectData(x)',payload);assert js('__a.allySchedule.rows.map(a=>a.start)')==[2,14,35]
    click('autoStart');assert js('__a.autoState.running'),el('autoStatus').inner_text()
    result=js('''()=>{let q=__a;const until=t=>{while(q.autoState.elapsed<t&&q.autoState.running)q.autoTick(.02)};const r=q.autoRobot(),start={x:r.x,y:r.y};until(1.5);const waited=Math.hypot(r.x-start.x,r.y-start.y)<1e-7;until(65);return {waited,elapsed:q.autoState.elapsed,status:[...q.allySchedule.status.values()],camp:q.baskets().find(b=>b.id==='camp-red').storedSupplyIds,front:q.baskets().find(b=>b.id==='front-1').storedSupplyIds,score:q.report().red.total,lifts:q.match().redFrontLifts,history:q.history(),task:q.autoState.task?.label}}''')
    print(result,flush=True);assert result['waited'];assert [v['state'] for v in result['status']]==['done']*3,result;assert result['camp']==['supply-red-8'] and result['front']==['supply-red-5'] and result['lifts']==1,result;assert result['score']==35 and len(result['history'])>=4,result
    click('autoStop');click('scoreHistoryOpen');assert el('scoreHistoryDialog').is_visible();assert el('scoreHistoryRows').locator('tr').count()>=4;assert el('scoreHistoryGraph').locator('path').count()==2
    with p.expect_download() as d:click('scoreHistoryCsv')
    assert d.value.suggested_filename.endswith('.csv') and not d.value.failure();el('scoreHistoryDialog').locator('button').last.click()
    # Replay-import reconstructs score changes; no running physics needed.
    js('''()=>{const q=__a,board=q.board();q.importReplayData({robotId:board.robots[0].id,frames:[{time:0,score:{red:0,blue:0},board},{time:2,score:{red:5,blue:0},board},{time:3,score:{red:5,blue:20},board}]})}''');assert js('__a.history().map(a=>a.blue)')==[0,0,20];click('autoReplayExit');click('resetObjectsBtn');assert js('__a.allySchedule.rows.length')==3 and js('__a.history().length')==0
    assert not errors,errors;b.close();print('PASS: exact commands, schedule timing, score graph and CSV, project restoration, replay, supply numbering')
