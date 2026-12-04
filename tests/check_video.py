"""Chromium integration: actual MediaRecorder download, controls and UI grouping.
Requires Playwright + Chromium; optional ffprobe checks the generated video stream.
CDN is blocked. This does not test Tailwind CDN or Windows-specific playback.
"""
import json, os, shutil, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
s=(root/'docs/index.html').read_text(encoding='utf-8')
needle='      autoInitWelcome();'
assert needle in s
s=s.replace(needle,needle+'''
window.__videoTest={session:()=>videoSession?{phase:videoSession.phase,frames:videoSession.frames}:null,
  snapshot:()=>videoSnapshot(), focus:setFocusViewMode, control:setControlMode,
  board:()=>captureBoardSnapshot()};''')
with sync_playwright() as pw:
    exe=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
    b=pw.chromium.launch(**({'executable_path':exe} if exe else {}),headless=True,args=['--no-sandbox'])
    page=b.new_page(viewport={'width':1440,'height':1000},accept_downloads=True)
    errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://**/*',lambda route:route.abort())
    page.set_content(s,wait_until='load'); el=lambda id:page.locator('#'+id)
    el('autoWelcomeStart').click()
    # All original Inspector content remains, and each category reveals the appropriate card.
    def card_visible(id): return el(id).evaluate("e=>!e.closest('.compact-inspector-card').hidden")
    assert card_visible('inpRobotName') and not card_visible('inpScoreA') and not card_visible('btnAddHolder')
    el('inspectorTabMechanism').click(); assert card_visible('btnAddHolder') and card_visible('btnAddFrontHolder') and not card_visible('inpRobotName')
    el('inspectorTabField').click(); assert card_visible('inpScoreA') and card_visible('chkWallPhysics') and card_visible('robotSelectorList')
    el('inspectorTabRobot').click(); assert card_visible('inpRobotName')
    assert el('saveProjectJsonBtn').evaluate("e=>e.closest('details').querySelector('summary').textContent")=='ファイル'
    assert el('toggleFocusViewBtn').evaluate("e=>e.closest('details').querySelector('summary').textContent")=='表示'
    page.get_by_text('ファイル',exact=True).first.click(); assert el('saveProjectJsonBtn').is_visible()
    page.get_by_text('表示',exact=True).first.click(); assert not el('saveProjectJsonBtn').is_visible() and el('toggleFocusViewBtn').is_visible()
    page.keyboard.press('Escape'); assert not el('toggleFocusViewBtn').is_visible()
    print('PASS: menu grouping, outside/Escape close, Inspector categories')
    # Start in normal view; stop from focus view with manual control locked.
    before=page.evaluate('()=>__videoTest.board()')
    el('videoRecordBtn').click(); page.wait_for_function("__videoTest.session()?.phase==='recording'")
    page.wait_for_function("__videoTest.session()?.frames>=5")
    assert el('videoRecordBtn').get_attribute('aria-pressed')=='true'
    snap=page.evaluate('()=>__videoTest.snapshot()'); assert 'robots-layer' in snap['svg'] and 'dimensions-layer' not in snap['svg'] and 'robot-selected-ring' not in snap['svg'] and 'inspectorPanel' not in snap['svg']
    page.evaluate('()=>{__videoTest.control(true);__videoTest.focus(true)}')
    assert not el('focusVideoRecordBtn').is_disabled() and el('focusVideoRecordBtn').get_attribute('aria-pressed')=='true'
    # Real movement during capture.
    page.keyboard.down('w'); page.wait_for_timeout(1200); page.keyboard.up('w'); page.wait_for_timeout(400)
    with page.expect_download(timeout=15000) as d: el('focusVideoRecordBtn').click()
    download=d.value; assert download.suggested_filename.endswith(('.webm','.mp4'))
    with tempfile.TemporaryDirectory() as td:
        out=Path(td)/download.suggested_filename; download.save_as(out)
        assert out.stat().st_size>1000
        if shutil.which('ffprobe'):
            data=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_streams','-of','json',str(out)]))
            v=next(s for s in data['streams'] if s['codec_type']=='video')
            assert v['width']==1280 and v['height']==960 and int(v.get('nb_read_frames','0'))>=5,v
            assert not any(s['codec_type']=='audio' for s in data['streams'])
            print('PASS: actual playable video',v['codec_name'],v['width'],v['height'],v['nb_read_frames'],'frames',out.stat().st_size,'bytes')
        else: print('PASS: actual video download',out.stat().st_size,'bytes (ffprobe unavailable)')
    page.wait_for_function('__videoTest.session()===null')
    assert el('focusVideoRecordBtn').get_attribute('aria-pressed')=='false'
    page.evaluate('()=>{__videoTest.control(false);__videoTest.focus(false)}')
    # Repeat capture without altering configuration.
    el('videoRecordBtn').click(); page.wait_for_function("__videoTest.session()?.phase==='recording'")
    page.wait_for_timeout(700)
    with page.expect_download(timeout=15000) as d: el('videoRecordBtn').click()
    assert d.value.suggested_filename.endswith(('.webm','.mp4'))
    page.wait_for_function('__videoTest.session()===null')
    assert not errors,errors
    print('PASS: recording cleanup, second recording, no uncaught JS errors')
    b.close()
