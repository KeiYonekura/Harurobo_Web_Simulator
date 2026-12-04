// When the enemy changes the board, decelerate on the existing heading before
// choosing a different route. A newly prohibited area or collision can force a safety stop.
function autoRequestReplan(){
    const r=autoRobot();if(!r)return autoPlanNext();
    if(TRENCH_BANDS.some(b=>autoBandLocked(b.num,r.team)&&autoOverlapBand(r,b))){r.vxMm=r.vyMm=r.omegaDeg=0;return autoPlanNext();}
    if(Math.hypot(r.vxMm||0,r.vyMm||0)>1e-6||Math.abs(r.omegaDeg||0)>1e-6){autoState.task={kind:'brakeReplan',label:'減速して再計画'};autoState.path=[];autoState.goal=null;autoStatus('減速して再計画');autoDraw();}
    else autoPlanNext();
}
function autoBrakeReplanTick(r,dt){
    const l=motionLimits(r),v=Math.hypot(r.vxMm||0,r.vyMm||0),n=Math.max(0,v-l.brake*dt),ratio=v?n/v:0;
    const w=Math.sign(r.omegaDeg||0)*Math.max(0,Math.abs(r.omegaDeg||0)-l.rotBrake*dt);
    const old={x:r.x,y:r.y,angle:r.angle},next={x:r.x+(r.vxMm||0)*ratio*PX_PER_MM*dt,y:r.y+(r.vyMm||0)*ratio*PX_PER_MM*dt,angle:r.angle+w*dt};
    const world=autoWorld(r,null,null,Math.abs(w)>1e-8?autoTurnFoot(r,next.angle):null);
    if(AutoPath.free(old,next,world)&&carriedSweepFree(r,old,next)&&duelCarriedLegal(r,next)){
        const steps=Math.max(1,Math.ceil(Math.max(AutoPath.distance(old,next)/1.2,Math.abs(w*dt)/1.5)));let ok=true;
        for(let i=1;i<=steps;i++){const prior={x:r.x,y:r.y,angle:r.angle};Object.assign(r,{x:old.x+(next.x-old.x)*i/steps,y:old.y+(next.y-old.y)*i/steps,angle:old.angle+(next.angle-old.angle)*i/steps});if(autoSupplyContact(r,{kind:'route'},(r.vxMm||0)*ratio,(r.vyMm||0)*ratio,w)==='blocked'){Object.assign(r,prior);ok=false;break;}}
        if(ok){r.vxMm*=ratio;r.vyMm*=ratio;r.omegaDeg=w;}else r.vxMm=r.vyMm=r.omegaDeg=0;
    }else r.vxMm=r.vyMm=r.omegaDeg=0;
    r.isBraking=true;renderRobots();autoRecord();
    if(Math.hypot(r.vxMm,r.vyMm)<1e-6&&Math.abs(r.omegaDeg)<1e-6)autoPlanNext();
}
