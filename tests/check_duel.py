"""Both physical controllers, independent command queues, traces and shared rule checks."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
s=(Path(__file__).resolve().parents[1]/'docs/index.html').read_text()
s=s.replace('      autoInitWelcome();','''      autoInitWelcome(); window.__d={allySchedule,enemySchedule,autoState,autoTick,autoStop,autoRobot,autoBandLocked,duelOwnHeadBlocked,duelMustEscape,duelCarriedLegal,duelTraces,duelIds,duelReplayTraces,replaySample,autoWorld,autoPath:AutoPath,autoApplyTask,frontLiftCredits,report:computeCurrentScoreReport,payload:buildProjectPayload,importProjectData,match:()=>matchState,robots:()=>robots,baskets:()=>basketsState,opponent:()=>duelOpponent};''')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox']);p=b.new_page(viewport={'width':1440,'height':1000});p.route('https://**/*',lambda r:r.abort());errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(s,wait_until='load');el=lambda id:p.locator('#'+id);js=p.evaluate;click=lambda id:el(id).evaluate('(e)=>e.click()')
    click('autoWelcomeStart');click('autoOpen');el('autoCount').evaluate('(e)=>e.closest("details").open=true');el('autoCount').uncheck();el('enemySchedulePanel').evaluate('(e)=>e.open=true');el('duelPhysical').check();el('allySchedulePanel').evaluate('(e)=>e.open=true');el('allyScheduleEnabled').check();el('enemySchedulePanel').evaluate('(e)=>e.open=true');el('enemyScheduleEnabled').check()
    def add(team,kind,start,duration,front=1,supply=0):
        click(team+'ScheduleAdd');row=p.locator('#'+team+'ScheduleList details').last
        for key,val in [('type',kind),('duration',duration),('front',front),('supply',supply),('start',start)]:
            row.locator('[data-field='+key+']').evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("change"))}',str(val))
    for team,front in [('ally',1),('enemy',4)]:
        add(team,'camp',0,8,front,8);add(team,'move',10,20,front);add(team,'deposit',35,15,front,5)
    payload=js('__d.payload()');assert payload['projectsStore']['projects'][0]['enemySchedule']['physical'];assert payload['projectsStore']['projects'][0]['enemySchedule']['rows'][0]['supply']==8
    js('(x)=>__d.importProjectData(x)',payload);assert el('duelPhysical').is_checked();assert js('__d.enemySchedule.rows.length')==3
    click('autoStart');assert js('__d.autoState.running'),el('autoStatus').inner_text();assert js('__d.duelIds().length')==2
    result=js('''()=>{const q=__d,rs=q.robots(),start=rs.map(r=>({x:r.x,y:r.y}));let heldLocks=0,strictLocks=0,illegalCarry=0;while(q.autoState.elapsed<72&&q.autoState.running){q.autoTick(.025);for(const r of rs){if(r.carriedFrontId){heldLocks+=+q.autoBandLocked(+r.carriedFrontId.split('-').at(-1),r.team==='red'?'blue':'red');illegalCarry+=+!q.duelCarriedLegal(r,r);} }strictLocks+=+q.duelOwnHeadBlocked(1,'blue')+ +q.duelOwnHeadBlocked(4,'red');}const last=q.autoState.log.at(-1),f=q.replaySample(q.autoState.log,0);return {red:q.report().red.total,blue:q.report().blue.total,ally:[...q.allySchedule.status.values()],enemy:[...q.enemySchedule.status.values()],camp:q.baskets().filter(b=>b.type==='camp').map(b=>b.storedSupplyIds),front:q.baskets().filter(b=>b.type==='front').map(b=>({id:b.id,x:b.x,ids:b.storedSupplyIds})),heldLocks,strictLocks,illegalCarry,trace:q.duelTraces().map(t=>[t.color,t.points.length]),startTrace:q.duelReplayTraces(q.autoState.log,f,q.autoState.robotId).map(t=>t.points.length),ids:last.duelRobotIds,task:q.autoState.task,enemyTask:q.opponent()?.state.task,elapsed:q.autoState.elapsed};}''')
    print(result,flush=True);assert result['red']>=30 and result['blue']>=30,result;assert result['camp']==[['supply-red-8'],['supply-blue-8']],result;assert result['heldLocks']>0 and result['strictLocks']>0 and result['illegalCarry']==0,result;assert len(result['trace'])==2 and all(t[1]>10 for t in result['trace']),result;assert result['startTrace']==[1,1],result;assert result['ids'] and len(result['ids'])==2
    assert p.locator('#robots-layer > g').count()==2;assert p.locator('#auto-path-layer polyline[stroke="#b91c1c"]').count()==1;assert p.locator('#auto-path-layer polyline[stroke="#1d4ed8"]').count()==1;assert p.locator('#auto-path-layer polyline[stroke-dasharray="6 4"]').count()==0
    click('autoPause');clock=js('__d.autoState.elapsed');p.wait_for_timeout(100);assert js('__d.autoState.elapsed')==clock
    click('autoStop');assert not js('__d.opponent()');assert js('__d.autoState.log.at(-1).duelRobotIds.length')==2
    assert not errors,errors;b.close();print('PASS: two independently scheduled robots, physical camp/front work, restrictions, red/blue traces and replay prefix, persistence, pause/stop')
