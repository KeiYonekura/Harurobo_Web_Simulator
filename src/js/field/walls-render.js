      // =========================================================================
      // 木枠（壁）レンダリング ＆ 2D物理衝突エンジン（SAT OBB/円 vs AABB）
      // =========================================================================
      let wallHitClearTimer = null;

      function renderWallsLayer() {
        if (!wallsPhysicsLayer) return;
        wallsPhysicsLayer.innerHTML = '';
        const now = performance.now();
        const isWood = wallConfig.style === 'wood';
        let anyActiveHit = false;

        FIELD_WALLS.forEach((w) => {
          const lastHit = wallHitTimestamps[w.id];
          const isHit = typeof lastHit === 'number' && (now - lastHit) < 320;
          if (isHit) anyActiveHit = true;

          if (w.kind === 'outer') {
            wallsPhysicsLayer.appendChild(createSvgEl('rect', {
              x: w.x,
              y: w.y,
              width: w.w,
              height: w.h,
              fill: isHit ? '#d97706' : (isWood ? '#9c6635' : 'none'),
              'fill-opacity': isHit ? '0.92' : (isWood ? '0.92' : '0'),
              stroke: isHit ? '#78350f' : (isWood ? '#6b4220' : '#000000'),
              'stroke-width': isHit ? '1.6' : (isWood ? '0.8' : '0.4')
            }));
          } else {
            // 中央木枠エンクロージャー（外周38mmが木枠、内側は空洞だがロボット進入不可の剛体領域）
            const g = createSvgEl('g', {});
            const t = 3.72;
            const frameFill = isHit ? '#d97706' : (isWood ? '#9c6635' : '#f9fafb');
            const frameStroke = isHit ? '#78350f' : (isWood ? '#6b4220' : '#000000');

            // 内部領域（木枠の内側：茶色トーンで統一）
            g.appendChild(createSvgEl('rect', {
              x: w.x + t,
              y: w.y + t,
              width: w.w - t * 2,
              height: w.h - t * 2,
              fill: isHit ? '#fef3c7' : (isWood ? '#f3e9dc' : '#ffffff'),
              'fill-opacity': isWood ? '0.85' : '0.4',
              stroke: frameStroke,
              'stroke-width': '0.8'
            }));

            // 4辺の木枠（幅38mm）
            const borders = [
              { x: w.x, y: w.y, width: w.w, height: t },
              { x: w.x, y: w.y + w.h - t, width: w.w, height: t },
              { x: w.x, y: w.y, width: t, height: w.h },
              { x: w.x + w.w - t, y: w.y, width: t, height: w.h }
            ];
            borders.forEach((b) => {
              g.appendChild(createSvgEl('rect', {
                x: b.x,
                y: b.y,
                width: b.width,
                height: b.height,
                fill: frameFill,
                'fill-opacity': isHit ? '0.95' : (isWood ? '0.94' : '0.15'),
                stroke: frameStroke,
                'stroke-width': isHit ? '1.2' : '0.6'
              }));
            });

            if (isWood) {
              const lbl = createSvgEl('text', {
                x: w.x + w.w / 2,
                y: w.y + w.h / 2 + 3,
                'text-anchor': 'middle',
                fill: isHit ? '#92400e' : '#7c4f24',
                'fill-opacity': '0.78',
                'font-size': '9',
                'font-weight': '700',
                'font-family': "'Inter', 'Noto Sans JP', sans-serif"
              });
              lbl.textContent = '木枠エンクロージャー (H89mm)';
              g.appendChild(lbl);
            }
            wallsPhysicsLayer.appendChild(g);
          }
        });

        if (anyActiveHit) {
          if (wallHitClearTimer) clearTimeout(wallHitClearTimer);
          wallHitClearTimer = setTimeout(() => {
            renderWallsLayer();
            renderDetailAView();
          }, 340);
        }
      }

