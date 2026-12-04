"""v14.7: full containment including undersized slots, project UI, fixed timer."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
s=(root/'docs/index.html').read_text().replace('      autoInitWelcome();','''      autoInitWelcome();
window.__u={robots:()=>robots,projects:()=>projectsStore,pickupContact,pickupRadius,getLocalCircleWorldPos,autoApproach,autoApplyTask,autoState,isControl:()=>isControlMode};''')
# Optional locally compiled Tailwind CSS for offline layout test.
import os
css=os.getenv('HARU_TEST_CSS')
if css:s=s.replace('<script src="https://cdn.tailwindcss.com"></script>','<style>'+Path(css).read_text()+'</style>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox']);p=b.new_page(viewport={'width':1440,'height':900});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.route('https://**/*',lambda r:r.abort());p.set_content(s,wait_until='load');el=lambda x:p.locator('#'+x);el('autoWelcomeStart').click()
 for width in (1440,1280,1024):
  p.set_viewport_size({'width':width,'height':900});before=el('matchTimerDisplay').bounding_box();el('toggleControlModeBtn').click();after=el('matchTimerDisplay').bounding_box();assert abs(before['x']-after['x'])<.1 and abs(before['y']-after['y'])<.1,(width,before,after);el('toggleControlModeBtn').click()
 print('PASS: timer stationary in edit/drive modes at 1440,1280,1024')
 el('toggleTimerBtn').click();assert el('compactHeader').is_visible() and not el('focusViewFloatingBar').is_visible();el('toggleTimerBtn').click()
 # New project remains visible and works while in manual mode. Preserve previous board config.
 p.evaluate('__u.robots()[0].widthMm=537');first=p.evaluate('__u.projects().activeProjectId');n=p.evaluate('__u.projects().projects.length');assert el('addProjectBtn').is_visible() and el('addProjectBtn').is_enabled();el('addProjectBtn').click();assert p.evaluate('__u.projects().projects.length')==n+1 and not p.evaluate('__u.isControl()');assert el('projectTabsList').locator('button').count()==n+1;el('projectTabsList').locator('button').first.click();assert p.evaluate('__u.projects().activeProjectId')==first and p.evaluate('__u.robots()[0].widthMm')==537
 el('addProjectBtn').click();assert p.evaluate('__u.projects().projects.length')==n+2;print('PASS: actual + button, add during manual operation, tab switch and prior design preserved')
 out=p.evaluate('''()=>{const t=__u,r=t.robots()[0],h={...r.holders[0],diameterMm:120},o={radius:3.185},p=t.getLocalCircleWorldPos(r,h);const d=t.pickupRadius(h,o);Object.assign(o,{x:p.x+d+.001,y:p.y});const outside=!t.pickupContact(r,h,o);o.x=p.x+d;const boundary=t.pickupContact(r,h,o);o.x=p.x;h.diameterMm=64;const small=!t.pickupContact(r,h,o);const noPath=t.autoApproach(r,o,h,'pickup')===null;h.diameterMm=65;const equal=t.pickupContact(r,h,o);const fh={...r.frontHolders[0],diameterMm:294},f={radius:14.455};Object.assign(f,t.getLocalCircleWorldPos(r,fh));return {outside,boundary,small,noPath,equal,frontSmall:!t.pickupContact(r,fh,f)}}''');assert all(out.values()),out;print('PASS: full containment, exact boundary, equal/undersized diameter, no route for undersized holder')
 assert not errors,errors;b.close()
