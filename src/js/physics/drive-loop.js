      // 60fps 慣性・力学シミュレーション操縦ループ（操作モード時に稼働）
      function driveLoop(now) {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
        lastFrameTime = now;

        autoReplayTick(now);
        tickSupplyActions(dt);
        if (autoState.running) { autoTick(dt); } else if (isControlMode && !autoState.replay) {
          const typing = isTypingInForm();
          const selected = getSelectedRobot();
          let anyRobotMoved = false;

          robots.forEach((r) => {
            if (!r.visible) return;
            const isSel = selected && r.id === selected.id;

            let moveX = 0;
            let moveY = 0;
            let rotDir = 0;
            let spaceBrake = false;

            if (isSel && !typing) {
              if (pressedDriveKeys.has('w')) moveY -= 1;
              if (pressedDriveKeys.has('s')) moveY += 1;
              if (pressedDriveKeys.has('a')) moveX -= 1;
              if (pressedDriveKeys.has('d')) moveX += 1;
              if (pressedDriveKeys.has('q')) rotDir -= 1;
              if (pressedDriveKeys.has('e')) rotDir += 1;
              if (pressedDriveKeys.has(' ')) spaceBrake = true;
            }

            const limits = motionLimits(r);
            const maxSpeed = limits.speed;
            const maxAccel = Math.max(100, r.maxAccelMm ?? 3000);
            const brakePower = Math.max(100, r.brakePowerMm ?? 5000);
            const mu = Math.max(0, r.frictionMu ?? 0.60);
            const mass = Math.max(0.5, r.massKg ?? 12.0);

            let vx = r.vxMm || 0;
            let vy = r.vyMm || 0;
            let omega = r.omegaDeg || 0;

            const prevSpeed = Math.hypot(vx, vy);
            const hasMotion = prevSpeed > 1 || Math.abs(omega) > 0.2;
            const hasInput = moveX !== 0 || moveY !== 0 || rotDir !== 0 || spaceBrake;
            if (!hasMotion && !hasInput) {
              if (r.isBraking) {
                r.isBraking = false;
                if (isSel) updatePhysicsTelemetryUI(r);
              }
              return;
            }

            // 質量による慣性スケーリング（基準12kg：重いほど加減速・制動が鈍く慣性が強く働く）
            const massAccelScale = Math.min(1.0, 12.0 / mass);
            const massInertiaScale = 12.0 / (4.0 + 0.667 * mass); // 1kg->2.57, 12kg->1.00, 20kg->0.69, 30kg->0.50
            // 路面摩擦による最大グリップ加速度 (μ * g, g = 9800 mm/s^2)
            const gripLimit = Math.max(140, mu * 9800);

            // 入力ベクトルをワールド方向（SVG座標系：+X右, +Y下）に変換
            let dirX = 0;
            let dirY = 0;
            if (moveX !== 0 || moveY !== 0) {
              const len = Math.hypot(moveX, moveY);
              const nx = moveX / len;
              const ny = moveY / len;
              if (inpDriveMode.value === 'robot') {
                const forward = -ny;
                const strafe = nx;
                const rad = (r.angle * Math.PI) / 180;
                dirX = forward * Math.cos(rad) - strafe * Math.sin(rad);
                dirY = forward * Math.sin(rad) + strafe * Math.cos(rad);
              } else {
                dirX = nx;
                dirY = ny;
              }
            }

            let brakingNow = spaceBrake;

            // 1. 並進力学更新
            if (spaceBrake) {
              // アクティブブレーキ（摩擦グリップとブレーキ力、質量慣性を考慮）
              if (prevSpeed > 0.1) {
                const effectiveBrake = limits.brake;
                const drop = effectiveBrake * dt;
                if (drop >= prevSpeed) {
                  vx = 0;
                  vy = 0;
                } else {
                  const ratio = (prevSpeed - drop) / prevSpeed;
                  vx *= ratio;
                  vy *= ratio;
                }
              }
            } else if (dirX !== 0 || dirY !== 0) {
              // 推進力印加（加速度上限・質量慣性・タイヤ摩擦グリップで制限）
              const driveAccel = limits.accel;

              // 進行方向と逆向きの入力ならブレーキ力を上乗せ（カウンターブレーキ）
              const dot = vx * dirX + vy * dirY;
              let appliedAccel = driveAccel;
              if (prevSpeed > 40 && dot < 0) {
                brakingNow = true;
                const counterBrake = limits.brake;
                appliedAccel = Math.max(driveAccel, counterBrake);
              }

              vx += dirX * appliedAccel * dt;
              vy += dirY * appliedAccel * dt;

              // 横滑り（入力方向と直交する慣性成分）を摩擦グリップで減衰
              const parallel = vx * dirX + vy * dirY;
              const latX = vx - parallel * dirX;
              const latY = vy - parallel * dirY;
              const latSpd = Math.hypot(latX, latY);
              if (latSpd > 0.5) {
                const lateralGripDecel = mu * 5200 * Math.sqrt(12.0 / mass);
                const latDrop = Math.min(latSpd, lateralGripDecel * dt);
                const latRatio = (latSpd - latDrop) / latSpd;
                vx = parallel * dirX + latX * latRatio;
                vy = parallel * dirY + latY * latRatio;
              }
            } else {
              // キー非押下時：路面摩擦＋転がり抵抗による慣性滑走減速
              if (prevSpeed > 0.1) {
                const coulombDecel = mu * 2600 * Math.sqrt(12.0 / mass);
                const viscousDecel = (0.28 * mu + 0.05) * prevSpeed * (12.0 / (5.0 + 0.58 * mass));
                const totalDecel = coulombDecel + viscousDecel;
                const drop = totalDecel * dt;
                if (drop >= prevSpeed) {
                  vx = 0;
                  vy = 0;
                } else {
                  const ratio = (prevSpeed - drop) / prevSpeed;
                  vx *= ratio;
                  vy *= ratio;
                }
              }
            }

            // 速度上限クランプ
            const nextSpeed = Math.hypot(vx, vy);
            if (nextSpeed > maxSpeed) {
              const clampRatio = maxSpeed / nextSpeed;
              vx *= clampRatio;
              vy *= clampRatio;
            } else if (nextSpeed < 2 && dirX === 0 && dirY === 0) {
              vx = 0;
              vy = 0;
            }

            // 2. 回転力学更新（慣性モーメント I ∝ m * (W^2 + L^2) を反映）
            const maxRotSpeed = motionLimits(r).rot;
            const sizeRatio = ((r.widthMm || 650) ** 2 + (r.lengthMm || 650) ** 2) / (650 ** 2 + 650 ** 2);
            const inertiaFactor = Math.max(0.25, (mass / 12.0) * sizeRatio);
            const rotGrip = Math.max(0.22, Math.min(1.8, mu / 0.60));

            if (spaceBrake) {
              const rotBrake = (brakePower / 5000) * (760 / Math.sqrt(inertiaFactor)) * Math.max(0.35, rotGrip);
              if (Math.abs(omega) <= rotBrake * dt) {
                omega = 0;
              } else {
                omega -= Math.sign(omega) * rotBrake * dt;
              }
            } else if (rotDir !== 0) {
              const isCounterRot = omega !== 0 && Math.sign(omega) !== rotDir;
              const baseRotAcc = (maxAccel / 3000) * (620 / (0.35 + 0.65 * inertiaFactor)) * rotGrip;
              const rotAcc = isCounterRot
                ? Math.max(baseRotAcc, (brakePower / 5000) * (720 / Math.sqrt(inertiaFactor)) * Math.max(0.35, rotGrip))
                : baseRotAcc;
              if (isCounterRot) brakingNow = true;
              omega += rotDir * rotAcc * dt;
              if (Math.abs(omega) > maxRotSpeed) {
                omega = Math.sign(omega) * maxRotSpeed;
              }
            } else if (Math.abs(omega) > 0.1) {
              const rotFriction = (mu * 480 + 45) / Math.sqrt(inertiaFactor);
              const rotDrop = rotFriction * dt;
              if (rotDrop >= Math.abs(omega)) {
                omega = 0;
              } else {
                omega -= Math.sign(omega) * rotDrop;
              }
            }

            // 3. 座標・姿勢の積分と木枠（壁）物理衝突解決
            const priorPose = {x:r.x,y:r.y,angle:r.angle};
            r.x += vx * PX_PER_MM * dt;
            r.y += vy * PX_PER_MM * dt;

            r.angle += omega * dt;
            while (r.angle > 180) r.angle -= 360;
            while (r.angle < -180) r.angle += 360;

            r.vxMm = vx;
            r.vyMm = vy;
            r.omegaDeg = omega;
            r.isBraking = brakingNow;

            if (wallConfig.enabled) {
              const wRes = resolveRobotWallCollisions(r, true);
              if (isSel && wallContactBadge) {
                if (wRes.hit) {
                  wallContactBadge.textContent = `接触: ${wRes.hitWalls[0]}`;
                  wallContactBadge.className = 'text-[10px] px-1.5 py-0.5 rounded bg-rose-700 text-white font-bold';
                } else {
                  wallContactBadge.textContent = '非接触';
                  wallContactBadge.className = 'text-[10px] px-1.5 py-0.5 rounded bg-gray-700 text-gray-300 font-mono';
                }
              }
            } else {
              r.x = Math.max(545, Math.min(1260, r.x));
              r.y = Math.max(65, Math.min(775, r.y));
            }

            if(!carriedSweepFree(r,priorPose,r)||!pushedBasketWallFree(r)){Object.assign(r,priorPose,{vxMm:0,vyMm:0,omegaDeg:0,isBraking:true});}
            // サプライ接触（A得点 5点）の自動検知
            if ((r.team === 'red' && !matchState.redTouchedSupply) || (r.team === 'blue' && !matchState.blueTouchedSupply)) {
              const touchR = (Math.max(r.widthMm, r.lengthMm) * 0.5) * PX_PER_MM + 4;
              for (let sIdx = 0; sIdx < suppliesState.length; sIdx++) {
                const s = suppliesState[sIdx];
                if (s.strategyReservedBy) continue;
                if (Math.hypot(s.x - r.x, s.y - r.y) <= touchR) {
                  if (r.team === 'red') matchState.redTouchedSupply = true;
                  if (r.team === 'blue') matchState.blueTouchedSupply = true;
                  updateScoreboard();
                  break;
                }
              }
            }

            anyRobotMoved = true;

            if (isSel) {
              updateCoordHUD(r, r.x, r.y);
              updatePhysicsTelemetryUI(r);
              const { xMm, yMm } = svgToFieldMm(r.x, r.y);
              inpRobotX.value = xMm;
              inpRobotY.value = yMm;
              const roundedAng = Math.round(r.angle);
              inpRobotAngleRange.value = Math.max(-180, Math.min(180, roundedAng));
              inpRobotAngle.value = roundedAng;
              lblRobotAngle.textContent = `${roundedAng}°`;
            }
          });

          if (anyRobotMoved) {
            const beforeRobotContact=robots.map(r=>({r,x:r.x,y:r.y,angle:r.angle}));
            resolveRobotToRobotCollisions();
            if (wallConfig.enabled) {
              robots.forEach((rob) => { if (rob.visible) resolveRobotWallCollisions(rob, true); });
            }
            for(const {r,...pose} of beforeRobotContact)if(!carriedSweepFree(r,pose,r))Object.assign(r,pose,{vxMm:0,vyMm:0,omegaDeg:0});
            renderRobots();
            updateScoreboard();
          } else {
            // 接触ハイライトの自然消滅用に壁レイヤーを更新
            const nowMs = performance.now();
            const hasRecentHit = Object.values(wallHitTimestamps).some((t) => nowMs - t < 420);
            if (hasRecentHit) renderWallsLayer();
          }
        }

        // 3分間タイマーのカウントダウン
        if (matchState.timerRunning) {
          matchState.timerRemainingSec = Math.max(0, matchState.timerRemainingSec - dt);
          updateTimerUI();
          if (matchState.timerRemainingSec <= 0) {
            matchState.timerRunning = false;
            updateTimerUI();
            const rep = computeCurrentScoreReport();
            showToast(`⏱ 競技終了（3:00経過）— ${rep.verdict.label}`);
          }
        }

        requestAnimationFrame(driveLoop);
      }

