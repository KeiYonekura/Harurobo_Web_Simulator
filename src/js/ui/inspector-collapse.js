      // インスペクターウィンドウの各メニュー詳細の折りたたみ＆一括開閉
      function initInspectorCollapsibleSections() {
        const scrollContainer = inspectorPanel.querySelector('.inspector-scroll');
        if (!scrollContainer) return;

        const directCards = Array.from(scrollContainer.children).filter((el) => el.id !== 'robotInspectorFields');
        const subCards = robotInspectorFields ? Array.from(robotInspectorFields.children) : [];
        const allCards = [...directCards, ...subCards];

        const defaultCollapsedTitles = [
          '公式ルール2.00',
          'Field Walls',
          'Physics & Inertia',
          'Supply Holders',
          'Supply Releasers',
          'Front Holders',
          'Dimensions & Mechanism'
        ];

        const sectionControllers = [];

        allCards.forEach((card) => {
          const children = Array.from(card.children);
          if (children.length < 2) return;
          const headerEl = children[0];
          const bodyEls = children.slice(1);

          const bodyWrapper = document.createElement('div');
          bodyWrapper.className = 'inspector-sec-body space-y-2.5 pt-0.5';
          bodyEls.forEach((el) => bodyWrapper.appendChild(el));
          card.appendChild(bodyWrapper);

          const chevron = document.createElement('span');
          chevron.className = 'inspector-chevron text-[10px] text-gray-400 font-mono mr-1 inline-block';
          chevron.textContent = '▼';
          headerEl.insertBefore(chevron, headerEl.firstChild);
          headerEl.classList.add('cursor-pointer', 'select-none');

          let collapsed = true;

          function setCollapsed(state) {
            collapsed = state;
            if (collapsed) {
              bodyWrapper.classList.add('hidden');
              chevron.textContent = '▶';
              headerEl.classList.remove('border-b', 'border-gray-700', 'pb-1.5');
            } else {
              bodyWrapper.classList.remove('hidden');
              chevron.textContent = '▼';
              headerEl.classList.add('border-b', 'border-gray-700', 'pb-1.5');
            }
          }

          headerEl.addEventListener('click', (e) => {
            if (e.target.closest('button, input, label, select')) return;
            setCollapsed(!collapsed);
          });

          setCollapsed(collapsed);
          sectionControllers.push({ card, setCollapsed, isCollapsed: () => collapsed });
        });

        if (toggleAllInspectorSectionsBtn) {
          toggleAllInspectorSectionsBtn.addEventListener('click', () => {
            const visible = sectionControllers.filter(c => !c.card.hidden && !c.card.closest('[hidden], .hidden'));
            const anyOpen = visible.some((c) => !c.isCollapsed());
            visible.forEach((c) => c.setCollapsed(anyOpen));
            showToast(anyOpen ? 'インスペクターのメニュー詳細をすべて閉じました' : 'インスペクターのメニュー詳細をすべて開きました');
          });
        }
      }

      initInspectorCollapsibleSections();

