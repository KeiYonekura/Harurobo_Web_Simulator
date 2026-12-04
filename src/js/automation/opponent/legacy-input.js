function autoEnemySupplyApply() { if (autoState.replay || autoState.kind !== 'strategy')
    return; const r = autoRobot(); if (!r)
    return; const team = autoOther(r.team), dest = autoEl('autoEnemyDest').value, b = basketsState.find(b => b.id === dest); if (dest !== 'reserve' && (!b || b.team !== team && b.strategyHeldBy !== team && getFrontHeadZoneOwner(b) !== team))
    return autoStatus('敵の収納先が無効です'); const ids = [...autoEl('autoEnemySupply').selectedOptions].map(o => o.value); let count = 0; for (const id of ids) {
    const s = suppliesState.find(s => s.id === id);
    if (!s || (!autoFreeSupply(s) && s.strategyReservedBy !== team))
        continue;
    removeSupplyFromAllBaskets(id);
    s.vxMm = s.vyMm = 0;
    if (dest === 'reserve') {
        s.strategyReservedBy = team;
    }
    else {
        delete s.strategyReservedBy;
        (b.storedSupplyIds ??= []).push(id);
    }
    count++;
} if (!count)
    return autoStatus('サプライを選択してください'); matchState[team + 'TouchedSupply'] = true; autoEnemyChanged(`敵サプライ ${count} 個取得：${dest === 'reserve' ? '仮保管' : b.label}`); }
function autoEnemyFrontApply() {
    if (autoState.replay || autoState.kind !== 'strategy')
        return;
    const r = autoRobot(), b = basketsState.find(b => b.id === autoEl('autoEnemyFront').value);
    if (!r || !b)
        return autoStatus('フロントを選択してください');
    const team = autoOther(r.team), action = autoEl('autoEnemyAction').value;
    if (autoHeldFront(b) && b.strategyHeldBy !== team || getFrontHeadZoneOwner(b) === r.team)
        return autoStatus('味方保持・設置済みフロントは指定できません');
    const previousHeld = b.strategyHeldBy === team;
    if (action === 'hold') {
        if (!previousHeld) {
            matchState[team + 'FrontLifts'] = (matchState[team + 'FrontLifts'] || 0) + 1;
        }
        b.strategyHeldBy = team;
    }
    else {
        const p = action === 'place' ? autoHZ(b, team) : { x: 903, y: TRENCH_BANDS.find(t => t.num === Number(b.id.split('-').pop())).yMin / 2 + TRENCH_BANDS.find(t => t.num === Number(b.id.split('-').pop())).yMax / 2 };
        if (!p)
            return;
        delete b.strategyHeldBy;
        b.x = p.x;
        b.y = p.y;
        if (action === 'place' && !previousHeld && !b.strategyPlacedBy)
            matchState[team + 'FrontLifts'] = (matchState[team + 'FrontLifts'] || 0) + 1;
        if (action === 'place')
            b.strategyPlacedBy = team;
        else
            delete b.strategyPlacedBy;
    }
    b.vxMm = b.vyMm = 0;
    autoEnemyChanged(`敵 ${b.label}：${action === 'hold' ? '保持' : action === 'place' ? '得点HZに設置' : '中央に戻す'}`);
}
