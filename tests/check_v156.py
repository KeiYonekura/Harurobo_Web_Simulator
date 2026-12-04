"""Default-hidden visual guides and flat Inspector / automation menu headings."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
html=(Path(__file__).resolve().parents[1]/'docs/index.html').read_text().replace('      autoInitWelcome();','      autoInitWelcome();window.__viewTest={board:captureBoardSnapshot,turn:()=>{getSelectedRobot().showTurnCircle=true;renderRobots();},paint:()=>{const ctx=document.createElement("canvas").getContext("2d"),colors=[],stroke=ctx.stroke.bind(ctx);ctx.stroke=()=>{colors.push(ctx.strokeStyle);stroke();};cleanFieldPaint(ctx,{board:captureBoardSnapshot(),time:0,score:{red:0,blue:0}});return colors;}};')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox']);p=b.new_page(viewport={'width':1440,'height':900});p.route('https://**/*',lambda r:r.abort());errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html,wait_until='load')
    el=lambda id:p.locator('#'+id);click=lambda id:el(id).evaluate('(e)=>e.click()');js=p.evaluate
    click('autoWelcomeStart');guides=p.locator('.robot-holder-circle,.robot-release-circle,.robot-front-circle');turn=p.locator('.robot-turn-guide');assert guides.count()>0 and turn.count()==0
    for cls in ['robot-holder-circle','robot-release-circle','robot-front-circle']:assert p.locator('.'+cls).count()>0
    count=guides.count();js('__viewTest.turn()');assert turn.count()==0
    assert set(['#0891b2','#9333ea','#d97706']).issubset(js('__viewTest.paint()'))
    assert el('toggleRobotGuidesBtn').get_attribute('aria-pressed')=='false' and 'OFF' in el('toggleRobotGuidesBtn').text_content()
    before=js('__viewTest.board()');click('toggleRobotGuidesBtn');assert guides.count()==count and turn.count()>0 and 'ON' in el('toggleRobotGuidesBtn').text_content();assert js('__viewTest.board()')==before
    click('toggleRobotGuidesBtn');assert guides.count()==count and turn.count()==0 and js('__viewTest.board()')==before
    assert set(['#0891b2','#9333ea','#d97706']).issubset(js('__viewTest.paint()'))
    assert js('[...document.querySelectorAll(".inspector-sec-body")].every(e=>e.classList.contains("hidden"))')
    for tab in ['inspectorTabRobot','inspectorTabMechanism','inspectorTabField']:
        click(tab)
        headers=p.locator('#inspectorPanel .compact-inspector-card:not([hidden])>div:first-child')
        for h in headers.all():
            def styles():return h.evaluate('e=>{let s=getComputedStyle(e),c=getComputedStyle(e.querySelector(".inspector-chevron+span"));return [s.backgroundColor,s.borderTopWidth,s.borderBottomWidth,c.color]}')
            assert styles()==['rgb(255, 255, 255)','0px','0px','rgb(17, 17, 17)'],styles()
            h.evaluate('e=>e.click()');assert styles()==['rgb(255, 255, 255)','0px','0px','rgb(17, 17, 17)'],styles();h.evaluate('e=>e.click()')
    click('autoOpen');assert js('[...document.querySelectorAll("#autoPanel details")].every(e=>!e.open)')
    assert js('[...document.querySelectorAll("#autoPanel details.schedule-panel>summary")].every(e=>{let s=getComputedStyle(e);return s.backgroundColor==="rgb(255, 255, 255)"&&s.borderTopWidth==="0px"&&s.color==="rgb(17, 17, 17)"})')
    assert js('[...document.querySelectorAll("#compactActions summary,.compact-menu-list>button,.compact-menu-list>a")].every(e=>getComputedStyle(e).borderTopWidth==="1px")')
    click('autoClose');click('inspectorTabRobot');assert not errors,errors;b.close();print('PASS: mechanism circles always visible in SVG and canvas, turn guide OFF by default, toggle preserves board, flat monochrome headings, collapsed defaults, toolbar outlines')
