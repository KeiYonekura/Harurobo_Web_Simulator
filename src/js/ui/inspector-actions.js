      inpRotSpeed.addEventListener('input', () => {
        lblRotSpeed.textContent = `${inpRotSpeed.value} °/s`;
        const r=getSelectedRobot(); if(r)r.maxRotSpeedDeg=Number(inpRotSpeed.value);
      });

      btnQuickHold.addEventListener('click', () => executeHoldAction(getActiveDigitSlotIndex()));
      btnQuickRelease.addEventListener('click', () => executeReleaseAction(false, getActiveDigitSlotIndex()));
      btnQuickReleaseAll.addEventListener('click', () => executeReleaseAction(true, null));

      function setInspectorOpen(open) {
        inspectorOpen = open;
        if (inspectorOpen) {
          inspectorPanel.classList.remove('hidden');
          inspectorPanel.classList.add('flex');
          toggleInspectorText.textContent = 'Inspector: ON';
          toggleInspectorBtn.classList.remove('bg-white', 'text-gray-700', 'border-gray-300', 'hover:bg-gray-100');
          toggleInspectorBtn.classList.add('bg-slate-800', 'text-white', 'border-slate-800', 'hover:bg-slate-700');
        } else {
          inspectorPanel.classList.add('hidden');
          inspectorPanel.classList.remove('flex');
          toggleInspectorText.textContent = 'Inspector: OFF';
          toggleInspectorBtn.classList.remove('bg-slate-800', 'text-white', 'border-slate-800', 'hover:bg-slate-700');
          toggleInspectorBtn.classList.add('bg-white', 'text-gray-700', 'border-gray-300', 'hover:bg-gray-100');
        }
      }

      toggleInspectorBtn.addEventListener('click', () => setInspectorOpen(!inspectorOpen));
      closeInspectorBtn.addEventListener('click', () => setInspectorOpen(false));

