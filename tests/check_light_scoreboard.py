"""Light scoreboard colors and stable timer. Optional HARU_TEST_CSS for local Tailwind."""
import os, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
html = (Path(__file__).resolve().parents[1]/'docs/index.html').read_text()
if os.getenv('HARU_TEST_CSS'):
    html = html.replace('<script src="https://cdn.tailwindcss.com"></script>', '<style>'+Path(os.environ['HARU_TEST_CSS']).read_text()+'</style>')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1440,'height':900})
    page.route('https://**/*', lambda r:r.abort())
    errors=[]
    page.on('pageerror', lambda e:errors.append(str(e)))
    page.set_content(html,wait_until='load')
    page.locator('#autoWelcomeStart').click()
    def style(selector, prop):
        return page.locator(selector).evaluate('(el,prop)=>getComputedStyle(el)[prop]',prop)
    assert style('#compactScore','backgroundColor')=='rgb(255, 255, 255)'
    assert style('#redTotalScore','color')=='rgb(185, 28, 28)'
    assert style('#blueTotalScore','color')=='rgb(29, 78, 216)'
    for cls,color in [('text-red-300','rgb(185, 28, 28)'),('text-blue-300','rgb(29, 78, 216)'),('text-gray-300','rgb(71, 85, 105)')]:
        page.locator('#matchVerdictBadge').evaluate('(el,cls)=>el.className=cls',cls)
        assert style('#matchVerdictBadge','color')==color
    page.locator('#compactScore .compact-team-score').first.hover()
    assert style('#redScoreDetail','backgroundColor')=='rgb(255, 255, 255)'
    assert style('#redScoreDetail','visibility')=='visible'
    page.locator('#toggleTimerBtn').click()
    assert page.locator('#toggleTimerBtn').inner_text()=='❚❚'
    page.locator('#toggleTimerBtn').click()
    assert page.locator('#toggleTimerBtn').inner_text()=='▶'
    # Focus view is opened through the existing Display menu.
    page.locator('#compactActions summary').filter(has_text='表示').click()
    page.locator('#toggleFocusViewBtn').click()
    assert page.locator('#focusViewFloatingBar').is_visible()
    assert style('#focusViewFloatingBar','backgroundColor')=='rgb(255, 255, 255)'
    page.locator('#exitFocusViewBtn').click()
    assert page.locator('#compactScore').is_visible()
    assert not errors,errors
    browser.close()
    print('PASS: light scoreboard, verdict colors, score details, timer, focus view')
