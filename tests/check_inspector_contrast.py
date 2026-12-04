"""Inspector light theme, all expanded sections, native sliders, team colors and manual."""
import os, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
html = (Path(__file__).resolve().parents[1]/'docs/index.html').read_text()
if os.getenv('HARU_TEST_CSS'):
    html = html.replace('<script src="https://cdn.tailwindcss.com"></script>', '<style>'+Path(os.environ['HARU_TEST_CSS']).read_text()+'</style>')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':1440,'height':1000})
    p.route('https://**/*',lambda r:r.abort()); errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_content(html,wait_until='load'); p.locator('#autoWelcomeStart').click()
    def click(id): p.locator('#'+id).evaluate('(e)=>e.click()')
    def style(sel,prop): return p.locator(sel).first.evaluate('(e,k)=>getComputedStyle(e)[k]',prop)
    def expand(tab):
        click(tab)
        for h in p.locator('#inspectorPanel .compact-inspector-card:not([hidden]) > div:first-child').all():
            if h.locator('.inspector-chevron').inner_text()=='▶': h.evaluate('(e)=>e.click()')
    for tab in ['inspectorTabRobot','inspectorTabMechanism','inspectorTabField']:
        expand(tab)
        result=p.evaluate('''()=>{
          const q=document.querySelector('#inspectorPanel');
          const visible=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility==='visible';
          const rgb=s=>s.match(/[\\d.]+/g)?.map(Number)||[0,0,0,0];
          const L=c=>c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
          const bg=e=>{for(let n=e;n;n=n.parentElement){let c=rgb(getComputedStyle(n).backgroundColor);if(c.length===3||c[3]===1)return c;}return [255,255,255]};
          const bad=[];let checked=0;
          for(const e of q.querySelectorAll('div,span,label,p,small,kbd,button,input,select')){
            if(!visible(e)||e.disabled||!(e.matches('input:not([type=checkbox]):not([type=range]),select')||[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())))continue;
            let c=L(rgb(getComputedStyle(e).color)),b=L(bg(e)),r=(Math.max(c,b)+.05)/(Math.min(c,b)+.05);checked++;
            if(r<4.5)bad.push([e.id||e.textContent.trim().slice(0,30),r.toFixed(2),getComputedStyle(e).color,bg(e)]);
          }
          const sliders=[...q.querySelectorAll('input[type=range]')].filter(visible).map(e=>getComputedStyle(e).accentColor);
          return {checked,bad,sliders};
        }''')
        print(tab,result,flush=True);assert result['checked']>10 and not result['bad'],result;assert result['sliders'] and set(result['sliders'])=={'rgb(15, 118, 110)'},result
    assert style('#spawnRedRobotBtn','backgroundColor')=='rgb(185, 28, 28)'
    assert style('#spawnBlueRobotBtn','backgroundColor')=='rgb(29, 78, 216)'
    assert style('#spawnRedRobotBtn span','color')=='rgb(255, 255, 255)'
    assert style('#spawnBlueRobotBtn span','color')=='rgb(255, 255, 255)'
    assert style('#chkRedTouched','accentColor')=='rgb(185, 28, 28)'
    assert style('#chkBlueTouched','accentColor')=='rgb(29, 78, 216)'
    expand('inspectorTabRobot')
    r=p.locator('#inpPhysMaxSpeedRange');r.evaluate('(e)=>{e.value=2450;e.dispatchEvent(new Event("input",{bubbles:true}))}')
    assert p.locator('#inpPhysMaxSpeed').input_value()=='2450'
    if os.getenv('HARU_SCREENSHOT'): p.locator('#inspectorPanel').screenshot(path=os.environ['HARU_SCREENSHOT'])
    expand('inspectorTabMechanism');click('btnAddHolder');assert p.locator('#supplyHoldersList input[type=range]').count()>=6
    assert style('#supplyHoldersList input[type=range]','accentColor')=='rgb(15, 118, 110)'
    click('autoOpen'); assert style('#autoReplayRange','accentColor')=='rgb(15, 118, 110)';click('autoClose')
    click('autoHelpOpen');help=p.locator('#autoHelp');assert help.is_visible();assert help.locator('section').count()==6
    for phrase in ['サプライの番号','完全に収まる','取得・排出時間','把持機構（保持円）','予定終了から15秒','得点ログ・推移','CSV保存','60fps','MP4','搭載権','AUTOMATION.md']:
        assert phrase in help.inner_text(),phrase
    assert help.locator('nav a').count()==6
    if os.getenv('HARU_HELP_SCREENSHOT'): help.screenshot(path=os.environ['HARU_HELP_SCREENSHOT'])
    help.locator('button').click();assert not errors,errors
    browser.close();print('PASS: expanded inspector contrast, native range value synchronization, team colors, dynamic holders, manual')
