"""v14.11: merged menu, toolbar spacing, welcome and existing actions."""
from pathlib import Path
import os, shutil
from playwright.sync_api import sync_playwright
html=(Path(__file__).resolve().parents[1]/'docs/index.html').read_text()
if os.getenv('HARU_TEST_CSS'):
    html=html.replace('<script src="https://cdn.tailwindcss.com"></script>','<style>'+Path(os.environ['HARU_TEST_CSS']).read_text()+'</style>')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    p=b.new_page(viewport={'width':1440,'height':900})
    p.route('https://**/*',lambda r:r.abort())
    errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_content(html,wait_until='load')
    assert p.locator('#autoWelcome p').inner_text()=='ブルーでスティッキーな春'
    assert p.locator('#autoWelcome button').count()==1
    box=p.locator('#autoWelcome').bounding_box(); assert box=={'x':0,'y':0,'width':1440,'height':900},box
    p.set_viewport_size({'width':1024,'height':768}); box=p.locator('#autoWelcome').bounding_box(); assert box=={'x':0,'y':0,'width':1024,'height':768},box
    p.set_viewport_size({'width':1440,'height':900})
    p.locator('#autoWelcomeStart').click()
    assert not p.locator('#autoWelcome').is_visible()
    assert p.locator('#compactActions summary').all_text_contents()==['ファイル','表示','ヘルプ']
    file=p.locator('#compactActions details').filter(has=p.locator('summary',has_text='ファイル'))
    file.locator('summary').click()
    for id in ['saveProjectJsonBtn','saveProjectDataBtn','loadProjectJsonBtn','openScenarioWindowBtn','openCommentModalBtn','downloadPngBtn']:
        assert file.locator('#'+id).is_visible(),id
    p.keyboard.press('Escape')
    assert not file.locator('#downloadPngBtn').is_visible()
    assert file.locator('#renameProjectBtn,#deleteProjectBtn').count()==0
    proj=p.locator('#compactProjectMenu'); assert proj.locator('summary').inner_text()=='プロジェクト'
    p.locator('#addProjectBtn').click()
    assert p.locator('#projectTabsList button').count()==2
    proj.locator('summary').click()
    assert proj.locator('#renameProjectBtn').is_visible() and proj.locator('#deleteProjectBtn').is_visible()
    p.once('dialog',lambda d:d.accept('改名テスト'))
    proj.locator('#renameProjectBtn').click()
    assert '改名テスト' in p.locator('#projectTabsList').inner_text()
    proj.locator('summary').click(); proj.locator('#deleteProjectBtn').click()
    assert p.locator('#projectTabsList button').count()==1
    proj.locator('summary').click(); assert proj.locator('#deleteProjectBtn').is_disabled(); p.keyboard.press('Escape')
    for width in [1440,1280,1024]:
        p.set_viewport_size({'width':width,'height':900})
        r=p.locator('#videoRecordBtn').bounding_box();i=p.locator('#toggleInspectorBtn').bounding_box()
        assert abs(r['y']-i['y'])<1 and i['x']-(r['x']+r['width'])>=63,(width,r,i)
        before=p.locator('#matchTimerDisplay').bounding_box()
        p.locator('#toggleControlModeBtn').click()
        after=p.locator('#matchTimerDisplay').bounding_box()
        assert before==after,(width,before,after)
        p.locator('#toggleControlModeBtn').click()
    assert not errors,errors
    b.close()
    print('PASS: fullscreen welcome, project rename/delete, merged menu, toolbar spacing and fixed timer at 1440/1280/1024')
