      // サプライ(30g, φ65mm) & フロント(750g, φ295mm) 60fps 物理演算ループ
      let _prevObjPhysTime = performance.now();
      function stepObjectsPhysicsLoop(now) {
        const dt = Math.min(0.05, Math.max(0.001, (now - _prevObjPhysTime) / 1000));
        _prevObjPhysTime = now;

        if(isControlMode && !autoState.replay && !autoState.running) stepObjectsPhysics(dt);
        requestAnimationFrame(stepObjectsPhysicsLoop);
      }
      function stepObjectsPhysics(dt) {
          if (matchState.timerRunning && matchState.timerMode === 'stopwatch') {
            matchState.timerElapsedSec = (matchState.timerElapsedSec || 0) + dt;
            matchState.timerRemainingSec += dt; // 既存ダウンカウント相殺
            updateTimerUI();
          }

          const entities = [];
          suppliesState.forEach((s) => {
            if (s.strategyReservedBy || isSupplyHeldByAnyRobot(s.id) || findBasketStoringSupply(s.id)) return;
            entities.push({ obj: s, mass: 0.030, decel: autoState.running ? 1300 : 480, rest: 0.55 });
          });
          basketsState.forEach((b) => {
            if (b.strategyHeldBy || (b.type !== 'front' && b.type !== 'camp') || isSupplyHeldByAnyRobot(b.id)) return;
            if (robots.some((r) => r.carriedFrontId === b.id || (r.frontHolders||[]).some(h=>h.heldFrontId===b.id))) return;
            entities.push({ obj: b, mass: getFrontTotalMassKg(b), decel: 2600, rest: 0.25 });
          });

          let moved = false;
          // ロボットとの接触・運動量伝達
          robots.forEach((r) => {
            if (!r.visible || autoState.running) return;
            const rMass = getEffectiveRobotMassKg(r);
            entities.forEach((ent) => {
              const hit=autoChassisContact(r,ent.obj);
              if(hit){
                const nx=hit.x,ny=hit.y;
                if(!moveObjectInside(ent.obj,ent.obj.x+nx*(hit.depth+.03),ent.obj.y+ny*(hit.depth+.03))) {ent.obj.vxMm=ent.obj.vyMm=0;return;}
                const relVn = ((r.vxMm || 0) - (ent.obj.vxMm || 0)) * nx + ((r.vyMm || 0) - (ent.obj.vyMm || 0)) * ny;
                if (relVn > 0) {
                  const imp = (1 + ent.rest) * relVn * (rMass / (rMass + ent.mass));
                  ent.obj.vxMm = (ent.obj.vxMm || 0) + nx * imp;
                  ent.obj.vyMm = (ent.obj.vyMm || 0) + ny * imp;
                  boundedObjectVelocity(ent.obj,Math.max(Math.hypot(r.vxMm||0,r.vyMm||0),0));
                }
                moved = true;
              }
            });
          });

          // 摩擦減速＆壁反射
          entities.forEach((ent) => {
            const o = ent.obj;
            const spd = Math.hypot(o.vxMm || 0, o.vyMm || 0);
            if (spd > 0.5) {
              if (autoState.running && (o.type === 'front' || o.type === 'camp')) return;
              if(!moveObjectInside(o,o.x+o.vxMm*PX_PER_MM*dt,o.y+o.vyMm*PX_PER_MM*dt)){o.vxMm=o.vyMm=0;moved=true;return;}
              const nextSpd = Math.max(0, spd - ent.decel * dt);
              o.vxMm *= nextSpd / spd;
              o.vyMm *= nextSpd / spd;

              moved = true;
            }
          });

          // オブジェクト同士の弾性衝突 (30g vs 30g / 750g vs 750g / 750g vs 30g)
          for (let i = 0; i < entities.length; i++) {
            for (let j = i + 1; j < entities.length; j++) {
              const A = entities[i];
              const B = entities[j];
              const dx = B.obj.x - A.obj.x;
              const dy = B.obj.y - A.obj.y;
              const dist = Math.hypot(dx, dy);
              const minD = A.obj.radius + B.obj.radius;
              if (dist < minD && dist > 0.001) {
                const nx = dx / dist;
                const ny = dy / dist;
                const ov = minD - dist;
                const invSum = 1 / (A.mass + B.mass);
                if (autoState.running && (A.obj.type === 'front' || A.obj.type === 'camp' || B.obj.type === 'front' || B.obj.type === 'camp')) {
                  const movable = A.obj.type === 'front' || A.obj.type === 'camp' ? B : A;
                  if (movable.obj.type === 'front' || movable.obj.type === 'camp') continue;
                  const dir = movable===B?1:-1;
                  moveObjectInside(movable.obj,movable.obj.x+nx*ov*dir,movable.obj.y+ny*ov*dir);
                  movable.obj.vxMm=movable.obj.vyMm=0;  moved=true; continue;
                }
                moveObjectInside(A.obj,A.obj.x-nx*ov*B.mass*invSum,A.obj.y-ny*ov*B.mass*invSum);
                moveObjectInside(B.obj,B.obj.x+nx*ov*A.mass*invSum,B.obj.y+ny*ov*A.mass*invSum);
                const vn = ((B.obj.vxMm || 0) - (A.obj.vxMm || 0)) * nx + ((B.obj.vyMm || 0) - (A.obj.vyMm || 0)) * ny;
                if (vn < 0) {
                  const imp = (-(1 + Math.min(A.rest, B.rest)) * vn) / (1/A.mass + 1/B.mass);
                  A.obj.vxMm = (A.obj.vxMm || 0) - (imp / A.mass) * nx;
                  A.obj.vyMm = (A.obj.vyMm || 0) - (imp / A.mass) * ny;
                  B.obj.vxMm = (B.obj.vxMm || 0) + (imp / B.mass) * nx;
                  B.obj.vyMm = (B.obj.vyMm || 0) + (imp / B.mass) * ny;
                }
                moved = true;
              }
            }
          }

          if (moved) {
            syncStoredSupplies();
            entities.forEach(({ obj }) => {
              const layer = (obj.type === 'front' || obj.type === 'camp') ? basketsLayer : suppliesLayer;
              const el = layer.querySelector(`[data-id="${obj.id}"]`);
              if (el) el.setAttribute('transform', `translate(${obj.x}, ${obj.y})`);
            });
            renderDetailAView();
            updateScoreboard();
          }
      }
      requestAnimationFrame(stepObjectsPhysicsLoop);

