// True chassis-circle contact (or round chassis), with per-2px sweep substeps.
function autoChassisContact(r,s){
    const rad=(r.angle||0)*Math.PI/180,c=Math.cos(rad),z=Math.sin(rad),dx=s.x-r.x,dy=s.y-r.y;
    if(r.shape==='round'){
        const d=Math.hypot(dx,dy), limit=Math.max(r.widthMm,r.lengthMm)*PX_PER_MM/2+s.radius;
        if(d>=limit)return null;return {x:d>1e-6?dx/d:1,y:d>1e-6?dy/d:0,depth:limit-d};
    }
    const x=dx*c+dy*z,y=-dx*z+dy*c,l=-r.lengthMm*PX_PER_MM/2,rt=-l+(r.armReachMm||0)*PX_PER_MM,t=-r.widthMm*PX_PER_MM/2,b=-t;
    const qx=Math.max(l,Math.min(rt,x)),qy=Math.max(t,Math.min(b,y));let nx=x-qx,ny=y-qy,d=Math.hypot(nx,ny),depth;
    if(d>=s.radius)return null;
    if(d>1e-6){nx/=d;ny/=d;depth=s.radius-d;}else{
        const edges=[[x-l,-1,0],[rt-x,1,0],[y-t,0,-1],[b-y,0,1]].sort((a,b)=>a[0]-b[0]);[depth,nx,ny]=edges[0];depth+=s.radius;
    }
    return {x:nx*c-ny*z,y:nx*z+ny*c,depth};
}
function autoSupplyContact(r,task,vx,vy,omega=0){
    const changes=[];
    for(const s of suppliesState){
        if(!autoFreeSupply(s))continue;const contact=autoChassisContact(r,s);if(!contact)continue;
        if(autoAvoidSupplies()||(duelActive()&&s.team!==r.team)){for(const [o,x,y,vx,vy] of changes)Object.assign(o,{x,y,vxMm:vx,vyMm:vy});return 'blocked';}
        changes.push([s,s.x,s.y,s.vxMm,s.vyMm]);
        const x=s.x+contact.x*(contact.depth+.03),y=s.y+contact.y*(contact.depth+.03);
        if(!moveObjectInside(s,x,y)||autoChassisContact(r,s)){
            for(const [o,x,y,vx,vy] of changes)Object.assign(o,{x,y,vxMm:vx,vyMm:vy});return 'blocked';
        }
        const w=omega*Math.PI/180,dx=(s.x-r.x)/PX_PER_MM,dy=(s.y-r.y)/PX_PER_MM;
        const surface=(vx-w*dy)*contact.x+(vy+w*dx)*contact.y;
        const current=(s.vxMm||0)*contact.x+(s.vyMm||0)*contact.y;
        const vn=Math.max(0,surface-current);
        s.vxMm=(s.vxMm||0)+contact.x*vn*.28;s.vyMm=(s.vyMm||0)+contact.y*vn*.28;
        boundedObjectVelocity(s,Math.hypot(vx,vy)+Math.abs(w)*Math.hypot(dx,dy));
    }
    if(changes.length){matchState[r.team+'TouchedSupply']=true;renderFieldObjects();updateScoreboard();}
    return 'ok';
}
