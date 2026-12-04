function autoDraw() { if(duelInController)return;const layer = autoEl('auto-path-layer'); layer.replaceChildren(); autoDrawRestrictions(layer); if (!autoEl('autoShowTrace').checked)
    return; const line = (points, color, dash, width) => { if (points.length < 2)
    return; layer.append(createSvgEl('polyline', { points: points.map(p => `${p.x},${p.y}`).join(' '), fill: 'none', stroke: color, 'stroke-width': width, 'stroke-dasharray': dash, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' })); }; if(duelActive()||duelLastIds.length){if(!autoState.replay)for(const item of duelTraces())line(item.points,item.color,'',2.8);return;} if(!autoState.replay)line(autoState.trace, '#0891b2', '', 2); const r = autoRobot(); if (r)
    line([{ x: r.x, y: r.y }, ...autoState.path], '#7c3aed', '6 4', 2.5); if (autoState.goal)
    layer.append(createSvgEl('circle', { cx: autoState.goal.x, cy: autoState.goal.y, r: 5, fill: 'none', stroke: '#7c3aed', 'stroke-width': 2 })); }
