"""Independent, same-scale red/blue detail panes, live tracking and view-only toggles."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
html=(Path(__file__).resolve().parents[1]/'docs/index.html').read_text().replace('      autoInitWelcome();','''      autoInitWelcome();window.__details={
  board:captureBoardSnapshot, robots:()=>robots, focus:getDetailAFocus, render:renderRobots,
  select:(id)=>{selectedRobotId=id;renderRobots();}, move:(id,x,y)=>{const r=robots.find(r=>r.id===id);r.x=x;r.y=y;renderRobots();},
  canvas:(team)=>{const c=document.createElement('canvas');c.width=1280;c.height=960;const ctx=c.getContext('2d'),labels=[],fn=ctx.fillText.bind(ctx);ctx.fillText=(s,...a)=>{labels.push(s);fn(s,...a);};cleanFieldPaint(ctx,{board:captureBoardSnapshot(),score:{red:0,blue:0},time:0},team,[],true);return labels.filter(s=>s.includes('拡大図'));},
  autoState,autoStop,duelActive};''')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox']);p=b.new_page(viewport={'width':1440,'height':900});p.route('https://**/*',lambda r:r.abort());errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html,wait_until='load')
 el=lambda id:p.locator('#'+id);js=p.evaluate;click=lambda id:el(id).evaluate('(e)=>e.click()')
 click('autoWelcomeStart')
 def visible(letter):return el('detail-'+letter+'-geometry').evaluate('e=>getComputedStyle(e).display!=="none"')
 def transform(letter):return el('detail-'+letter+'-field-transform').get_attribute('transform')
 def centered(letter,id):return p.locator('#detail-'+letter+'-objects-layer [data-id="'+id+'"]').get_attribute('transform')=='translate(235, 430)'
 def toggle(team):
  p.locator('.compact-menu summary').filter(has_text='表示').filter(has_not_text='拡大').click();el('toggle'+team+'DetailBtn').click()
 assert visible('a') and visible('b') and centered('a','robot-1') and centered('b','robot-2')
 assert el('detail-a-geometry').get_attribute('transform')=='translate(0,-185)' and el('detail-b-geometry').get_attribute('transform')=='translate(0,185)'
 a,before_b=transform('a'),transform('b');js('__details.select("robot-2")');js('__details.move("robot-2",1160,430)');assert transform('a')==a and transform('b')!=before_b and centered('b','robot-2') and centered('a','robot-1')
 assert '青' in el('detailBSubtitle').text_content() and '赤' in el('detailASubtitle').text_content()
 assert js('__details.canvas(null)')==['A — 赤機体拡大図','B — 青機体拡大図']
 board=js('__details.board()');toggle('Red');assert not visible('a') and visible('b') and el('detail-b-geometry').get_attribute('transform')=='translate(0,0)';assert js('__details.board()')==board
 assert js('__details.canvas(null)')==['B — 青機体拡大図']
 toggle('Blue');assert not visible('a') and not visible('b');assert el('cadSvg').get_attribute('viewBox')=='475 36 815 812';assert js('__details.canvas(null)')==[]
 toggle('Red');toggle('Blue');assert visible('a') and visible('b');assert js('__details.board()')==board
 # During actual duel, the display controls stay enabled. No simulation data changed by toggling.
 click('autoOpen');el('autoCount').evaluate('(e)=>{e.checked=false}');el('duelPhysical').evaluate('(e)=>{e.checked=true;e.dispatchEvent(new Event("change"))}');click('autoStart');assert js('__details.autoState.running') and js('__details.duelActive()'),el('autoStatus').text_content();assert visible('a') and visible('b')
 assert el('toggleBlueDetailBtn').is_enabled();click('toggleBlueDetailBtn');assert not visible('b') and visible('a');click('toggleRedDetailBtn');assert el('cadSvg').get_attribute('viewBox')=='550 70 706 700';click('toggleBlueDetailBtn');assert visible('b') and not visible('a');click('autoStop');assert visible('b') and not visible('a')
 # Solo blue retains cropped court and puts the inset on the right.
 el('duelPhysical').evaluate('(e)=>{e.checked=false;e.dispatchEvent(new Event("change"))}');el('autoRobot').evaluate('(e)=>{e.value="robot-2";e.dispatchEvent(new Event("change"))}');click('autoStart');assert js('__details.autoState.running') and not js('__details.duelActive()');assert el('detail-b-geometry').get_attribute('transform')=='translate(1200,0)';assert el('cadSvg').get_attribute('viewBox')=='744 36 861 812';assert js('__details.canvas("blue")')==['B — 青機体拡大図'];click('autoStop');assert el('detail-b-geometry').get_attribute('transform')=='translate(0,0)';assert not errors,errors
 print('PASS: independent red/blue tracking, four visibility combinations, fixed scale, canvas labels, live duel and solo camera, no board changes');b.close()
