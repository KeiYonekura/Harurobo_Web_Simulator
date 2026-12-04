// v14.5: render continuous video/replay directly to Canvas2D. No SVG serialization or image decode per frame.
const replayCanvasKeys=['basketsState','suppliesState','robots'];
const replayIndexCache=new WeakMap();
function replayFrameIndex(frame){
  let v=replayIndexCache.get(frame);if(v)return v;
  const board=frame.board, maps={}, owner=new Map();
  for(const k of replayCanvasKeys)maps[k]=new Map(board[k].map(o=>[o.id,o]));
  for(const r of board.robots){for(const h of r.holders||[])if(h.heldSupplyId)owner.set(h.heldSupplyId,r.id);for(const h of r.frontHolders||[])if(h.heldFrontId)owner.set(h.heldFrontId,r.id);if(r.carriedFrontId)owner.set(r.carriedFrontId,r.id);}
  for(const b of board.basketsState)for(const id of b.storedSupplyIds||[])owner.set(id,b.id);
  v={maps,owner};replayIndexCache.set(frame,v);return v;
}
function replaySample(frames,t){
  let lo=0,hi=frames.length-1;while(lo<hi){const m=Math.ceil((lo+hi)/2);if(frames[m].time<=t)lo=m;else hi=m-1;}
  const a=frames[lo],b=frames[Math.min(lo+1,frames.length-1)], p=b.time>a.time?Math.max(0,Math.min(1,(t-a.time)/(b.time-a.time))):0;
  const ia=replayFrameIndex(a),ib=replayFrameIndex(b),board={...a.board};
  for(const k of replayCanvasKeys)board[k]=a.board[k].map(o=>{const q=ib.maps[k].get(o.id);if(!q||ia.owner.get(o.id)!==ib.owner.get(o.id)||o.strategyHeldBy!==q.strategyHeldBy||o.strategyReservedBy!==q.strategyReservedBy||o.strategyPlacedBy!==q.strategyPlacedBy)return o;
    const angle=Number.isFinite(o.angle)&&Number.isFinite(q.angle)?o.angle+((((q.angle-o.angle)%360)+540)%360-180)*p:o.angle;
    return {...o,x:o.x+(q.x-o.x)*p,y:o.y+(q.y-o.y)*p,angle};});
  const am=a.board.matchState,bm=b.board.matchState;board.matchState={...am,timerRemainingSec:(am.timerRemainingSec||0)+((bm.timerRemainingSec||0)-(am.timerRemainingSec||0))*p};
  return {time:t,score:a.score,board,index:lo,duelRobotIds:a.duelRobotIds};
}
// Build only the prefix up to playback time. Seeking backwards removes future trace.
function replayTraceAt(frames,frame,robotId){
  const points=[];
  for(let i=0;i<=frame.index;i++){const r=replayFrameIndex(frames[i]).maps.robots.get(robotId);if(r&&(!points.length||AutoPath.distance(points.at(-1),r)>.1))points.push({x:r.x,y:r.y});}
  const r=frame.board.robots.find(r=>r.id===robotId);if(r&&(!points.length||AutoPath.distance(points.at(-1),r)>.01))points.push({x:r.x,y:r.y});
  return points;
}
const cleanColor={red:'#dc2626',blue:'#2563eb',neutral:'#b45309',emerald:'#059669',amber:'#d97706'};
function cleanFieldPaint(ctx,frame,team=null,trace=[],withDetails=false){
  const W=ctx.canvas.width,H=ctx.canvas.height, board=frame.board, hud=Math.round(H*.10), view=withDetails&&detailVisibleTeams(team).length?detailCamera(team,true).split(' ').map(Number):team==='red'?[550,70,512,700]:team==='blue'?[744,70,512,700]:[550,70,706,700], k=Math.min((W-24)/view[2],(H-hud-24)/view[3]);
  const vx=(W-view[2]*k)/2,vy=hud+(H-hud-view[3]*k)/2;
  const rect=(x,y,w,h,fill,stroke)=>{ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);if(stroke){ctx.strokeStyle=stroke;ctx.strokeRect(x,y,w,h);}};
  const circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,Math.max(.1,r),0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
  const label=(s,x,y,fill='#334155',size=10)=>{ctx.fillStyle=fill;ctx.font=`600 ${size}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,x,y);};
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#f1f5f9';ctx.fillRect(0,0,W,H);ctx.fillStyle='#111827';ctx.fillRect(0,0,W,hud);
  label('HARUROBO 2027',W*.12,hud*.30,'#f8fafc',Math.max(14,hud*.19));label('FIELD / REPLAY',W*.12,hud*.66,'#94a3b8',Math.max(10,hud*.12));
  label('RED',W*.31,hud*.23,'#fca5a5',hud*.16);label(`${frame.score.red} pt`,W*.31,hud*.65,'#fca5a5',hud*.33);label('BLUE',W*.69,hud*.23,'#93c5fd',hud*.16);label(`${frame.score.blue} pt`,W*.69,hud*.65,'#93c5fd',hud*.33);
  const sec=Math.max(0,Math.ceil(board.matchState.timerRemainingSec||0));label(`${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`,W*.5,hud*.5,'#fff',hud*.36);if(Number.isFinite(frame.time))label(`${frame.time.toFixed(1)}s`,W*.90,hud*.55,'#cbd5e1',hud*.18);
  ctx.beginPath();ctx.rect(vx,vy,view[2]*k,view[3]*k);ctx.clip();ctx.translate(vx-view[0]*k,vy-view[1]*k);ctx.scale(k,k);ctx.lineWidth=1;
  const paintWorld=()=>{
  rect(560,80,686,678.55,'#fff','#64748b');rect(563.72,83.72,678.56,671.11,'#fafafa','#9f8263');
  for(const band of TRENCH_BANDS){rect(750.42,band.yMin,305.16,band.yMax-band.yMin,'#edf2f7','#94a3b8');rect(750.42,band.yMin,41.74,band.yMax-band.yMin,'#fee2e2','#f1b1b1');rect(1013.84,band.yMin,41.74,band.yMax-band.yMin,'#dbeafe','#a5c8f4');label('第'+band.num+'トレンチ',903,band.yMin+10,'#64748b',9);}
  for(const y of [181.72,370.28,558.83]){rect(754.14,y,297.72,98,'#b8a48c','#856b50');rect(757.86,y+3.72,290.28,90.56,'#eee7db','#ad9980');}
  for(const x of [750.42,792.16,903,1013.84,1055.58]){ctx.strokeStyle='#94a3b8';ctx.beginPath();ctx.moveTo(x,83.72);ctx.lineTo(x,754.83);ctx.stroke();}
  rect(578.42,384.98,68.6,68.6,'#fef2f2','#dc2626');rect(1158.98,384.98,68.6,68.6,'#eff6ff','#2563eb');rect(711.2,402.13,34.3,34.3,'#fff','#64748b');rect(1060.5,402.13,34.3,34.3,'#fff','#64748b');
  for(const item of (trace[0]?.points?trace:[{points:trace,color:'#0891b2'}])){if(item.points.length<2)continue;ctx.save();ctx.strokeStyle=item.color;ctx.lineWidth=2.8;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();item.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.restore();}
  const stored=new Set(), storedDraw=[];
  const supplyMap=new Map(board.suppliesState.map(s=>[s.id,s]));
  for(const b of board.basketsState){const ids=b.storedSupplyIds||[];for(const id of ids)stored.add(id);if(b.strategyHeldBy)continue;
    const c=cleanColor[b.team]||cleanColor.neutral;
    circle(b.x,b.y,b.radius,b.team==='red'?'#fee2e2':b.team==='blue'?'#dbeafe':'#fef3c7',c);
    circle(b.x,b.y,Math.max(1,b.radius-1.5),null,c);
    label(b.type==='front'?'F'+b.id.split('-').at(-1):'CAMP',b.x,b.y-b.radius-6,c,9);
    if(ids.length)label(String(ids.length),b.x,b.y+b.radius+7,c,9);
    ids.forEach((id,i)=>{const s=supplyMap.get(id);if(!s||s.strategyReservedBy)return;const slot=getStoredSlotOffset(i,ids.length,b.radius,s.radius);storedDraw.push({s,x:b.x+slot.dx,y:b.y+slot.dy,r:slot.drawRadius});});
  }
  for(const r of board.robots){if(!r.visible||(team&&r.team!==team))continue;const c=cleanColor[r.team]||'#475569',l=r.lengthMm*PX_PER_MM,w=r.widthMm*PX_PER_MM;ctx.save();ctx.translate(r.x,r.y);ctx.rotate((r.angle||0)*Math.PI/180);ctx.fillStyle=c;ctx.strokeStyle='#334155';ctx.lineWidth=1.4;
    if(r.shape==='round'){ctx.beginPath();ctx.ellipse(0,0,l/2,w/2,0,0,Math.PI*2);ctx.fill();ctx.stroke();}else if(r.shape==='u_fork'){const d=l*.45,h=Math.max(8,w*.24);ctx.beginPath();for(const [i,xy] of [[-l/2,-w/2],[l/2,-w/2],[l/2,-w/2+h],[l/2-d,-w/2+h],[l/2-d,w/2-h],[l/2,w/2-h],[l/2,w/2],[-l/2,w/2]].entries())i?ctx.lineTo(...xy):ctx.moveTo(...xy);ctx.closePath();ctx.fill();ctx.stroke();}else rect(-l/2,-w/2,l,w,c,'#334155');
    if(r.armReachMm>0){const a=r.armReachMm*PX_PER_MM;rect(l/2,-w/2,a,4,c,'#334155');rect(l/2,w/2-4,a,4,c,'#334155');}
    ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(l*.36,0);ctx.lineTo(l*.24,-w*.10);ctx.moveTo(l*.36,0);ctx.lineTo(l*.24,w*.10);ctx.stroke();
    ctx.lineWidth=1;for(const [slots,color] of [[r.holders,'#0891b2'],[r.releasers,'#9333ea'],[r.frontHolders,'#d97706']])for(const h of slots||[])circle(h.offsetXMm*PX_PER_MM,h.offsetYMm*PX_PER_MM,h.diameterMm*PX_PER_MM/2,null,color);ctx.restore();}
  for(const s of board.suppliesState){if(s.strategyReservedBy||stored.has(s.id))continue;circle(s.x,s.y,s.radius,cleanColor[s.team]||'#475569','#fff');if(showSupplyNumbers)label(supplyNumber(s),s.x,s.y-s.radius-2,s.team==='red'?'#991b1b':'#1e40af',8);}
  // Paint contents at basket-relative positions, including old replay snapshots.
  ctx.save();for(const {s,x,y,r} of storedDraw){ctx.lineWidth=Math.min(.6,r*.24);circle(x,y,r,cleanColor[s.team]||'#475569',s.team==='red'?'#7f1d1d':'#1e3a8a');circle(x-r*.29,y-r*.29,r*.23,'#ffffff');if(showSupplyNumbers)label(supplyNumber(s),x,y-r-1,s.team==='red'?'#991b1b':'#1e40af',Math.min(8,Math.max(3,r*1.5)));}ctx.restore();
  };
  // Keep the main court cropped in single-robot practice even when an inset is visible.
  ctx.save();const fieldView=team==='red'?[550,70,512,700]:team==='blue'?[744,70,512,700]:[550,70,706,700];ctx.beginPath();ctx.rect(...fieldView);ctx.clip();paintWorld();ctx.restore();
  if(withDetails)for(const item of detailLayout(team)){
    const t=item.team,c=cleanColor[t],x=DETAIL_A_CLIP_CENTER.x+item.dx,y=DETAIL_A_CLIP_CENTER.y+item.dy,r=DETAIL_A_CLIP_RADIUS;
    const focus=getDetailAFocus(t,board.robots,board.selectedRobotId,frame.duelRobotIds||[frame.detailRobotId]);
    ctx.save();circle(x,y,r,'#fff');ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();ctx.translate(x,y);ctx.scale(DETAIL_A_SCALE,DETAIL_A_SCALE);ctx.translate(-focus.x,-focus.y);paintWorld();ctx.restore();
    ctx.lineWidth=1.5;circle(x,y,r,null,c);label(t==='red'?'A — 赤機体拡大図':'B — 青機体拡大図',x,y-r-30,c,14);label(focus.robot?.name||'ロボットなし',x,y-r-12,c,11);const mm=svgToFieldMm(focus.x,focus.y);label(`X ${mm.xMm} mm, Y ${mm.yMm} mm`,x,y+r+16,'#475569',10);
  }
  ctx.restore();
}
let replayCanvas=null,replayPosition=0,replayWallStart=0,replayTimeStart=0;
function replayCanvasShow(frame){
  if(!replayCanvas){replayCanvas=document.createElement('canvas');replayCanvas.id='smoothReplayCanvas';replayCanvas.width=1280;replayCanvas.height=960;replayCanvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#f1f5f9;z-index:10;pointer-events:none';autoEl('svgViewportWrap').append(replayCanvas);}
  const r=frame.board.robots.find(r=>r.id===autoState.robotId);cleanFieldPaint(replayCanvas.getContext('2d'),{...frame,detailRobotId:autoState.robotId},frame.duelRobotIds?.length===2?null:r?.team,autoEl('autoShowTrace').checked?duelReplayTraces(autoState.log,frame,autoState.robotId):[],true);}
function replayCanvasHide(){replayCanvas?.remove();replayCanvas=null;}
