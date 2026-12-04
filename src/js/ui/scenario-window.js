      // ケース検討ウィンドウの開閉・最小化・ドラッグ移動
      let isScenarioWindowOpen = false;
      let isScenarioWindowMinimized = false;

      function setScenarioWindowOpen(open) {
        isScenarioWindowOpen = open;
        if (open) {
          scenarioWindow.classList.remove('hidden');
          openScenarioWindowBtn.classList.remove('bg-white', 'text-gray-700', 'border-gray-300', 'hover:bg-gray-100');
          openScenarioWindowBtn.classList.add('bg-slate-800', 'text-white', 'border-slate-800', 'hover:bg-slate-700');
          renderScenarioViews();
          updateWhatifPreview();
        } else {
          scenarioWindow.classList.add('hidden');
          openScenarioWindowBtn.classList.remove('bg-slate-800', 'text-white', 'border-slate-800', 'hover:bg-slate-700');
          openScenarioWindowBtn.classList.add('bg-white', 'text-gray-700', 'border-gray-300', 'hover:bg-gray-100');
        }
      }

      openScenarioWindowBtn.addEventListener('click', () => setScenarioWindowOpen(!isScenarioWindowOpen));
      closeScenarioWindowBtn.addEventListener('click', () => setScenarioWindowOpen(false));
      minimizeScenarioWindowBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        isScenarioWindowMinimized = !isScenarioWindowMinimized;
        scenarioWindowBody.classList.toggle('hidden', isScenarioWindowMinimized);
      });

      let isDraggingScenarioWin = false;
      let scenarioWinOffsetX = 0;
      let scenarioWinOffsetY = 0;

      scenarioWindowHeader.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        isDraggingScenarioWin = true;
        const rect = scenarioWindow.getBoundingClientRect();
        scenarioWindow.style.left = `${rect.left}px`;
        scenarioWindow.style.top = `${rect.top}px`;
        scenarioWinOffsetX = e.clientX - rect.left;
        scenarioWinOffsetY = e.clientY - rect.top;
        e.preventDefault();
      });

      window.addEventListener('pointermove', (e) => {
        if (!isDraggingScenarioWin) return;
        const maxLeft = Math.max(0, window.innerWidth - scenarioWindow.offsetWidth);
        const maxTop = Math.max(0, window.innerHeight - 44);
        scenarioWindow.style.left = `${Math.max(0, Math.min(maxLeft, e.clientX - scenarioWinOffsetX))}px`;
        scenarioWindow.style.top = `${Math.max(0, Math.min(maxTop, e.clientY - scenarioWinOffsetY))}px`;
      });

      window.addEventListener('pointerup', () => {
        isDraggingScenarioWin = false;
      });

