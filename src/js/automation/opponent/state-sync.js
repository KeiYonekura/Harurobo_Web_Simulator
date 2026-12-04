function autoRefreshEnemy() {
    if(duelSecondaryContext)return;
    const r = autoRobot() || robots.find(r => r.id === autoEl('autoRobot').value);
    if (!r)
        return;
    const enemy = autoOther(r.team);
    autoEl('autoEnemyTeam').textContent = enemy === 'red' ? '赤' : '青';
    const sup = autoEl('autoEnemySupply'), dest = autoEl('autoEnemyDest'), front = autoEl('autoEnemyFront');
    const chosenSup = [...sup.selectedOptions].map(o => o.value), chosenDest = dest.value, chosenFront = front.value;
    sup.replaceChildren();
    dest.replaceChildren();
    front.replaceChildren();
    const add = (el, value, label) => el.add(new Option(label, value));
    suppliesState.filter(s => s.strategyReservedBy === enemy || autoFreeSupply(s)).sort((a, b) => Number(b.team === enemy) - Number(a.team === enemy)).forEach(s => add(sup, s.id, s.label + (s.strategyReservedBy ? '（取得済）' : s.team !== enemy ? '（味方色・仮定）' : '')));
    add(dest, 'reserve', '取得のみ（仮保管・得点なし）');
    add(dest, 'camp-' + enemy, '敵キャンプ');
    basketsState.filter(b => b.type === 'front' && (b.strategyHeldBy === enemy || getFrontHeadZoneOwner(b) === enemy)).forEach(b => add(dest, b.id, b.label + ' に収納'));
    basketsState.filter(b => b.type === 'front' && (b.strategyHeldBy === enemy || !autoHeldFront(b) && getFrontHeadZoneOwner(b) !== r.team)).forEach(b => add(front, b.id, b.label + (b.strategyHeldBy ? '（敵保持）' : getFrontHeadZoneOwner(b) === enemy ? '（敵HZ）' : '（未確保）')));
    for (const o of sup.options)
        o.selected = chosenSup.includes(o.value);
    if ([...dest.options].some(o => o.value === chosenDest))
        dest.value = chosenDest;
    if ([...front.options].some(o => o.value === chosenFront))
        front.value = chosenFront;
    const acquired = suppliesState.filter(s => { const b = findBasketStoringSupply(s.id); return s.strategyReservedBy === enemy || robots.some(o => o.team === enemy && (o.holders || []).some(h => h.heldSupplyId === s.id)) || b && (b.team === enemy || b.strategyHeldBy === enemy || getFrontHeadZoneOwner(b) === enemy); }).length;
    autoEl('autoEnemySummary').textContent = `取得・収納済 ${acquired} 個／仮保管 ${suppliesState.filter(s => s.strategyReservedBy === enemy).length} 個／敵保持フロント ${basketsState.filter(b => b.strategyHeldBy === enemy).length} 個／敵HZ ${basketsState.filter(b => b.type === 'front' && getFrontHeadZoneOwner(b) === enemy && !autoHeldFront(b)).length} 個`;
    autoUpdateKeyStatus();
}
function autoRefreshRobots() { const el = autoEl('autoRobot'), current = autoState.running ? autoState.robotId : el.value || selectedRobotId; el.replaceChildren(); robots.filter(r => r.visible).forEach(r => el.add(new Option(r.name, r.id))); if ([...el.options].some(o => o.value === current))
    el.value = current; if (!autoState.running)
    autoState.robotId = el.value; autoRefreshEnemy(); duelRefreshUI(); }
function autoEnemyChanged(text) { renderFieldObjects(); renderRobots(); syncInspectorUI(); updateScoreboard(); autoRefreshEnemy(); autoEvent(text); if (autoState.running) {
    autoRecord(true);
    if (autoState.kind === 'strategy')
        autoRequestReplan();
}
else if (!autoEl('autoStart').disabled)
    autoPreview(); }
