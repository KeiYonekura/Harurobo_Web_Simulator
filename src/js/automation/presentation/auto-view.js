// Camera and rendering: do not change robot.visible (which is project configuration).
function autoEnterView(r){
    if(!autoViewBefore)autoViewBefore={view:cadSvg.getAttribute('viewBox'),scale,translateX,translateY,dim:dimensionsLayer.style.display,guide:autoEl('focusControlHintText').textContent,banner:controlOverlayBanner.querySelector('span.truncate')?.textContent};
    cadSvg.setAttribute('viewBox',detailCamera(duelActive()?null:r.team,true));scale=1;translateX=translateY=0;updateTransform();dimensionsLayer.style.display='none';
    const text=duelActive()?'両機体自動対戦｜赤・青の実走行動線（予定経路は非表示）':autoState.kind==='strategy'?'自動走行｜敵操作：Kでキャンプ収納 / 1〜4 + F → F解除 → 数字解除':'自動走行｜味方の手動操作は無効';
    autoEl('focusControlHintText').textContent=text;const banner=controlOverlayBanner.querySelector('span.truncate');if(banner)banner.textContent=text;
    autoClearKeys();autoUpdateKeyStatus();renderRobots();document.activeElement?.blur();
}
function autoRestoreView(){
    if(!autoViewBefore)return;const v=autoViewBefore;autoViewBefore=null;cadSvg.setAttribute('viewBox',detailCamera());scale=v.scale;translateX=v.translateX;translateY=v.translateY;updateTransform();dimensionsLayer.style.display=v.dim;
    autoEl('focusControlHintText').textContent=v.guide;const b=controlOverlayBanner.querySelector('span.truncate');if(b)b.textContent=v.banner;
    autoClearKeys();autoUpdateKeyStatus();renderRobots();
}
const autoV143Control=setControlMode;setControlMode=function(enabled){autoV143Control(enabled);if(!enabled)autoRestoreView();};
const autoV143Stop=autoStop;autoStop=function(...args){autoV143Stop(...args);autoRestoreView();};
