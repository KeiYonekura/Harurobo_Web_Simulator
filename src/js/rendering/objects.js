      function getRobotPalette(team) {
        switch (team) {
          case 'red':
            return { fill: '#ef4444', stroke: '#7f1d1d', accent: '#fecaca', badge: '#991b1b', ring: '#dc2626' };
          case 'blue':
            return { fill: '#3b82f6', stroke: '#1e3a8a', accent: '#bfdbfe', badge: '#1e40af', ring: '#2563eb' };
          case 'emerald':
            return { fill: '#10b981', stroke: '#064e3b', accent: '#a7f3d0', badge: '#065f46', ring: '#059669' };
          case 'amber':
          default:
            return { fill: '#f59e0b', stroke: '#78350f', accent: '#fde68a', badge: '#92400e', ring: '#d97706' };
        }
      }

      // バスケットSVG要素生成
      function buildBasketSvgGroup(b, isDetailA, detailTeam='red') {
        const scaleFactor = isDetailA ? DETAIL_A_SCALE : 1;
        const pos = isDetailA ? mainToDetailACoords(b.x, b.y, detailTeam) : { x: b.x, y: b.y };
        const radius = b.radius * scaleFactor;

        const g = createSvgEl('g', {
          class: 'draggable-obj',
          transform: `translate(${pos.x}, ${pos.y})`,
          'data-id': b.id,
          'data-detail-a': isDetailA ? '1' : '0',
          'data-detail-team': isDetailA ? detailTeam : ''
        });
        g._objData = b;

        let fillBg = '#fef3c7';
        let meshUrl = 'url(#meshPatternAmber)';
        let strokeColor = '#b45309';
        let badgeFill = '#92400e';

        if (b.team === 'red') {
          fillBg = '#fee2e2';
          meshUrl = 'url(#meshPatternRed)';
          strokeColor = '#b91c1c';
          badgeFill = '#991b1b';
        } else if (b.team === 'blue') {
          fillBg = '#dbeafe';
          meshUrl = 'url(#meshPatternBlue)';
          strokeColor = '#1d4ed8';
          badgeFill = '#1e40af';
        }

        const isCamp = b.type === 'camp';
        const storedCount = b.storedSupplyIds ? b.storedSupplyIds.length : 0;

        g.appendChild(createSvgEl('circle', {
          cx: 0,
          cy: 0,
          r: radius,
          fill: fillBg,
          'fill-opacity': storedCount > 0 ? '0.88' : '0.78',
          stroke: strokeColor,
          'stroke-width': isCamp ? (isDetailA ? '3' : '2.2') : (isDetailA ? '2.6' : '2')
        }));

        g.appendChild(createSvgEl('circle', {
          cx: 0,
          cy: 0,
          r: radius - 1.5 * scaleFactor,
          fill: meshUrl,
          stroke: strokeColor,
          'stroke-width': isDetailA ? '1.3' : '1',
          'stroke-dasharray': isDetailA ? '5 3' : '3 2'
        }));

        const fontSize = isDetailA ? 11 : 8.5;
        const labelH = isDetailA ? 16 : 12;
        const labelW = b.shortLabel.length * (isDetailA ? 11 : 8.5) + (isDetailA ? 14 : 10);
        g.appendChild(createSvgEl('rect', {
          x: -labelW / 2,
          y: -radius - labelH - 2,
          width: labelW,
          height: labelH,
          rx: 3,
          fill: badgeFill
        }));

        const labelText = createSvgEl('text', {
          x: 0,
          y: -radius - (isDetailA ? 6 : 4.2),
          'text-anchor': 'middle',
          fill: '#ffffff',
          'font-size': String(fontSize),
          'font-weight': '700',
          'font-family': "'Inter', 'Noto Sans JP', sans-serif"
        });
        labelText.textContent = b.shortLabel;
        g.appendChild(labelText);

        if (storedCount > 0) {
          let rCnt = 0;
          let bCnt = 0;
          b.storedSupplyIds.forEach((id) => {
            const sup = suppliesState.find((s) => s.id === id);
            if (!sup) return;
            if (sup.team === 'red') rCnt++;
            else if (sup.team === 'blue') bCnt++;
          });
          const countStr = rCnt > 0 && bCnt > 0
            ? `赤${rCnt} 青${bCnt}`
            : rCnt > 0 ? `赤 ${rCnt}` : `青 ${bCnt}`;

          const cFontSize = isDetailA ? 10 : 8;
          const cW = countStr.length * (isDetailA ? 8.5 : 6.8) + (isDetailA ? 12 : 8);
          const cH = isDetailA ? 15 : 11.5;

          g.appendChild(createSvgEl('rect', {
            x: -cW / 2,
            y: radius + 2,
            width: cW,
            height: cH,
            rx: 3,
            fill: '#111827',
            stroke: '#f59e0b',
            'stroke-width': isDetailA ? '1.2' : '0.8'
          }));

          const cText = createSvgEl('text', {
            x: 0,
            y: radius + 2 + (isDetailA ? 11 : 8.5),
            'text-anchor': 'middle',
            fill: '#fde68a',
            'font-size': String(cFontSize),
            'font-weight': '700',
            'font-family': "'Inter', 'Noto Sans JP', sans-serif"
          });
          cText.textContent = countStr;
          g.appendChild(cText);
        }

        attachDragEvents(g);
        return g;
      }

      // ロボットSVG要素生成
      function buildRobotSvgGroup(r, isDetailA, detailTeam='red') {
        const scaleFactor = isDetailA ? DETAIL_A_SCALE : 1;
        const pos = isDetailA ? mainToDetailACoords(r.x, r.y, detailTeam) : { x: r.x, y: r.y };
        const isSelected = r.id === selectedRobotId;
        const pal = getRobotPalette(r.team);

        const lenPx = r.lengthMm * PX_PER_MM * scaleFactor;
        const widPx = r.widthMm * PX_PER_MM * scaleFactor;
        const armPx = r.armReachMm * PX_PER_MM * scaleFactor;
        const halfL = lenPx / 2;
        const halfW = widPx / 2;

        const g = createSvgEl('g', {
          class: 'draggable-obj',
          transform: `translate(${pos.x}, ${pos.y})`,
          'data-id': r.id,
          'data-detail-a': isDetailA ? '1' : '0',
          'data-detail-team': isDetailA ? detailTeam : ''
        });
        r.label = r.name;
        g._objData = r;

        const rotGroup = createSvgEl('g', {
          transform: `rotate(${r.angle})`
        });

        if (showRobotGuides!==false && r.showTurnCircle && isSelected && !isControlMode && !autoState.running && !autoState.replay) {
          const turnRadius = Math.hypot(halfL + armPx, halfW);
          rotGroup.appendChild(createSvgEl('circle', {
            cx: 0,
            cy: 0,
            r: turnRadius,
            fill: 'none',
            stroke: pal.ring,
            'stroke-width': isDetailA ? '1.3' : '1',
            'stroke-opacity': '0.55',
            class: 'robot-turn-guide'
          }));
        }

        if (armPx > 0) {
          const armBarW = Math.max(4, widPx * 0.14);
          rotGroup.appendChild(createSvgEl('rect', {
            x: halfL,
            y: -halfW + 2,
            width: armPx,
            height: armBarW,
            fill: pal.accent,
            stroke: pal.stroke,
            'stroke-width': '1.2'
          }));
          rotGroup.appendChild(createSvgEl('rect', {
            x: halfL,
            y: halfW - armBarW - 2,
            width: armPx,
            height: armBarW,
            fill: pal.accent,
            stroke: pal.stroke,
            'stroke-width': '1.2'
          }));
          rotGroup.appendChild(createSvgEl('rect', {
            x: halfL + armPx - 3,
            y: -halfW + 2,
            width: 3,
            height: widPx - 4,
            fill: pal.fill,
            stroke: pal.stroke,
            'stroke-width': '1'
          }));
        }

        if (r.shape === 'round') {
          rotGroup.appendChild(createSvgEl('ellipse', {
            cx: 0,
            cy: 0,
            rx: halfL,
            ry: halfW,
            fill: pal.fill,
            'fill-opacity': isDetailA ? '0.68' : '0.82',
            stroke: pal.stroke,
            'stroke-width': '2'
          }));
        } else if (r.shape === 'u_fork') {
          const cutDepth = lenPx * 0.45;
          const sideThick = Math.max(8, widPx * 0.24);
          const pathD = [
            `M ${-halfL} ${-halfW}`,
            `L ${halfL} ${-halfW}`,
            `L ${halfL} ${-halfW + sideThick}`,
            `L ${halfL - cutDepth} ${-halfW + sideThick}`,
            `L ${halfL - cutDepth} ${halfW - sideThick}`,
            `L ${halfL} ${halfW - sideThick}`,
            `L ${halfL} ${halfW}`,
            `L ${-halfL} ${halfW}`,
            'Z'
          ].join(' ');
          rotGroup.appendChild(createSvgEl('path', {
            d: pathD,
            fill: pal.fill,
            'fill-opacity': isDetailA ? '0.68' : '0.82',
            stroke: pal.stroke,
            'stroke-width': '2'
          }));
        } else {
          rotGroup.appendChild(createSvgEl('rect', {
            x: -halfL,
            y: -halfW,
            width: lenPx,
            height: widPx,
            rx: 2,
            fill: pal.fill,
            'fill-opacity': isDetailA ? '0.68' : '0.82',
            stroke: pal.stroke,
            'stroke-width': isDetailA ? '2.2' : '1.8'
          }));

          const triLeg = Math.min(lenPx, widPx) * 0.28;
          const wheelLen = triLeg * 0.96;
          const wheelThick = Math.max(isDetailA ? 6.5 : 3.2, triLeg * 0.30);

          const corners = [
            {
              triPoints: `${-halfL},${-halfW} ${-halfL + triLeg},${-halfW} ${-halfL},${-halfW + triLeg}`,
              cx: -halfL + triLeg * 0.5,
              cy: -halfW + triLeg * 0.5,
              deg: -45
            },
            {
              triPoints: `${halfL},${-halfW} ${halfL - triLeg},${-halfW} ${halfL},${-halfW + triLeg}`,
              cx: halfL - triLeg * 0.5,
              cy: -halfW + triLeg * 0.5,
              deg: 45
            },
            {
              triPoints: `${-halfL},${halfW} ${-halfL + triLeg},${halfW} ${-halfL},${halfW - triLeg}`,
              cx: -halfL + triLeg * 0.5,
              cy: halfW - triLeg * 0.5,
              deg: 45
            },
            {
              triPoints: `${halfL},${halfW} ${halfL - triLeg},${halfW} ${halfL},${halfW - triLeg}`,
              cx: halfL - triLeg * 0.5,
              cy: halfW - triLeg * 0.5,
              deg: -45
            }
          ];

          corners.forEach((c) => {
            rotGroup.appendChild(createSvgEl('polygon', {
              points: c.triPoints,
              fill: '#ffffff',
              'fill-opacity': '0.85',
              stroke: pal.stroke,
              'stroke-width': isDetailA ? '1.3' : '0.9'
            }));

            const wheelG = createSvgEl('g', {
              transform: `translate(${c.cx}, ${c.cy}) rotate(${c.deg})`
            });
            wheelG.appendChild(createSvgEl('rect', {
              x: -wheelLen / 2,
              y: -wheelThick / 2,
              width: wheelLen,
              height: wheelThick,
              rx: isDetailA ? 2 : 1,
              fill: '#111827',
              stroke: '#374151',
              'stroke-width': isDetailA ? '0.9' : '0.5'
            }));
            const rollerCount = 3;
            for (let i = 1; i <= rollerCount; i++) {
              const rx = -wheelLen / 2 + (wheelLen / (rollerCount + 1)) * i;
              wheelG.appendChild(createSvgEl('line', {
                x1: rx,
                y1: -wheelThick / 2 + 0.6,
                x2: rx,
                y2: wheelThick / 2 - 0.6,
                stroke: '#9ca3af',
                'stroke-width': isDetailA ? '1.0' : '0.55'
              }));
            }
            rotGroup.appendChild(wheelG);
            const wheelNum = c.cx > 0 ? (c.cy < 0 ? '1' : '2') : (c.cy < 0 ? '3' : '4');
            const badgeR = isDetailA ? 6.2 : 3.8;
            const numBadgeG = createSvgEl('g', {
              transform: `translate(${c.cx}, ${c.cy}) rotate(${-r.angle})`
            });
            numBadgeG.appendChild(createSvgEl('circle', {
              cx: 0, cy: 0, r: badgeR,
              fill: '#ffffff', stroke: '#111827', 'stroke-width': isDetailA ? '1.1' : '0.75'
            }));
            const numText = createSvgEl('text', {
              x: 0, y: isDetailA ? 2.4 : 1.5,
              'text-anchor': 'middle', fill: '#111827',
              'font-size': isDetailA ? '7.2' : '4.6', 'font-weight': '800'
            });
            numText.textContent = wheelNum;
            numBadgeG.appendChild(numText);
            rotGroup.appendChild(numBadgeG);
          });
        }

        const arrowSize = Math.min(20, Math.max(7, Math.min(lenPx, widPx) * 0.25));
        rotGroup.appendChild(createSvgEl('path', {
          d: `M ${-arrowSize * 0.4} ${-arrowSize * 0.55} L ${arrowSize * 0.7} 0 L ${-arrowSize * 0.4} ${arrowSize * 0.55} Z`,
          fill: '#ffffff',
          stroke: pal.stroke,
          'stroke-width': '1.2'
        }));

        const activeSlotIdx = getActiveDigitSlotIndex();

        // 保持円 (H1, H2...)
        if (r.holders && r.holders.length > 0) {
          r.holders.forEach((h, hIdx) => {
            const hx = h.offsetXMm * PX_PER_MM * scaleFactor;
            const hy = h.offsetYMm * PX_PER_MM * scaleFactor;
            const hr = (h.diameterMm / 2) * PX_PER_MM * scaleFactor;
            const isHolding = Boolean(h.heldSupplyId);
            const isHighlighted = isSelected && activeSlotIdx === hIdx;

            rotGroup.appendChild(createSvgEl('circle', {
              cx: hx, cy: hy, r: hr,
              fill: isHighlighted ? '#fef08a' : (isHolding ? '#d1fae5' : '#cffafe'),
              'fill-opacity': isHighlighted ? '0.75' : (isHolding ? '0.45' : '0.55'),
              stroke: isHighlighted ? '#d97706' : (isHolding ? '#059669' : '#0891b2'),
              'stroke-width': isHighlighted ? (isDetailA ? '3' : '2.2') : (isDetailA ? '2.2' : '1.4'),
              class: 'robot-holder-circle'
            }));

            if (!isHolding) {
              const crossR = Math.min(hr * 0.35, isDetailA ? 5 : 2.5);
              rotGroup.appendChild(createSvgEl('line', {
                x1: hx - crossR, y1: hy, x2: hx + crossR, y2: hy,
                stroke: '#0e7490', 'stroke-width': isDetailA ? '1.1' : '0.7'
              }));
              rotGroup.appendChild(createSvgEl('line', {
                x1: hx, y1: hy - crossR, x2: hx, y2: hy + crossR,
                stroke: '#0e7490', 'stroke-width': isDetailA ? '1.1' : '0.7'
              }));
            }

            const hLabel = createSvgEl('text', {
              x: hx,
              y: hy - hr - (isDetailA ? 3 : 1.5),
              'text-anchor': 'middle',
              fill: isHighlighted ? '#b45309' : (isHolding ? '#047857' : '#0e7490'),
              'font-size': isDetailA ? '9.5' : '6.5',
              'font-weight': '800',
              'font-family': "'Inter', sans-serif"
            });
            hLabel.textContent = `H${hIdx + 1}`;
            rotGroup.appendChild(hLabel);
          });
        }

        // 排出円 (R1, R2...)
        if (r.releasers && r.releasers.length > 0) {
          r.releasers.forEach((rel, rIdx) => {
            const rx = rel.offsetXMm * PX_PER_MM * scaleFactor;
            const ry = rel.offsetYMm * PX_PER_MM * scaleFactor;
            const rr = (rel.diameterMm / 2) * PX_PER_MM * scaleFactor;
            const isHighlighted = isSelected && activeSlotIdx === rIdx;

            rotGroup.appendChild(createSvgEl('circle', {
              cx: rx, cy: ry, r: rr,
              fill: isHighlighted ? '#fef08a' : '#f3e8ff',
              'fill-opacity': isHighlighted ? '0.75' : '0.45',
              stroke: isHighlighted ? '#d97706' : '#9333ea',
              'stroke-width': isHighlighted ? (isDetailA ? '3' : '2.2') : (isDetailA ? '2.2' : '1.4'),
              class: 'robot-release-circle'
            }));

            const markR = Math.min(rr * 0.32, isDetailA ? 4.5 : 2.2);
            rotGroup.appendChild(createSvgEl('line', {
              x1: rx - markR, y1: ry - markR, x2: rx + markR, y2: ry + markR,
              stroke: '#7e22ce', 'stroke-width': isDetailA ? '1.2' : '0.75'
            }));
            rotGroup.appendChild(createSvgEl('line', {
              x1: rx - markR, y1: ry + markR, x2: rx + markR, y2: ry - markR,
              stroke: '#7e22ce', 'stroke-width': isDetailA ? '1.2' : '0.75'
            }));

            const rLabel = createSvgEl('text', {
              x: rx,
              y: ry - rr - (isDetailA ? 3 : 1.5),
              'text-anchor': 'middle',
              fill: isHighlighted ? '#b45309' : '#7e22ce',
              'font-size': isDetailA ? '9.5' : '6.5',
              'font-weight': '800',
              'font-family': "'Inter', sans-serif"
            });
            rLabel.textContent = `R${rIdx + 1}`;
            rotGroup.appendChild(rLabel);
          });
        }

        g.appendChild(rotGroup);

        // 慣性・速度ベクトルの可視化（走行中）
        const curSpeedMm = Math.hypot(r.vxMm || 0, r.vyMm || 0);
        if (curSpeedMm > 25) {
          const vecScale = 0.018 * scaleFactor;
          const vecLen = Math.min(85 * scaleFactor, Math.max(12 * scaleFactor, curSpeedMm * vecScale));
          const ux = (r.vxMm || 0) / curSpeedMm;
          const uy = (r.vyMm || 0) / curSpeedMm;
          const vx2 = ux * vecLen;
          const vy2 = uy * vecLen;
          const vecColor = r.isBraking ? '#f43f5e' : '#10b981';

          g.appendChild(createSvgEl('line', {
            x1: 0, y1: 0, x2: vx2, y2: vy2,
            stroke: vecColor,
            'stroke-width': isDetailA ? '3' : '2',
            'stroke-linecap': 'round',
            'stroke-opacity': '0.9'
          }));
          const headSize = isDetailA ? 8 : 5.5;
          const ang = Math.atan2(vy2, vx2);
          const hx1 = vx2 - headSize * Math.cos(ang - 0.5);
          const hy1 = vy2 - headSize * Math.sin(ang - 0.5);
          const hx2 = vx2 - headSize * Math.cos(ang + 0.5);
          const hy2 = vy2 - headSize * Math.sin(ang + 0.5);
          g.appendChild(createSvgEl('polygon', {
            points: `${vx2},${vy2} ${hx1},${hy1} ${hx2},${hy2}`,
            fill: vecColor,
            'fill-opacity': '0.95'
          }));
        }

        const maxExtentY = Math.max(halfL + armPx, halfW);
        const nameW = Math.max(54, r.name.length * 8.5 + 12);
        const nameBadge = createSvgEl('rect', {
          x: -nameW / 2,
          y: -maxExtentY - 17,
          width: nameW,
          height: 13,
          rx: 3,
          fill: isSelected ? '#111827' : pal.badge,
          stroke: isSelected ? (isControlMode ? '#10b981' : '#f59e0b') : 'none',
          'stroke-width': isSelected ? '1.2' : '0'
        });
        const nameText = createSvgEl('text', {
          x: 0,
          y: -maxExtentY - 7.5,
          'text-anchor': 'middle',
          fill: '#ffffff',
          'font-size': '8.5',
          'font-weight': '700',
          'font-family': "'Inter', 'Noto Sans JP', sans-serif"
        });
        nameText.textContent = r.name;
        g.appendChild(nameBadge);
        g.appendChild(nameText);

        if (r.showDims) {
          const dimStr = r.armReachMm > 0
            ? `${r.widthMm}×${r.lengthMm}+${r.armReachMm}`
            : `${r.widthMm}×${r.lengthMm}mm`;
          const dimText = createSvgEl('text', {
            x: 0,
            y: maxExtentY + 11,
            'text-anchor': 'middle',
            fill: '#111827',
            'font-size': '8.5',
            'font-weight': '700',
            'font-family': "'Inter', monospace"
          });
          dimText.textContent = dimStr;
          g.appendChild(dimText);
        }

        attachDragEvents(g);
        return g;
      }

      // サプライSVG要素生成
      function buildSupplySvgGroup(s, isDetailA, detailTeam='red') {
        const scaleFactor = isDetailA ? DETAIL_A_SCALE : 1;
        const basket = findBasketStoringSupply(s.id);
        const isStored = Boolean(basket);
        const slot = basket ? getStoredSlotOffset(basket.storedSupplyIds.indexOf(s.id), basket.storedSupplyIds.length, basket.radius, s.radius) : null;
        const x = slot ? basket.x + slot.dx : s.x;
        const y = slot ? basket.y + slot.dy : s.y;
        const pos = isDetailA ? mainToDetailACoords(x, y, detailTeam) : { x, y };
        const radius = (slot ? slot.drawRadius : s.radius) * scaleFactor;

        const g = createSvgEl('g', {
          class: 'draggable-obj',
          transform: `translate(${pos.x}, ${pos.y})`,
          'data-id': s.id,
          'data-detail-a': isDetailA ? '1' : '0',
          'data-detail-team': isDetailA ? detailTeam : ''
        });
        g._objData = s;

        const isRed = s.team === 'red';
        const mainFill = isRed ? '#ef4444' : '#3b82f6';
        const borderStroke = isRed ? '#7f1d1d' : '#1e3a8a';

        g.appendChild(createSvgEl('circle', {
          cx: 0,
          cy: 0,
          r: radius,
          fill: mainFill,
          stroke: borderStroke,
          'stroke-width': isStored ? Math.min(radius * .24, isDetailA ? 1.2 : .6) : (isDetailA ? 1.6 : 1.15)
        }));

        g.appendChild(createSvgEl('circle', {
          cx: -radius * 0.32,
          cy: -radius * 0.32,
          r: radius * 0.3,
          fill: '#ffffff',
          'fill-opacity': '0.78'
        }));

        if(showSupplyNumbers){const text=createSvgEl('text',{class:'supply-number',x:0,y:-radius-(isDetailA?3:1.5),'text-anchor':'middle','font-size':isDetailA?12:8,'font-weight':700,fill:borderStroke,stroke:'#fff','stroke-width':isDetailA?2:1.5,'paint-order':'stroke','pointer-events':'none'});text.textContent=supplyNumber(s);g.append(text);}
        attachDragEvents(g);
        return g;
      }

      function renderDetailAView() {
        const solo=autoState.running&&!duelActive()?autoRobot()?.team:null;
        const layout=detailLayout(solo);
        for(const team of ['red','blue']){
          const letter=team==='red'?'a':'b',upper=letter.toUpperCase();
          const group=document.getElementById(`detail-${letter}-geometry`), layer=document.getElementById(`detail-${letter}-objects-layer`);
          const callout=document.getElementById(`callout-circle-${letter}`), item=layout.find(o=>o.team===team);
          group.style.display=item?'':'none';callout.style.display=item?'':'none';
          if(!item){layer.replaceChildren();continue;}
          group.setAttribute('transform',`translate(${item.dx},${item.dy})`);
          const focus=getDetailAFocus(team,robots,selectedRobotId,detailTrackedIds());
          document.getElementById(`detail-${letter}-field-transform`).setAttribute('transform',`translate(${DETAIL_A_CLIP_CENTER.x-focus.x*DETAIL_A_SCALE},${DETAIL_A_CLIP_CENTER.y-focus.y*DETAIL_A_SCALE}) scale(${DETAIL_A_SCALE})`);
          const {xMm,yMm}=svgToFieldMm(focus.x,focus.y);
          document.getElementById(`detail${upper}Subtitle`).textContent=focus.robot?`追従対象: ${focus.robot.name}`:'追従対象: スタートゾーン（ロボットなし）';
          document.getElementById(`detail${upper}CoordsLabel`).textContent=`中心: X ${xMm} mm, Y ${yMm} mm`;
          const suffix=team==='red'?'':'B',ring=document.getElementById('calloutCircleRing'+suffix),line=document.getElementById('calloutLeaderLine'+suffix),label=document.getElementById('calloutLabel'+upper);
          const rad=DETAIL_A_CLIP_RADIUS/DETAIL_A_SCALE,diag=rad*.7071,dir=team==='red'?-1:1;
          for(const [k,v] of Object.entries({cx:focus.x,cy:focus.y,r:rad}))ring.setAttribute(k,v);
          const x1=focus.x+dir*diag,y1=focus.y-diag,x2=x1+dir*18,y2=y1-18;
          for(const [k,v] of Object.entries({x1,y1,x2,y2}))line.setAttribute(k,v);
          label.setAttribute('x',x2+dir*4);label.setAttribute('y',y2-2);label.setAttribute('text-anchor',team==='red'?'end':'start');
          layer.replaceChildren();
          const nearby=(o,margin)=>Math.hypot(o.x-focus.x,o.y-focus.y)*DETAIL_A_SCALE<=DETAIL_A_CLIP_RADIUS+margin;
          for(const b of basketsState)if(!b.strategyHeldBy&&nearby(b,80))layer.append(buildBasketSvgGroup(b,true,team));
          for(const r of robots)if(r.visible&&(!solo||r.team===solo)&&nearby(r,200))layer.append(buildRobotSvgGroup(r,true,team));
          for(const s of suppliesState)if(!s.strategyReservedBy&&!findBasketStoringSupply(s.id)?.strategyHeldBy&&nearby(s,40))layer.append(buildSupplySvgGroup(s,true,team));
        }
      }

      function renderRobots() {
        syncHeldSupplies();
        syncCarriedFronts();
        renderWallsLayer();
        robotsLayer.innerHTML = '';
        robots.forEach((r) => {
          if (!r.visible || (autoState.running && !duelActive() && autoRobot()?.team !== r.team)) return;
          robotsLayer.appendChild(buildRobotSvgGroup(r, false));
        });
        renderDetailAView();
      }

      function renderFieldObjects() {
        syncStoredSupplies();
        basketsLayer.innerHTML = '';
        suppliesLayer.innerHTML = '';

        basketsState.forEach((b) => {
          if (b.strategyHeldBy) return;
          basketsLayer.appendChild(buildBasketSvgGroup(b, false));
        });

        suppliesState.forEach((s) => {
          if (s.strategyReservedBy || findBasketStoringSupply(s.id)?.strategyHeldBy) return;
          suppliesLayer.appendChild(buildSupplySvgGroup(s, false));
        });

        renderDetailAView();
      }

