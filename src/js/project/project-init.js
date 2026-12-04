      // 初期ロード（HTML埋め込みプロジェクトデータ優先 -> localStorage -> 初期プロジェクト1作成）
      function initProjectsSystem() {
        try {
          const embeddedEl = document.getElementById('embedded-project-data');
          if (embeddedEl && embeddedEl.textContent && embeddedEl.textContent.trim() !== 'null') {
            const embedded = JSON.parse(embeddedEl.textContent.trim());
            if (embedded && embedded.projectsStore && Array.isArray(embedded.projectsStore.projects) && embedded.projectsStore.projects.length > 0) {
              if (embedded.saveId) {
                activeProjectsStorageKey = `${PROJECTS_STORAGE_KEY}_${embedded.saveId}`;
              }
              let localSaved=null; try { localSaved=localStorage.getItem(activeProjectsStorageKey); } catch (_) {}
              if (localSaved) {
                let parsedLocal=null; try { parsedLocal=JSON.parse(localSaved); } catch (_) {}
                if (parsedLocal && Array.isArray(parsedLocal.projects) && parsedLocal.projects.length > 0 && parsedLocal.projects.every(p=>validBoardData(p.boardSnapshot))) {
                  projectsStore = parsedLocal;
                  const targetId = projectsStore.activeProjectId || projectsStore.projects[0].id;
                  switchToProject(targetId, true);
                  return;
                }
              }
              projectsStore = embedded.projectsStore;
              const targetId = projectsStore.activeProjectId || projectsStore.projects[0].id;
              switchToProject(targetId, true);
              return;
            }
          }
        } catch (_) {}

        try {
          const raw = localStorage.getItem(activeProjectsStorageKey);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.projects) && parsed.projects.length > 0 && parsed.projects.every(p=>validBoardData(p.boardSnapshot))) {
              projectsStore = parsed;
              const targetId = projectsStore.activeProjectId || projectsStore.projects[0].id;
              switchToProject(targetId, true);
              return;
            }
          }
        } catch (_) {}

        projectsStore = {
          activeProjectId: null,
          projectSeq: 1,
          projects: []
        };
        const firstProj = createNewProjectObject('プロジェクト 1');
        projectsStore.projects.push(firstProj);
        switchToProject(firstProj.id, true);
      }

      // 定期自動保存（10秒ごと）
      setInterval(() => {
        saveActiveProjectState();
      }, 10000);


