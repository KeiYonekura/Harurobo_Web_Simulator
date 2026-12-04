      function syncDimensionDisplay() {
        if (showDimensions) {
          dimensionsLayer.style.display = 'inline';
          toggleDimText.textContent = '寸法線: ON';
          dimStatusDot.classList.remove('bg-gray-400');
          dimStatusDot.classList.add('bg-emerald-400');
          toggleDimBtn.classList.remove('bg-white', 'text-gray-700', 'border-gray-300', 'hover:bg-gray-100');
          toggleDimBtn.classList.add('bg-slate-800', 'text-white', 'border-slate-800', 'hover:bg-slate-700');
        } else {
          dimensionsLayer.style.display = 'none';
          toggleDimText.textContent = '寸法線: OFF';
          dimStatusDot.classList.remove('bg-emerald-400');
          dimStatusDot.classList.add('bg-gray-400');
          toggleDimBtn.classList.remove('bg-slate-800', 'text-white', 'border-slate-800', 'hover:bg-slate-700');
          toggleDimBtn.classList.add('bg-white', 'text-gray-700', 'border-gray-300', 'hover:bg-gray-100');
        }
      }
      toggleDimBtn.addEventListener('click', () => { showDimensions = !showDimensions; syncDimensionDisplay(); });
      syncDimensionDisplay();

