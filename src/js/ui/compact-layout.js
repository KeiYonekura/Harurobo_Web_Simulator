      // v14.3: display-only layout; keep original IDs and handlers attached to the same nodes.
      function initCompactLayout() {
        const byId = id => document.getElementById(id);
        const actions = byId('compactActions');
        // The compact scoreboard retains detailed A/B/C/D/F values on hover/focus.
        for (const id of ['redScoreDetail','blueScoreDetail']) {
          const team = byId(id).closest('#compactScore > div');
          team.tabIndex = 0;
          team.setAttribute('aria-describedby', id);
          team.classList.add('compact-team-score');
        }
        const menus = [];
        byId('addProjectBtn').textContent = '+';
        byId('addProjectBtn').setAttribute('aria-label','新規プロジェクト');
        byId('addProjectBtn').title = '新規プロジェクトを追加';
        byId('compactProjects').append(byId('addProjectBtn'));
        byId('toggleControlModeBtn').title = '手動操作の開始・終了';
        function addMenu(label, ids, parent = actions) {
          const details = document.createElement('details');
          details.className = 'compact-menu';
          const summary = document.createElement('summary');
          summary.textContent = label;
          const list = document.createElement('div');
          list.className = 'compact-menu-list';
          details.append(summary, list);
          for (const id of ids) { const el = byId(id); if (el) list.append(el); }
          parent.append(details);
          menus.push(details);
          details.addEventListener('toggle', () => { if (details.open) for (const other of menus) if (other !== details) other.open = false; });
          list.addEventListener('click', e => { if (e.target.closest('button:not(:disabled)')) details.open = false; });
          return list;
        }
        const projectMenu = addMenu('プロジェクト', ['renameProjectBtn', 'deleteProjectBtn'], byId('compactProjects'));
        const projectDetails = projectMenu.parentElement;
        projectDetails.id = 'compactProjectMenu';
        byId('compactProjects').querySelector(':scope > span').replaceWith(projectDetails);
        byId('renameProjectBtn').querySelector('span').textContent = '名称変更';
        const fileMenu = addMenu('ファイル', [ 'saveProjectJsonBtn', 'saveProjectDataBtn', 'loadProjectJsonBtn', 'saveRobotProfileBtn', 'loadRobotProfileBtn', 'openScenarioWindowBtn', 'openCommentModalBtn', 'downloadPngBtn']);
        const separator = document.createElement('hr');
        separator.className = 'compact-menu-separator';
        fileMenu.insertBefore(separator, byId('openScenarioWindowBtn'));
        const profileSeparator=separator.cloneNode();fileMenu.insertBefore(profileSeparator,byId('saveRobotProfileBtn'));
        const displayMenu=addMenu('表示', ['toggleDimBtn', 'toggleFocusViewBtn', 'resetZoomBtn']);
        const numbers=document.createElement('button');numbers.type='button';numbers.id='toggleSupplyNumbersBtn';numbers.textContent='サプライの番号: OFF';numbers.setAttribute('aria-pressed','false');numbers.onclick=()=>toggleSupplyNumbers();displayMenu.append(numbers);
        const guides=document.createElement('button');guides.type='button';guides.id='toggleRobotGuidesBtn';guides.textContent='機体の補助円（旋回半径）: '+(showRobotGuides?'ON':'OFF');guides.setAttribute('aria-pressed',String(showRobotGuides));guides.title='Inspectorで旋回半径をONにした選択機体の編集時ガイドを表示切替。保持・放出・フロント保持円は常時表示。';guides.onclick=toggleRobotGuides;displayMenu.append(guides);
        for(const team of ['red','blue']){
          const b=document.createElement('button');b.type='button';b.id=team==='red'?'toggleRedDetailBtn':'toggleBlueDetailBtn';b.onclick=()=>toggleTeamDetail(team);displayMenu.append(b);syncDetailButton(team);
        }
        const scoreLog=document.createElement('button');scoreLog.type='button';scoreLog.id='menuScoreHistory';scoreLog.textContent='得点ログ・推移';scoreLog.onclick=()=>scoreHistoryOpen();fileMenu.append(scoreLog);
        const guide = addMenu('ヘルプ', ['autoHelpOpen']);
        const codeHelp = document.createElement('button'); codeHelp.type='button'; codeHelp.id='autoCodeHelpOpen'; codeHelp.textContent='自動制御について'; codeHelp.onclick=()=>byId('autoCodeHelp').showModal(); guide.append(codeHelp);
        for(const [label,url] of [['競技ルール（公式PDF）','https://kantouharurobo.com/static/haru/2027/KantouHaruRobocon_2027_Rule_2.00.pdf'],['フィールド図面（公式PDF）','https://kantouharurobo.com/static/haru/2027/KantouHaruRobocon_2027_Field_1.00.pdf']]){
          const a=document.createElement('a'); a.className='help-link'; a.href=url; a.target='_blank'; a.rel='noopener noreferrer'; a.textContent=label+' ↗'; a.onclick=()=>guide.parentElement.open=false; guide.append(a);
        }
        const keys = document.createElement('div'); keys.className = 'compact-guide';
        for (const id of ['editModeGuide','controlModeGuide','compactLegend']) keys.append(byId(id));
        guide.append(keys);
        document.addEventListener('pointerdown', e => { for (const menu of menus) if (!menu.contains(e.target)) menu.open = false; });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') for (const menu of menus) menu.open = false; }, true);
        // Primary buttons remain visible; project management stays in the left project menu.
        for (const id of ['toggleControlModeBtn','autoOpen','retryRobotBtn','resetObjectsBtn','videoRecordBtn','toggleInspectorBtn'].reverse()) actions.prepend(byId(id));
        const scroll = inspectorPanel.querySelector('.inspector-scroll');
        const cards = [...scroll.children].filter(el => el !== robotInspectorFields);
        const subCards = [...robotInspectorFields.children];
        const groups = new Map();
        for (const card of [...cards, ...subCards]) {
          const title = card.firstElementChild?.textContent || '';
          if (card.querySelector('#robotSelectorList')) { groups.set(card, 'all'); scroll.prepend(card); }
          else if (/公式ルール|Field Walls/.test(title)) groups.set(card, 'field');
          else if (/Controls|Supply Holders|Supply Releasers|Front Holders/.test(title)) groups.set(card, 'mechanism');
          else groups.set(card, 'robot');
          card.classList.add('compact-inspector-card');
          const shortTitles = [
            [/公式ルール/, '競技ルール・得点'], [/Field Walls/, '木枠・衝突物理'],
            [/Hierarchy/, 'ロボット選択'], [/Controls/, '操作・収納/放出'],
            [/Robot Identity/, '機体情報'], [/Transform/, '位置・姿勢 (mm)'],
            [/Physics & Inertia/, '速度・慣性'], [/Supply Holders/, '保持円 (1〜9)'],
            [/Supply Releasers/, '排出円 (1〜9)'], [/Front Holders/, 'フロント保持円'],
            [/Dimensions & Mechanism/, '寸法・機構 (mm)']
          ];
          const short = shortTitles.find(([pattern]) => pattern.test(title));
          const label = card.firstElementChild?.querySelector('.inspector-chevron + span');
          if (short && label) {
            for (const node of [...label.childNodes]) if (node.nodeType === Node.TEXT_NODE) node.remove();
            label.append(document.createTextNode(short[1]));
          }
        }
        for (const id of ['btnAddHolder','btnAddReleaser','btnAddFrontHolder']) {
          const button = byId(id); button.title = button.textContent.trim(); button.textContent = '+ 追加';
        }
        const tabs = [...byId('inspectorTabs').querySelectorAll('button')];
        function selectTab(tab) {
          for (const [card, group] of groups) card.hidden = group !== 'all' && group !== tab;
          for (const button of tabs) button.setAttribute('aria-pressed', String(button.dataset.inspectorTab === tab));
          scroll.scrollTop = 0;
        }
        for (const tab of tabs) tab.addEventListener('click', () => selectTab(tab.dataset.inspectorTab));
        selectTab('robot');
      }
      initCompactLayout();
