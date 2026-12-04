      // Project documents and replay logs have distinct formats.
      function downloadDataFile(content, filename, mime) {
        const url = URL.createObjectURL(new Blob([content], {type: mime}));
        const link = document.createElement('a');
        link.href = url; link.download = filename;
        document.body.appendChild(link);
        try { link.click(); } finally {
          link.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
        }
      }
      function saveFileStamp() {
        const d = new Date(), pad = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
      }
      function extractEmbeddedDataFromHtmlText(htmlText) {
        const parsed = new DOMParser().parseFromString(htmlText, 'text/html');
        const el = parsed.querySelector('script#embedded-project-data[type="application/json"]');
        return el ? JSON.parse(el.textContent.trim() || 'null') : null;
      }
      function buildProjectPayload() {
        saveActiveProjectState();
        return {app:'kantou_harurobo_2027_field_v14', format:'harurobo-project', schemaVersion:1,
          saveId:`save-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,
          savedAt:new Date().toISOString(), projectsStore:deepClone(projectsStore),
          currentBoard:captureBoardSnapshot(), scenarios:deepClone(scenariosState), comments:deepClone(commentsState)};
      }
      function saveProjectFile(format) {
        try {
          const payload = buildProjectPayload();
          const active = payload.projectsStore.projects.find(p=>p.id===payload.projectsStore.activeProjectId);
          const name = (active?.name || 'プロジェクト').replace(/[\\/:*?"<>|\s]+/g,'_');
          const filename = `関東春ロボコン2027_${name}_${saveFileStamp()}`;
          if (format==='json') {
            downloadDataFile(JSON.stringify(payload,null,2),filename+'.json','application/json;charset=utf-8');
          } else {
            const safeJson=JSON.stringify(payload).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
            const regex=/(<script\s+id=["']embedded-project-data["']\s+type=["']application\/json["']>)[\s\S]*?(<\/script>)/i;
            if (!regex.test(INITIAL_CLEAN_HTML)) throw new Error('HTML埋め込み領域がありません');
            downloadDataFile(INITIAL_CLEAN_HTML.replace(regex,(_,a,b)=>a+safeJson+b),filename+'.html','text/html;charset=utf-8');
          }
          showToast(`${format.toUpperCase()}保存完了（全${payload.projectsStore.projects.length}プロジェクト）`);
        } catch(err) { console.error(err); showToast('保存できませんでした：'+err.message); }
      }
      saveProjectJsonBtn.addEventListener('click',()=>saveProjectFile('html'));
      document.getElementById('saveProjectDataBtn').addEventListener('click',()=>saveProjectFile('json'));

      function validBoardData(b) {
        const items = (a, predicate) => Array.isArray(a) && a.every(x=>x && typeof x.id==='string' && Number.isFinite(x.x) && Number.isFinite(x.y) && predicate(x)) && new Set(a.map(x=>x.id)).size===a.length;
        return !!b && items(b.basketsState,x=>Number.isFinite(x.radius) && Array.isArray(x.storedSupplyIds)) &&
          items(b.suppliesState,x=>Number.isFinite(x.radius)) && items(b.robots,r=>Number.isFinite(r.widthMm)&&Number.isFinite(r.lengthMm)&&Array.isArray(r.holders)&&Array.isArray(r.releasers)) &&
          !!b.matchState && typeof b.matchState==='object';
      }
      function normalizedProjectStore(data) {
        if (!data || typeof data!=='object') throw new Error('プロジェクトデータがありません');
        const store=data.projectsStore || (Array.isArray(data.projects)?data:null);
        if (store) {
          if (!Array.isArray(store.projects)||!store.projects.length || !store.projects.every(p=>p && typeof p.id==='string' && typeof p.name==='string' && validBoardData(p.boardSnapshot)) || new Set(store.projects.map(p=>p.id)).size!==store.projects.length) throw new Error('プロジェクトの盤面データが不正です');
          const next=deepClone(store);
          if(!next.projects.some(p=>p.id===next.activeProjectId)) next.activeProjectId=next.projects[0].id;
          if(!Number.isInteger(next.projectSeq)||next.projectSeq<1) next.projectSeq=next.projects.length+1;
          return next;
        }
        if(!validBoardData(data.currentBoard)) throw new Error('盤面データが見つからないか、不正です');
        // Legacy single-board JSON: add a new project, keeping the current ones.
        saveActiveProjectState();
        const next=deepClone(projectsStore), num=next.projectSeq++, id=`proj-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
        next.projects.push({id,name:`読込プロジェクト ${num}`,createdAt:new Date().toLocaleString('ja-JP'),boardSnapshot:deepClone(data.currentBoard),scenarios:Array.isArray(data.scenarios)?deepClone(data.scenarios):createDefaultPresetScenarios(),comments:Array.isArray(data.comments)?deepClone(data.comments):[]});
        next.activeProjectId=id; return next;
      }
      function importProjectData(data) {
        const next=normalizedProjectStore(data); // Validate before changing the live board.
        if(autoState.replay) autoReplayExit();
        if(autoState.running || autoEl('autoStart').disabled) autoStop('プロジェクト読込');
        if(isControlMode) setControlMode(false);
        saveActiveProjectState();
        const previous=deepClone(projectsStore);
        try {
          projectsStore=next; switchToProject(next.activeProjectId,true);
        } catch(err) {
          projectsStore=previous; switchToProject(previous.activeProjectId,true); throw err;
        }
        duelClear();autoState.log=[]; autoState.events=[]; autoState.trace=[]; autoState.path=[]; autoState.goal=null; autoState.task=null; autoState.elapsed=0;
        autoClearKeys(); autoRefreshRobots(); autoEl('autoEvents').textContent=''; autoEl('autoReplayRange').max=0; autoEl('autoReplayRange').value=0; autoDraw();
        showToast(`全${projectsStore.projects.length}プロジェクトを復元しました`);
      }
      projectJsonFileInput.addEventListener('change',async e=>{
        const file=e.target.files?.[0]; e.target.value=''; if(!file)return;
        try {
          const text=(await file.text()).replace(/^\uFEFF/,'').trim();
          const data=text.startsWith('<') ? extractEmbeddedDataFromHtmlText(text) : JSON.parse(text);
          if(data?.format==='harurobo-robot-profile') openRobotProfileImport(data);
          else if(Array.isArray(data?.frames)) importReplayData(data);
          else importProjectData(data);
        } catch(err) {console.error(err);showToast('読込できませんでした：'+err.message);}
      });
