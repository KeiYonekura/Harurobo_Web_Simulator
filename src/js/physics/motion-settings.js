// v14.7 shared limits and mechanism duration (seconds).
function supplyActionSeconds(r,kind){const v=r?.[kind==='pickup'?'pickupSec':'releaseSec'];return Number.isFinite(v)?Math.max(0,Math.min(30,v)):.2;}
function motionLimits(r){
  const mass=Math.max(.5,r.massKg??12),mu=Math.max(0,r.frictionMu??.6),grip=Math.max(140,mu*9800),inertia=12/(4+.667*mass);
  const a=Math.max(0,r.maxAccelMm??3000),b=Math.max(0,r.brakePowerMm??5000);
  const shapeI=Math.max(.25,mass/12*((r.widthMm||650)**2+(r.lengthMm||650)**2)/(2*650**2)),rotGrip=Math.max(.22,Math.min(1.8,mu/.6));
  return {speed:Math.max(0,r.maxSpeedMm??1800),accel:Math.min(a,grip)*(.35+.65*Math.min(1,12/mass)),brake:Math.min(b,Math.min(b,grip*1.15+300)*Math.min(1.8,inertia)),rot:Math.max(0,r.maxRotSpeedDeg??150),rotAccel:a/3000*620/(.35+.65*shapeI)*rotGrip,rotBrake:b/5000*760/Math.sqrt(shapeI)*Math.max(.35,rotGrip)};
}
// Discrete stopping-distance envelope; use a stop at each polyline corner.
function nextAxisSpeed(v,d,cap,a,b,dt){
  if(d<=1e-7||cap<=0||b<=0)return 0;
  const safe=Math.max(0,Math.sqrt((b*dt)**2+2*b*d)-b*dt);
  const target=Math.min(cap,safe,d/dt);
  return Math.min(cap,d/dt,Math.max(0,v+Math.max(-b*dt,Math.min(a*dt,target-v))));
}
function circleWallFree(x,y,r){
  if(!wallConfig.enabled)return true;
  if(x-r<FIELD_INNER_MIN_X-1e-7||x+r>FIELD_INNER_MAX_X+1e-7||y-r<FIELD_INNER_MIN_Y-1e-7||y+r>FIELD_INNER_MAX_Y+1e-7)return false;
  return !FIELD_WALLS.some(w=>w.kind==='enclosure'&&Math.hypot(x-Math.max(w.x,Math.min(x,w.x+w.w)),y-Math.max(w.y,Math.min(y,w.y+w.h)))<r-1e-7);
}
function carriedBasketPositions(r){
  const out=[],seen=new Set();const add=(id,pos)=>{const b=basketsState.find(b=>b.id===id);if(b&&!seen.has(id)){seen.add(id);out.push({b,...pos});}};
  for(const h of r.frontHolders||[])if(h.heldFrontId)add(h.heldFrontId,getLocalCircleWorldPos(r,h));
  for(const h of r.holders||[])if(h.heldSupplyId)add(h.heldSupplyId,getLocalCircleWorldPos(r,h));
  if(r.carriedFrontId&&!seen.has(r.carriedFrontId)){const a=r.angle*Math.PI/180,d=(r.lengthMm/2+(r.armReachMm||0)+170)*PX_PER_MM;add(r.carriedFrontId,{x:r.x+Math.cos(a)*d,y:r.y+Math.sin(a)*d});}
  return out;
}
function carriedWallFree(r){return carriedBasketPositions(r).every(({b,x,y})=>circleWallFree(x,y,b.radius));}
function carriedSweepFree(r,old,next){const delta=autoAngleDelta(old.angle,next.angle),reach=Math.max(1,...carriedBasketPositions(r).map(o=>Math.hypot(o.x-r.x,o.y-r.y)+o.b.radius));const n=Math.max(1,Math.ceil((Math.hypot(next.x-old.x,next.y-old.y)+Math.abs(delta)*Math.PI/180*reach)/1));for(let i=1;i<=n;i++){const u=i/n;if(!carriedWallFree({...r,x:old.x+(next.x-old.x)*u,y:old.y+(next.y-old.y)*u,angle:old.angle+delta*u}))return false;}return true;}
function pushedBasketWallFree(r){
  return basketsState.every(b=>{if(b.strategyHeldBy||autoHeldFront(b))return true;const hit=autoChassisContact(r,b);if(!hit)return true;return circleWallFree(b.x+hit.x*(hit.depth+.03),b.y+hit.y*(hit.depth+.03),b.radius);});
}
function boundedObjectVelocity(o,cap){const v=Math.hypot(o.vxMm||0,o.vyMm||0);if(v>cap){o.vxMm*=cap/v;o.vyMm*=cap/v;}}
// Reject movement across walls, rather than projecting a penetrated object to a distant edge.
function moveObjectInside(o,x,y){const ox=o.x,oy=o.y,d=Math.hypot(x-ox,y-oy),n=Math.max(1,Math.ceil(d/Math.max(.5,Math.min(1.5,o.radius/2))));for(let i=1;i<=n;i++){const nx=ox+(x-ox)*i/n,ny=oy+(y-oy)*i/n;if(!circleWallFree(nx,ny,o.radius))return false;}o.x=x;o.y=y;return true;}
const pendingSupplyActions=new Map();
function cancelSupplyActions(){pendingSupplyActions.clear();}
for(const [id,key] of [['inpPickupSec','pickupSec'],['inpReleaseSec','releaseSec']])document.getElementById(id).addEventListener('change',e=>{const r=getSelectedRobot();if(r){const v=e.target.valueAsNumber;if(Number.isFinite(v))r[key]=Math.max(0,Math.min(30,v));e.target.value=supplyActionSeconds(r,key==='pickupSec'?'pickup':'deposit');}});
const instantHold=executeHoldAction,instantRelease=executeReleaseAction;
function scheduleSupplyAction(kind,args,action){
  const r=getSelectedRobot();if(!r||autoState.running||autoState.replay)return;
  if(pendingSupplyActions.has(r.id))return showToast('機構動作中です');
  const delay=supplyActionSeconds(r,kind);if(!delay)return action(...args);
  pendingSupplyActions.set(r.id,{r,kind,args,action,left:delay,objects:suppliesState});showToast(`${kind==='pickup'?'取得':'排出'}動作中 (${delay}秒)`);
}
executeHoldAction=function(...args){return scheduleSupplyAction('pickup',args,instantHold);};
executeReleaseAction=function(...args){return scheduleSupplyAction('deposit',args,instantRelease);};
function tickSupplyActions(dt){for(const [id,p] of pendingSupplyActions){if(autoState.running||autoState.replay||!robots.includes(p.r)||p.objects!==suppliesState||selectedRobotId!==id){pendingSupplyActions.delete(id);continue;}p.left-=dt;if(p.left<=1e-8){pendingSupplyActions.delete(id);p.action(...p.args);}}}
