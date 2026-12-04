// Two controller contexts share only the physical board and match clock.
// No planner reads the other controller's tasks, queue, target or future path.
var duelOpponent=null,duelSecondaryContext=false,duelInController=false,duelRecordRequested=false,duelStopReason=null;
var duelLastIds=[],duelTraceMap=new Map(),duelEvents=[],duelStepIndex=0;
function duelActive(){return !!duelOpponent;}
function duelModeEnabled(){return autoState.kind==='strategy'&&enemySchedule.physical;}
function duelSelectedEnemy(){if(duelSecondaryContext)return autoRobot();const r=autoRobot()||robots.find(r=>r.id===autoEl('autoRobot').value);if(!r)return null;const candidates=robots.filter(o=>o.visible&&o.team===autoOther(r.team));return candidates.find(o=>o.id===enemySchedule.robotId)||candidates[0]||null;}
function duelIds(){return duelLastIds.slice();}
function duelClear(){duelOpponent=null;duelLastIds=[];duelTraceMap=new Map();duelEvents=[];duelStepIndex=0;}
function duelTraceColor(team){return team==='red'?'#b91c1c':'#1d4ed8';}
function duelTraceSample(){for(const id of duelLastIds){const r=robots.find(o=>o.id===id);if(!r)continue;let t=duelTraceMap.get(id);if(!t){t={color:duelTraceColor(r.team),points:[]};duelTraceMap.set(id,t);}const p=t.points.at(-1);if(!p||AutoPath.distance(p,r)>.15)t.points.push({x:r.x,y:r.y});}}
function duelTraces(){return [...duelTraceMap.values()];}
function duelReplayTraces(frames,frame,id){if(frame.duelRobotIds?.length!==2)return replayTraceAt(frames,frame,id);return frame.duelRobotIds.map(id=>({color:duelTraceColor(frame.board.robots.find(r=>r.id===id)?.team),points:replayTraceAt(frames,frame,id)}));}
function duelWithEnemy(fn){
    const d=duelOpponent;if(!d)return;
    const main=autoState,queue=allySchedule;
    autoState=d.state;allySchedule=d.queue;duelSecondaryContext=true;
    try{return fn();}finally{duelSecondaryContext=false;autoState=main;allySchedule=queue;}
}
function duelBegin(r){
    duelClear();if(!duelModeEnabled())return;
    const o=duelSelectedEnemy();if(!o)return;
    const rows=deepClone(enemyScheduleSort([...enemySchedule.rows]));
    const run=enemySchedule.enabled&&rows.length?{rows,index:0,active:null,finished:false}:null;
    enemySchedule.status.clear();enemySchedule.run=run;
    duelOpponent={state:{running:true,kind:'strategy',robotId:o.id,path:[],goal:null,task:null,trace:[],log:[],elapsed:0,lastSample:0,events:[],replay:false},queue:{rows,enabled:!!run,run,status:enemySchedule.status,locked:true}};
    duelLastIds=[r.id,o.id];o.vxMm=o.vyMm=o.omegaDeg=0;
    duelTraceSample();duelWithEnemy(()=>autoPlanNext());duelRefreshUI();duelTelemetry();enemyScheduleUpdateStatuses();
}
function duelEnd(){
    if(!duelOpponent)return;
    duelTraceSample();const o=robots.find(r=>r.id===duelOpponent.state.robotId);if(o)o.vxMm=o.vyMm=o.omegaDeg=0;
    const run=duelOpponent.queue.run;if(run)for(const a of run.rows.slice(run.index))enemySchedule.status.set(a.id,{state:run.active?.id===a.id&&run.finished?'done':'cancelled',message:'試合停止'});
    enemySchedule.run=null;duelOpponent=null;enemyScheduleUpdateStatuses();autoEl('duelStatus').textContent='両機体停止';duelTelemetry();
}
function autoTick(dt){
    if(!duelActive())return autoControllerTick(dt);
    if(!autoState.running)return;
    if(!isControlMode||matchState.possessionWinner||matchState.timerRemainingSec<=0)return autoStop(matchState.possessionWinner?'ポゼッション達成・試合終了':'自動運転終了');
    if(!matchState.timerRunning){for(const id of duelLastIds){const r=robots.find(r=>r.id===id);if(r)r.vxMm=r.vyMm=r.omegaDeg=0;}duelTelemetry();return;}
    const main=autoState;dt=Math.min(dt,180-main.elapsed,matchState.timerRemainingSec);if(dt<=0)return autoStop('競技時間終了');main.elapsed+=dt;duelOpponent.state.elapsed=main.elapsed;
    duelRecordRequested=false;duelStopReason=null;duelInController=true;
    try{
        stepObjectsPhysics(dt);
        // Alternate first mover every simulation step to avoid a fixed team advantage.
        const secondary=()=>duelWithEnemy(()=>autoControllerTick(dt));
        const primary=()=>autoControllerTick(dt);
        if(++duelStepIndex%2){primary();if(!duelStopReason&&!matchState.possessionWinner)secondary();}else{secondary();if(!duelStopReason&&!matchState.possessionWinner)primary();}
    }finally{duelInController=false;}
    if(duelEvents.length){main.events.push(...duelEvents.splice(0));autoEl('autoEvents').textContent=main.events.slice(-12).map(e=>`${e.time.toFixed(1)}s  ${e.text}`).join('\n');}
    autoRecord(duelRecordRequested||!!duelStopReason||!!matchState.possessionWinner);
    duelTelemetry();
    if(duelStopReason||matchState.possessionWinner||main.elapsed>=180-1e-7){if(main.elapsed>=180-1e-7)matchState.timerRemainingSec=0;autoStop(duelStopReason||(matchState.possessionWinner?'ポゼッション達成':'競技時間終了'));}
}
// The core stop is deferred until the shared board has been recorded in the primary context.
const duelOriginalStop=autoStop;
autoStop=function(reason,record){if(duelInController){duelStopReason=reason||'停止';return;}if(duelActive()&&record!==false)autoRecord(true);return duelOriginalStop(reason,record);};
