      // =========================================================================
      // 主画面・拡大画面のみ拡大表示（フォーカスビュー）機能
      // =========================================================================
      const mainHeaderEl = document.querySelector('header');
      const mainWorkspaceArea = document.getElementById('mainWorkspaceArea');
      const toggleFocusViewBtn = document.getElementById('toggleFocusViewBtn');
      const toggleFocusViewText = document.getElementById('toggleFocusViewText');
      const focusViewFloatingBar = document.getElementById('focusViewFloatingBar');
      const focusTimerToggleBtn = document.getElementById('focusTimerToggleBtn');
      const focusRetryBtn = document.getElementById('focusRetryBtn');
      const focusResetBtn = document.getElementById('focusResetBtn');
      const exitFocusViewBtn = document.getElementById('exitFocusViewBtn');

      let isFocusViewMode = false;

      function setFocusViewMode(enabled) {
        isFocusViewMode = enabled;
        if (enabled) {
          if (mainHeaderEl) mainHeaderEl.classList.add('hidden');
          if (inspectorPanel) {
            inspectorPanel.classList.add('hidden');
            inspectorPanel.classList.remove('flex');
          }
          if (scenarioWindow) scenarioWindow.classList.add('hidden');
          if (commentWindow) commentWindow.classList.add('hidden');
          if (controlOverlayBanner) controlOverlayBanner.classList.add('hidden');
          if (mainWorkspaceArea) {
            mainWorkspaceArea.classList.remove('p-1.5', 'sm:p-2');
            mainWorkspaceArea.classList.add('p-0', 'w-screen', 'h-screen');
          }
          if (canvasContainer) {
            canvasContainer.classList.remove('max-w-[1460px]', 'rounded-xl', 'p-1', 'sm:p-2');
            canvasContainer.classList.add('w-screen', 'h-screen', 'p-0');
          }
          if (focusViewFloatingBar) focusViewFloatingBar.classList.remove('hidden');
          if (typeof syncFloatingControlButton === 'function') {
            syncFloatingControlButton(isControlMode);
          }
          updateScoreboard();
          updateTimerUI();
          showToast('図面拡大表示に切り替えました（Escキーで通常表示へ）');
        } else {
          if (mainHeaderEl) mainHeaderEl.classList.remove('hidden');
          if (inspectorPanel && inspectorOpen) {
            inspectorPanel.classList.remove('hidden');
            inspectorPanel.classList.add('flex');
          }
          if (mainWorkspaceArea) {
            mainWorkspaceArea.classList.add('p-1.5', 'sm:p-2');
            mainWorkspaceArea.classList.remove('p-0', 'w-screen', 'h-screen');
          }
          if (canvasContainer) {
            canvasContainer.classList.add('max-w-[1460px]', 'rounded-xl', 'p-1', 'sm:p-2');
            canvasContainer.classList.remove('w-screen', 'h-screen', 'p-0');
          }
          if (focusViewFloatingBar) focusViewFloatingBar.classList.add('hidden');
          if (controlOverlayBanner) {
            controlOverlayBanner.classList.toggle('hidden', !isControlMode);
          }
        }
      }

      if (toggleFocusViewBtn) {
        toggleFocusViewBtn.addEventListener('click', () => setFocusViewMode(!isFocusViewMode));
      }
      if (exitFocusViewBtn) {
        exitFocusViewBtn.addEventListener('click', () => setFocusViewMode(false));
      }
      if (focusTimerToggleBtn) {
        focusTimerToggleBtn.addEventListener('click', () => toggleTimerBtn.click());
      }
      if (focusRetryBtn) {
        focusRetryBtn.addEventListener('click', () => retryRobotBtn.click());
      }
      if (focusResetBtn) {
        focusResetBtn.addEventListener('click', () => resetObjectsBtn.click());
      }

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isFocusViewMode) {
          setFocusViewMode(false);
        }
      });

