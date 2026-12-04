"""Select a specific supply holder in the friendly queue and verify physical execution."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
s=(Path(__file__).resolve().parents[1]/'docs/index.html').read_text()
s=s.replace('      autoInitWelcome();','''      autoInitWelcome(); window.__h={allySchedule,autoState,autoTick,autoStop,autoRobot,allyCommandPlan,allyScheduleValidate,payload:buildProjectPayload,importProjectData,baskets:()=>basketsState};''')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox']);p=b.new_page();p.route('https://**/*',lambda r:r.abort());errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(s,wait_until='load')
    el=lambda id:p.locator('#'+id);click=lambda id:el(id).evaluate('(e)=>e.click()');js=p.evaluate
    click('autoWelcomeStart');click('autoOpen');el('autoCount').evaluate('(e)=>e.closest("details").open=true');el('autoCount').uncheck();el('allySchedulePanel').evaluate('(e)=>e.open=true');el('allyScheduleEnabled').check()
    js('''()=>{const r=__h.autoRobot();r.holders.push({id:'holder-99',offsetXMm:360,offsetYMm:140,diameterMm:120,heldSupplyId:null})}''')
    def add(kind,start,duration,supply,holder):
        click('allyScheduleAdd');row=p.locator('#allyScheduleList details').last
        for key,val in [('type',kind),('duration',duration),('supply',supply),('holderId',holder),('start',start)]:
            row.locator('[data-field='+key+']').evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("change"))}',str(val))
    add('pickup',0,10,8,'holder-99');add('camp',10,12,8,'holder-99')
    assert p.locator('#allyScheduleList select[data-field=holderId]').first.locator('option').count()==3
    assert '保持円 #2' in p.locator('#allyScheduleList summary').first.inner_text()
    payload=js('__h.payload()');assert payload['projectsStore']['projects'][0]['allySchedule']['rows'][0]['holderId']=='holder-99'
    js('(x)=>__h.importProjectData(x)',payload);assert js('__h.allySchedule.rows.map(a=>a.holderId)')==['holder-99','holder-99']
    # Missing holder must not silently fall back to another holder.
    assert js('''()=>{const a=__h.allySchedule.rows[0];a.holderId='missing';const e=__h.allyScheduleValidate();a.holderId='holder-99';return e}''')
    click('autoStart');assert js('__h.autoState.running'),el('autoStatus').inner_text()
    result=js('''()=>{const q=__h;const until=t=>{while(q.autoState.elapsed<t&&q.autoState.running)q.autoTick(.02)};until(9);const held=q.autoRobot().holders.map(h=>h.heldSupplyId);until(35);return {held,final:q.autoRobot().holders.map(h=>h.heldSupplyId),camp:q.baskets().find(b=>b.id==='camp-red').storedSupplyIds,status:[...q.allySchedule.status.values()]}}''')
    print(result,flush=True);assert result['held']==[None,'supply-red-8'],result;assert result['final']==[None,None] and result['camp']==['supply-red-8'],result;assert [v['state'] for v in result['status']]==['done','done'],result
    click('autoStop');assert not errors,errors;b.close();print('PASS: selected holder #2 pickup and deposit, persisted holder ID, missing holder rejection')
