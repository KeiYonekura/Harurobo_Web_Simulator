      // =========================================================================
      // 操作モード / 編集モード 切替
      // =========================================================================
      function resetAllRobotVelocities() {
        robots.forEach((r) => {
          r.vxMm = 0;
          r.vyMm = 0;
          r.omegaDeg = 0;
          r.isBraking = false;
        });
        updatePhysicsTelemetryUI(getSelectedRobot());
      }

      function setControlMode(enabled) {
        isControlMode = enabled;
        pressedDriveKeys.clear();
        if (!enabled) {
          resetAllRobotVelocities();
          renderRobots();
        }
        if (enabled) {
          // Hide editing-only guides immediately when starting control.
          renderRobots();
          // ドラッグ途中なら解除
          if (activeDragEl) {
            activeDragEl.classList.remove('dragging');
            activeDragEl = null;
            activeDragData = null;
          }
          toggleControlModeBtn.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all bg-rose-600 text-white border-rose-700 hover:bg-rose-700 active:scale-95';
          controlModeIcon.textContent = '■';
          toggleControlModeText.textContent = '操作終了';

          modeStatusBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold text-[11px] bg-emerald-100 text-emerald-900 border border-emerald-400';
          modeStatusDot.className = 'w-2 h-2 rounded-full bg-emerald-500 animate-pulse';
          modeStatusText.textContent = '操作モード中';
          inspectorModeLabel.textContent = '操作モード中';
          inspectorModeLabel.className = 'text-[10px] px-1.5 py-0.5 rounded bg-emerald-700 text-white font-bold';

          editModeGuide.classList.add('hidden');
          controlModeGuide.classList.remove('hidden');
          canvasContainer.classList.add('control-active');
          cadSvg.classList.add('control-mode-svg');
          if (!isFocusViewMode) {
            controlOverlayBanner.classList.remove('hidden');
          } else {
            controlOverlayBanner.classList.add('hidden');
          }

          const r = getSelectedRobot();
          showToast(r ? `操作モード開始: ${r.name}（左クリック収納 / 右クリック放出）` : '操作モードを開始しました');
        } else {
          toggleControlModeBtn.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700 active:scale-95';
          controlModeIcon.textContent = '▶';
          toggleControlModeText.textContent = '操作開始';

          modeStatusBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold text-[11px] bg-gray-200 text-gray-800 border border-gray-300';
          modeStatusDot.className = 'w-2 h-2 rounded-full bg-gray-500';
          modeStatusText.textContent = '編集モード';
          inspectorModeLabel.textContent = '編集モード';
          inspectorModeLabel.className = 'text-[10px] px-1.5 py-0.5 rounded bg-gray-700 text-gray-300';

          editModeGuide.classList.remove('hidden');
          controlModeGuide.classList.add('hidden');
          canvasContainer.classList.remove('control-active');
          cadSvg.classList.remove('control-mode-svg');
          controlOverlayBanner.classList.add('hidden');

          showToast('編集モードに戻りました（ドラッグ配置 / Rキーで放出）');
        }
      }

      toggleControlModeBtn.addEventListener('click', () => setControlMode(!isControlMode));

