function autoApplyTask(r, t) {
    const h = (r.holders || []).find(h => h.id === t.slot), fh = (r.frontHolders || []).find(h => h.id === t.slot), b = basketsState.find(b => b.id === t.id), s = suppliesState.find(s => s.id === t.id);
    if (t.kind === 'pickup') {
        if (!h || h.heldSupplyId || !s || !autoFreeSupply(s) || s.team !== r.team || !pickupContact(r,h,s) || (autoState.running && !autoPickupPoseSafe(r,h,s,r)))
            return false;
        h.heldSupplyId = s.id;
        s.vxMm = s.vyMm = 0;
        matchState[r.team + 'TouchedSupply'] = true;
    }
    if (t.kind === 'deposit') {
        const rel = (r.releasers || []).find(h => h.id === t.release);
        const sup = suppliesState.find(s => s.id === h?.heldSupplyId);
        if (!sup || !b || !rel || (duelActive()&&(sup.team!==r.team||(b.type==='camp'&&b.team!==r.team))) || b.strategyHeldBy || autoHeldFront(b) || (b.type==='front' && getFrontHeadZoneOwner(b)!==r.team) || AutoPath.distance(getReleaserWorldPos(r, rel), b) > autoDepositReach(b,rel,sup.radius)+1e-7)
            return false;
        h.heldSupplyId = null;
        removeSupplyFromAllBaskets(sup.id);
        (b.storedSupplyIds ??= []).push(sup.id);
        sup.vxMm = sup.vyMm = 0;
    }
    if (t.kind === 'lift') {
        if (!fh || fh.heldFrontId || !b || b.type!=='front' || !circleWallFree(getLocalCircleWorldPos(r,fh).x,getLocalCircleWorldPos(r,fh).y,b.radius) || autoHeldFront(b) || getFrontHeadZoneOwner(b) === r.team || autoBandLocked(autoFrontNum(b),r.team) || robotHasFront(r) || !frontLiftCredits(r.team) || !pickupContact(r,fh,b))
            return false;
        if(duelActive()&&!duelFrontInside(b,getLocalCircleWorldPos(r,fh)))return false;
        fh.heldFrontId = b.id;
        r.carriedFrontId = b.id;
        matchState[r.team + 'FrontLifts'] = (matchState[r.team + 'FrontLifts'] || 0) + 1;
        b.vxMm = b.vyMm = 0;
    }
    if (t.kind === 'place') {
        if (!b || !fh || fh.heldFrontId !== b.id)
            return false;
        syncCarriedFronts();
        if (getFrontHeadZoneOwner(b) !== r.team)
            return false;
        fh.heldFrontId = null;
        r.carriedFrontId = null;
        b.vxMm = b.vyMm = 0;
    }
    renderFieldObjects();
    renderRobots();
    syncInspectorUI();
    updateScoreboard();
    return true;
}
