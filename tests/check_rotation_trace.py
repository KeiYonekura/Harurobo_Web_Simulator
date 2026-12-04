"""Test rotation during translation, approach-time heuristic, and progressive replay trail."""
import json,sys,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];html=(root/'docs/index.html').read_text();html=html.replace('      autoInitWelcome();','''      autoInitWelcome();
window.__rotation={autoState,autoRobot,autoTick,autoPlanNext,autoApproach,autoApproachFixed,autoPathTime,autoAngleDelta,autoWorld,autoTurnFoot,autoSetPlan,autoStop,applyBoardSnapshot,autoReplayAt,replayTraceAt,replaySample,board:()=>captureBoardSnapshot(),robots:()=>robots,supplies:()=>suppliesState,baskets:()=>basketsState};''')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox']);p=b.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.route('https://**/*',lambda r:r.abort());p.set_content(html,wait_until='load');p.locator('#autoWelcomeStart').evaluate('(e)=>e.click()');p.locator('#autoOpen').evaluate('(e)=>e.click()');p.locator('#autoCount').uncheck();
 if len(sys.argv)>1:
  data=json.loads(Path(sys.argv[1]).read_text());p.evaluate('(board)=>__rotation.applyBoardSnapshot(board,true)',data['frames'][0]['board'])
 p.locator('#autoStart').evaluate('(e)=>e.click()');
 result=p.evaluate('''()=>{const t=__rotation;let simultaneous=0, turns=0, deposits=0, lifts=0;for(let i=0;i<1200&&t.autoState.running;i++){let r=t.autoRobot(),a=r.angle,x=r.x,y=r.y;t.autoTick(.05);const turned=Math.abs(t.autoAngleDelta(a,r.angle))>.01;if(turned)turns++;if(turned&&Math.hypot(r.x-x,r.y-y)>.05)simultaneous++;}const events=t.autoState.events;return {simultaneous,turns,deposits:events.filter(e=>e.text.includes('サプライ収納')).length,lifts:events.filter(e=>e.text.includes('を搭載')).length,frames:t.autoState.log.length,status:document.getElementById('autoStatus').textContent}}''')
 print('Rotation run:',result,flush=True);assert result['simultaneous']>0 and result['deposits']>0 and result['lifts']>0,result
 p.locator('#autoStop').evaluate('(e)=>e.click()');result=p.evaluate('''()=>{const t=__rotation,f=t.autoState.log,r=t.autoState.robotId;const s=x=>t.replayTraceAt(f,t.replaySample(f,x),r);const start=s(f[0].time),middle=s(f.at(-1).time/2),end=s(f.at(-1).time),back=s(f[0].time);return {start:start.length,middle:middle.length,end:end.length,back:back.length}}''');print('Trace prefix:',result,flush=True);assert result['start']==result['back']==1 and result['end']>result['middle']>1,result
 assert not errors,errors;b.close()
