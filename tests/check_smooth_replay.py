"""Actual uploaded log + smooth interpolation + replay-to-video download (Chromium).
Pass the old replay JSON as argv[1]. Uses the first 2 seconds for encoding.
"""
import json,sys,shutil,subprocess,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]; log=Path(sys.argv[1]); html=(root/'docs/index.html').read_text(); html=html.replace('      autoInitWelcome();','''      autoInitWelcome();
window.__smooth={length:()=>autoState.log.length, sample:t=>replaySample(autoState.log,t),state:()=>({replay:autoState.replay,time:replayPosition}), clip:()=>{autoState.log=autoState.log.filter(f=>f.time<=2);},video:()=>videoSession?{phase:videoSession.phase,frames:videoSession.frames}:null};''')
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox']);page=b.new_page(accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.route('https://**/*',lambda r:r.abort());page.set_content(html,wait_until='load');page.locator('#autoWelcomeStart').evaluate('(e)=>e.click()');page.locator('#autoImportInput').set_input_files(str(log));page.wait_for_function('__smooth.state().replay');assert page.evaluate('__smooth.length()')==len(json.loads(log.read_text())['frames']);
 a,bp,mid=[page.evaluate(f'__smooth.sample({t}).board.robots[0]') for t in (0,.2,.1)];assert abs(mid['x']-(a['x']+bp['x'])/2)<.001 and abs(mid['y']-(a['y']+bp['y'])/2)<.001
 page.locator('#autoReplayPlay').evaluate('(e)=>e.click()');page.wait_for_timeout(350);assert page.evaluate('__smooth.state().time')>.25;assert page.locator('#smoothReplayCanvas').count()==1
 page.locator('#autoReplayPlay').evaluate('(e)=>e.click()');page.evaluate('__smooth.clip()');
 with page.expect_download(timeout=20000) as event:page.locator('#autoVideoExport').evaluate('(e)=>e.click()')
 dl=event.value;out=Path(tmp)/dl.suggested_filename;dl.save_as(out);assert out.stat().st_size>1000
 data=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-of','json',str(out)]));v=data['streams'][0];print('PASS: uploaded replay loaded; interpolated positions; video download',out.suffix,v['codec_name'],v['nb_read_frames'],data['format']['duration']);assert int(v['nb_read_frames'])>30 and not errors,errors
 page.locator('#autoReplayExit').evaluate('(e)=>e.click()');assert page.locator('#smoothReplayCanvas').count()==0;b.close()
