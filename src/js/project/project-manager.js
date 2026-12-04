      // =========================================================================
      // プロジェクト管理機能（プロジェクト1, プロジェクト2... 追加・切替・削除）
      // =========================================================================
      const PROJECTS_STORAGE_KEY = 'kantou_harurobo_2027_projects_v14';
      let activeProjectsStorageKey = PROJECTS_STORAGE_KEY;
      const projectTabsList = document.getElementById('projectTabsList');
      const addProjectBtn = document.getElementById('addProjectBtn');
      const renameProjectBtn = document.getElementById('renameProjectBtn');
      const deleteProjectBtn = document.getElementById('deleteProjectBtn');

      let projectsStore = {
        activeProjectId: null,
        projectSeq: 1,
        projects: []
      };

      function createFreshBoardSnapshot() {
        const init = getInitialObjects();
        basketsState = init.baskets;
        suppliesState = init.supplies;
        initDefaultRobots();
        scoreConfig = {
          touchSupply: 5,
          campBonus: 5,
          headZoneBonus: 20,
          frontPerSupply: 5,
          foulPenalty: 5,
          headZoneRule: 'push_enemy'
        };
        wallConfig = {
          enabled: true,
          robotCollision: true,
          style: 'wood',
          restitution: 0.22,
          wallFriction: 0.35
        };
        matchState = {
          redTouchedSupply: false,
          blueTouchedSupply: false,
          redFouls: 0,
          blueFouls: 0,
          redFrontLifts: 0,
          blueFrontLifts: 0,
          possessionWinner: null,
          possessionTimeText: '',
          possessionDismissed: false,
          timerRemainingSec: 180,
          timerRunning: false,
          timerMode: 'match3',
          timerElapsedSec: 0
        };
        return captureBoardSnapshot();
      }

      function createNewProjectObject(customName) {
        const num = projectsStore.projectSeq++;
        const name = customName || `プロジェクト ${num}`;
        const freshSnap = createFreshBoardSnapshot();
        const freshScenarios = createDefaultPresetScenarios();
        return {
          id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          createdAt: new Date().toLocaleString('ja-JP'),
          boardSnapshot: freshSnap,
          scenarios: freshScenarios,
          comments: []
        };
      }

      function saveActiveProjectState() {
        if (!projectsStore.activeProjectId) return;
        const proj = projectsStore.projects.find((p) => p.id === projectsStore.activeProjectId);
        if (!proj) return;
        proj.boardSnapshot = captureBoardSnapshot();
        proj.scenarios = deepClone(scenariosState);
        proj.comments = deepClone(commentsState);
        persistProjectsStore();
      }

      function persistProjectsStore() {
        try {
          localStorage.setItem(activeProjectsStorageKey, JSON.stringify(projectsStore));
        } catch (_) {}
      }

      function renderProjectTabs() {
        if (!projectTabsList) return;
        projectTabsList.innerHTML = '';
        projectsStore.projects.forEach((proj) => {
          const isActive = proj.id === projectsStore.activeProjectId;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = isActive
            ? 'px-2.5 py-1 rounded-lg bg-gray-900 text-white text-xs font-bold shrink-0 shadow-xs transition-all'
            : 'px-2.5 py-1 rounded-lg bg-white hover:bg-gray-200 text-gray-700 border border-gray-300 text-xs font-medium shrink-0 transition-all';
          btn.textContent = proj.name;
          btn.title = `${proj.name} に切り替え（ダブルクリックで名前変更）`;
          btn.addEventListener('click', () => {
            if (proj.id === projectsStore.activeProjectId) return;
            switchToProject(proj.id);
          });
          btn.addEventListener('dblclick', () => {
            if (proj.id !== projectsStore.activeProjectId) switchToProject(proj.id);
            renameActiveProject();
          });
          projectTabsList.appendChild(btn);
        });

        if (deleteProjectBtn) {
          const canDelete = projectsStore.projects.length > 1;
          deleteProjectBtn.disabled = !canDelete;
          deleteProjectBtn.classList.toggle('opacity-40', !canDelete);
          deleteProjectBtn.classList.toggle('cursor-not-allowed', !canDelete);
        }
      }

      function finishProjectOperation() {
        if (autoState.replay) autoReplayExit();
        if (autoState.running || autoEl('autoStart').disabled) autoStop('プロジェクト変更');
        if (isControlMode) setControlMode(false);
        cancelSupplyActions();
      }

      function switchToProject(projectId, skipSaveCurrent = false) {
        finishProjectOperation();
        if (!skipSaveCurrent) {
          saveActiveProjectState();
        }
        const target = projectsStore.projects.find((p) => p.id === projectId);
        if (!target) return;

        projectsStore.activeProjectId = target.id;
        // もし操作モード中なら安全のため操作モードを解除してから新しいプロジェクトを開始
        if (isControlMode) {
          setControlMode(false);
        }

        // キャンプサイズをフロントと同じ 14.455 に統一保証
        if (target.boardSnapshot && Array.isArray(target.boardSnapshot.basketsState)) {
          target.boardSnapshot.basketsState.forEach((b) => {
            if (b.type === 'camp') {
              b.radius = 14.455;
              if (typeof b.massKg !== 'number') b.massKg = 0.750;
            }
          });
        }

        applyBoardSnapshot(target.boardSnapshot, true);
        scenariosState = Array.isArray(target.scenarios) ? deepClone(target.scenarios) : createDefaultPresetScenarios();
        commentsState = Array.isArray(target.comments) ? deepClone(target.comments) : [];
        enemyScheduleLoad(target);
        allyScheduleLoad(target);
        scoreHistoryReset();

        renderScenarioViews();
        renderCommentsList();
        renderProjectTabs();
        persistProjectsStore();
        selectedObjName.textContent = `${target.name} を表示中`;
        selectedObjCoords.textContent = 'フィールド左下基準: X: --- mm, Y: --- mm';
      }

      function addNewProjectAndStartFresh() {
        finishProjectOperation();
        saveActiveProjectState();
        const newProj = createNewProjectObject();
        projectsStore.projects.push(newProj);
        switchToProject(newProj.id, true);
        showToast(`「${newProj.name}」を追加し、初期状態から新しく開始しました`);
      }

      function renameActiveProject() {
        const proj = projectsStore.projects.find((p) => p.id === projectsStore.activeProjectId);
        if (!proj) return;
        const nextName = window.prompt('新しいプロジェクト名を入力してください:', proj.name);
        if (nextName && nextName.trim()) {
          proj.name = nextName.trim();
          persistProjectsStore();
          renderProjectTabs();
          showToast(`プロジェクト名を「${proj.name}」に変更しました`);
        }
      }

      function deleteActiveProject() {
        finishProjectOperation();
        if (projectsStore.projects.length <= 1) {
          showToast('プロジェクトは最低1つ必要なため削除できません');
          return;
        }
        const idx = projectsStore.projects.findIndex((p) => p.id === projectsStore.activeProjectId);
        if (idx === -1) return;
        const deletedName = projectsStore.projects[idx].name;
        projectsStore.projects.splice(idx, 1);
        const nextProj = projectsStore.projects[Math.max(0, idx - 1)];
        switchToProject(nextProj.id, true);
        showToast(`「${deletedName}」を削除し、「${nextProj.name}」へ切り替えました`);
      }

      if (addProjectBtn) addProjectBtn.addEventListener('click', addNewProjectAndStartFresh);
      if (renameProjectBtn) renameProjectBtn.addEventListener('click', renameActiveProject);
      if (deleteProjectBtn) deleteProjectBtn.addEventListener('click', deleteActiveProject);

