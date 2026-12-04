// Portable design-only profiles: no live IDs, coordinates, held objects or project state.
const robotProfileFormat='harurobo-robot-profile';
const robotProfileNumbers={widthMm:[650,150,1500],lengthMm:[650,150,1500],armReachMm:[0,0,1000],maxSpeedMm:[1800,200,6000],maxAccelMm:[3000,200,20000],brakePowerMm:[5000,200,30000],frictionMu:[.6,0,3],massKg:[12,.5,50],maxRotSpeedDeg:[150,30,360],pickupSec:[.2,0,30],releaseSec:[.2,0,30]};
const robotProfileCircleKeys=['holders','releasers','frontHolders'];
function robotProfileNumber(value,min,max,label){if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw new Error(label+' の数値が範囲外です');return value;}
function normalizeRobotProfile(data){
  if(data?.format!==robotProfileFormat||data.schemaVersion!==1||!['red','blue'].includes(data.team)||!data.settings||typeof data.settings!=='object')throw new Error('対応する機体設定JSONではありません');
  const src=data.settings,settings={};
  if(typeof src.name!=='string'||!src.name.trim()||src.name.length>200)throw new Error('機体名が不正です');
  settings.name=src.name;
  if(!['rect','round','u_fork'].includes(src.shape))throw new Error('機体形状が不正です');settings.shape=src.shape;
  for(const [key,[def,min,max]] of Object.entries(robotProfileNumbers))settings[key]=robotProfileNumber(src[key]===undefined?def:src[key],min,max,key);
  for(const key of ['visible','showDims','showTurnCircle']){if(src[key]!==undefined&&typeof src[key]!=='boolean')throw new Error(key+' が不正です');settings[key]=src[key]??(key!=='showTurnCircle');}
  for(const key of robotProfileCircleKeys){const a=src[key];if(!Array.isArray(a)||a.length>100)throw new Error(key+' の配列が不正です');settings[key]=a.map(h=>{if(!h||typeof h!=='object')throw new Error('機構設定が不正です');return {offsetXMm:robotProfileNumber(h.offsetXMm,-2000,2000,key+' X'),offsetYMm:robotProfileNumber(h.offsetYMm,-2000,2000,key+' Y'),diameterMm:robotProfileNumber(h.diameterMm,1,1000,key+' 直径')};});}
  return {format:robotProfileFormat,schemaVersion:1,team:data.team,settings};
}
function buildRobotProfile(r){
  if(!r||!['red','blue'].includes(r.team))throw new Error('赤・青の機体を選んでください');
  const settings={name:r.name,shape:r.shape||'rect'};
  for(const [k,[def]] of Object.entries(robotProfileNumbers))settings[k]=r[k]??def;
  for(const k of ['visible','showDims','showTurnCircle'])settings[k]=r[k]??(k!=='showTurnCircle');
  for(const k of robotProfileCircleKeys)settings[k]=(r[k]||[]).map(({offsetXMm,offsetYMm,diameterMm})=>({offsetXMm,offsetYMm,diameterMm}));
  return {...normalizeRobotProfile({format:robotProfileFormat,schemaVersion:1,team:r.team,settings}),savedAt:new Date().toISOString()};
}
function robotProfileEditable(){return !isControlMode&&!matchState.timerRunning&&!autoState.running&&!autoState.replay&&!autoEl('autoStart').disabled&&!videoSession&&!pendingSupplyActions.size;}
function applyRobotProfile(data,team,targetId){
  const {settings}=normalizeRobotProfile(data);
  if(!robotProfileEditable())throw new Error('操作・タイマー・自動走行・リプレイ・録画・機構動作を終了してから読込してください');
  if(!['red','blue'].includes(team))throw new Error('反映先チームが不正です');
  let r=robots.find(v=>v.id===targetId&&v.team===team);
  if(!r&&(targetId||robots.some(v=>v.team===team)))throw new Error('反映先の機体が見つかりません');
  if(r&&(robotHasFront(r)||(r.holders||[]).some(h=>h.heldSupplyId)))throw new Error('反映先機体の保持物を排出してから読込してください');
  // Preserve identity and pose; reuse target slot IDs by index so existing queues stay linked.
  const allIds=new Set(robots.flatMap(v=>[v.id,...robotProfileCircleKeys.flatMap(k=>(v[k]||[]).map(h=>h.id))]));
  const freshId=(prefix,next)=>{let id;do{id=prefix+next();}while(allIds.has(id));allIds.add(id);return id;};
  const nextIds={holders:()=>freshId('holder-',()=>holderSeq++),releasers:()=>freshId('releaser-',()=>releaserSeq++),frontHolders:()=>freshId('fholder-',()=>frontHolderSeq++)};
  const circles={};for(const k of robotProfileCircleKeys)circles[k]=settings[k].map((h,i)=>({id:r?.[k]?.[i]?.id||nextIds[k](),...h,...(k==='holders'?{heldSupplyId:null}:k==='frontHolders'?{heldFrontId:null}:{})}));
  if(!r){const center=team==='red'?RED_START_CENTER:BLUE_START_CENTER;r={id:freshId('robot-',()=>robotSeq++),type:'robot',team,startSide:team,x:center.x,y:center.y,angle:team==='red'?0:180,vxMm:0,vyMm:0,omegaDeg:0,isBraking:false,carriedFrontId:null};robots.push(r);}
  Object.assign(r,settings,circles);selectedRobotId=r.id;
  syncInspectorUI();renderRobots();updateCoordHUD(r,r.x,r.y);autoRefreshRobots();allyScheduleRender();enemyScheduleRender();saveActiveProjectState();
  // Clear only stale preview, not the recorded replay or score history.
  autoState.path=[];autoState.goal=null;autoDraw();
  return r;
}
const profileEl=id=>document.getElementById(id),profileDialog=profileEl('robotProfileDialog');
let profileImport=null;
function profileUpdatePreview(){const r=robots.find(v=>v.id===profileEl('robotProfileRobot').value);const s=profileImport?.settings||r;profileEl('robotProfilePreview').textContent=s?`${s.name} / ${s.lengthMm} × ${s.widthMm} mm / 最高速度 ${s.maxSpeedMm??1800} mm/s / 保持円 ${(s.holders||[]).length}個`: 'このチームの機体はありません。';profileEl('robotProfileApply').disabled=!profileImport&&!r;}
function profileUpdateRobots(){const team=profileEl('robotProfileTeam').value,el=profileEl('robotProfileRobot'),list=robots.filter(r=>r.team===team);el.replaceChildren();for(const r of list)el.add(new Option(r.name,r.id));if(!list.length)el.add(new Option(profileImport?'新規機体を追加':'機体なし',''));if(list.some(r=>r.id===selectedRobotId))el.value=selectedRobotId;profileUpdatePreview();}
function openRobotProfileDialog(data=null){profileImport=data;const title=profileEl('robotProfileTitle');title.textContent=data?'機体設定の反映先を選択':'機体設定のみ保存';profileEl('robotProfileInfo').textContent=data?'選択した機体の設計設定だけを更新します。位置・姿勢・得点・行動キューは維持します。':'赤・青の機体を1台選んで専用JSONへ保存します。盤面・試合記録は含みません。';profileEl('robotProfileTeam').value=data?.team||(getSelectedRobot()?.team==='blue'?'blue':'red');profileEl('robotProfileError').textContent='';profileEl('robotProfileApply').textContent=data?'反映':'保存';profileUpdateRobots();pressedDriveKeys.clear();if(!profileDialog.open)profileDialog.showModal();}
function openRobotProfileImport(data){openRobotProfileDialog(normalizeRobotProfile(data));}
profileEl('robotProfileTeam').onchange=profileUpdateRobots;profileEl('robotProfileRobot').onchange=profileUpdatePreview;
profileEl('saveRobotProfileBtn').onclick=()=>openRobotProfileDialog();
profileEl('loadRobotProfileBtn').onclick=()=>{const el=profileEl('robotProfileInput');el.value='';el.click();};
profileEl('robotProfileInput').onchange=async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{openRobotProfileImport(JSON.parse((await f.text()).replace(/^\uFEFF/,'')));}catch(err){showToast('機体設定読込失敗：'+err.message);}};
profileEl('robotProfileApply').onclick=()=>{try{const team=profileEl('robotProfileTeam').value,id=profileEl('robotProfileRobot').value;if(profileImport){const r=applyRobotProfile(profileImport,team,id);showToast(r.name+' の機体設定を反映しました');}else{const p=buildRobotProfile(robots.find(r=>r.id===id));const name=p.settings.name.replace(/[\\/:*?"<>|\s]+/g,'_');downloadDataFile(JSON.stringify(p,null,2),`harurobo-robot-${team}_${name}_${saveFileStamp()}.json`,'application/json;charset=utf-8');showToast('機体設定を保存しました');}profileDialog.close();}catch(err){profileEl('robotProfileError').textContent=err.message;}};
