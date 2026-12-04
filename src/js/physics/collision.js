      // 回転矩形（ロボット本体+前方アーム）の頂点取得（SVG座標）
      function getRobotObbCorners(robot) {
        const lenPx = (robot.lengthMm || 650) * PX_PER_MM;
        const widPx = (robot.widthMm || 650) * PX_PER_MM;
        const armPx = (robot.armReachMm || 0) * PX_PER_MM;
        const rad = ((robot.angle || 0) * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        const minX = -lenPx / 2;
        const maxX = lenPx / 2 + armPx;
        const minY = -widPx / 2;
        const maxY = widPx / 2;

        const localPts = [
          [minX, minY],
          [maxX, minY],
          [maxX, maxY],
          [minX, maxY]
        ];
        return localPts.map(([lx, ly]) => ({
          x: robot.x + lx * cos - ly * sin,
          y: robot.y + lx * sin + ly * cos
        }));
      }

      function getAabbCorners(w) {
        return [
          { x: w.x, y: w.y },
          { x: w.x + w.w, y: w.y },
          { x: w.x + w.w, y: w.y + w.h },
          { x: w.x, y: w.y + w.h }
        ];
      }

      function projectPoints(pts, ax, ay) {
        let min = Infinity;
        let max = -Infinity;
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i].x * ax + pts[i].y * ay;
          if (p < min) min = p;
          if (p > max) max = p;
        }
        return { min, max };
      }

      // SAT (OBB vs AABB) -> 衝突していればロボットを押し出す MTV { nx, ny, overlap } を返す
      function collideObbWithAabb(robot, wall) {
        const rPts = getRobotObbCorners(robot);
        const wPts = getAabbCorners(wall);
        const rad = ((robot.angle || 0) * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        const axes = [
          { x: 1, y: 0 },
          { x: 0, y: 1 },
          { x: cos, y: sin },
          { x: -sin, y: cos }
        ];

        let minOverlap = Infinity;
        let bestAxis = null;

        for (let i = 0; i < axes.length; i++) {
          const ax = axes[i].x;
          const ay = axes[i].y;
          const p1 = projectPoints(rPts, ax, ay);
          const p2 = projectPoints(wPts, ax, ay);
          const overlap = Math.min(p1.max, p2.max) - Math.max(p1.min, p2.min);
          if (overlap <= 0) return null;
          if (overlap < minOverlap) {
            minOverlap = overlap;
            bestAxis = { x: ax, y: ay };
          }
        }

        // 法線方向を壁中心 -> ロボット中心へ向ける
        const wallCx = wall.x + wall.w / 2;
        const wallCy = wall.y + wall.h / 2;
        const dx = robot.x - wallCx;
        const dy = robot.y - wallCy;
        if (dx * bestAxis.x + dy * bestAxis.y < 0) {
          bestAxis.x = -bestAxis.x;
          bestAxis.y = -bestAxis.y;
        }
        return { nx: bestAxis.x, ny: bestAxis.y, overlap: minOverlap };
      }

      // Circle vs AABB（円筒型ロボット用）
      function collideCircleWithAabb(robot, wall) {
        const radius = (Math.max(robot.widthMm || 650, robot.lengthMm || 650) / 2) * PX_PER_MM;
        const closestX = Math.max(wall.x, Math.min(robot.x, wall.x + wall.w));
        const closestY = Math.max(wall.y, Math.min(robot.y, wall.y + wall.h));
        const dx = robot.x - closestX;
        const dy = robot.y - closestY;
        const distSq = dx * dx + dy * dy;
        if (distSq >= radius * radius) return null;

        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          return { nx: dx / dist, ny: dy / dist, overlap: radius - dist };
        }
        // 中心がAABB内部に入った場合は最も近い辺へ押し出し
        const leftPen = Math.abs(robot.x - wall.x);
        const rightPen = Math.abs(wall.x + wall.w - robot.x);
        const topPen = Math.abs(robot.y - wall.y);
        const botPen = Math.abs(wall.y + wall.h - robot.y);
        const m = Math.min(leftPen, rightPen, topPen, botPen);
        if (m === leftPen) return { nx: -1, ny: 0, overlap: leftPen + radius };
        if (m === rightPen) return { nx: 1, ny: 0, overlap: rightPen + radius };
        if (m === topPen) return { nx: 0, ny: -1, overlap: topPen + radius };
        return { nx: 0, ny: 1, overlap: botPen + radius };
      }

      function triggerWallImpactAlert(impactSpeedMm, wallLabel) {
        if (!wallImpactAlert) return;
        wallImpactAlert.textContent = `⚠ ${wallLabel} へ強衝撃 (${Math.round(impactSpeedMm)} mm/s) — 木枠固定の破損に注意`;
        wallImpactAlert.classList.remove('hidden');
        if (wallImpactAlertTimer) clearTimeout(wallImpactAlertTimer);
        wallImpactAlertTimer = setTimeout(() => {
          wallImpactAlert.classList.add('hidden');
        }, 1800);
      }

      // ロボット1台の全壁衝突解決（位置補正＋速度反発＋壁摩擦）
      function resolveRobotWallCollisions(robot, applyVelocityResponse = true) {
        if (!wallConfig.enabled) return { hit: false, hitWalls: [] };
        const hitWalls = [];
        let maxImpactMm = 0;
        let maxImpactWall = '';
        const now = performance.now();

        for (let iter = 0; iter < 3; iter++) {
          let iterHit = false;
          for (let i = 0; i < FIELD_WALLS.length; i++) {
            const w = FIELD_WALLS[i];
            const res = robot.shape === 'round'
              ? collideCircleWithAabb(robot, w)
              : collideObbWithAabb(robot, w);

            if (res && res.overlap > 0.01) {
              iterHit = true;
              robot.x += res.nx * (res.overlap + 0.02);
              robot.y += res.ny * (res.overlap + 0.02);

              wallHitTimestamps[w.id] = now;
              if (!hitWalls.includes(w.label)) hitWalls.push(w.label);

              if (applyVelocityResponse) {
                const vx = robot.vxMm || 0;
                const vy = robot.vyMm || 0;
                const vn = vx * res.nx + vy * res.ny;
                if (vn < 0) {
                  const impactSpd = -vn;
                  if (impactSpd > maxImpactMm) {
                    maxImpactMm = impactSpd;
                    maxImpactWall = w.label;
                  }
                  // 法線方向反発 + 接線方向壁摩擦スライド
                  const tx = -res.ny;
                  const ty = res.nx;
                  const vt = vx * tx + vy * ty;
                  const newVn = -vn * wallConfig.restitution;
                  const newVt = vt * (1 - wallConfig.wallFriction * 0.25);
                  robot.vxMm = newVn * res.nx + newVt * tx;
                  robot.vyMm = newVn * res.ny + newVt * ty;
                  // 回転角速度も接触で減衰
                  robot.omegaDeg = (robot.omegaDeg || 0) * 0.65;
                }
              }
            }
          }
          // 最終安全クランプ（外周木枠の内側へ）
          robot.x = Math.max(FIELD_INNER_MIN_X + 6, Math.min(FIELD_INNER_MAX_X - 6, robot.x));
          robot.y = Math.max(FIELD_INNER_MIN_Y + 6, Math.min(FIELD_INNER_MAX_Y - 6, robot.y));
          if (!iterHit) break;
        }

        if (maxImpactMm > 850 && maxImpactWall) {
          triggerWallImpactAlert(maxImpactMm, maxImpactWall);
        }
        return { hit: hitWalls.length > 0, hitWalls };
      }

      // ロボット間衝突（質量比による弾性反発＋赤青接触時ファール検知）
      function resolveRobotToRobotCollisions() {
        if (!wallConfig.robotCollision) return false;
        let collidedAny = false;
        const now = performance.now();

        for (let i = 0; i < robots.length; i++) {
          const a = robots[i];
          if (!a.visible) continue;
          for (let j = i + 1; j < robots.length; j++) {
            const b = robots[j];
            if (!b.visible) continue;

            const ra = (Math.max(a.widthMm || 650, a.lengthMm || 650) * 0.48) * PX_PER_MM;
            const rb = (Math.max(b.widthMm || 650, b.lengthMm || 650) * 0.48) * PX_PER_MM;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy);
            const minDist = ra + rb;

            if (dist < minDist) {
              collidedAny = true;
              const nx = dist > 0.001 ? dx / dist : 1;
              const ny = dist > 0.001 ? dy / dist : 0;
              const overlap = minDist - dist;
              const ma = Math.max(1, a.massKg || 12);
              const mb = Math.max(1, b.massKg || 12);
              const invSum = 1 / (ma + mb);

              a.x -= nx * overlap * (mb * invSum);
              a.y -= ny * overlap * (mb * invSum);
              b.x += nx * overlap * (ma * invSum);
              b.y += ny * overlap * (ma * invSum);

              const rvx = (b.vxMm || 0) - (a.vxMm || 0);
              const rvy = (b.vyMm || 0) - (a.vyMm || 0);
              const velAlongNormal = rvx * nx + rvy * ny;
              if (velAlongNormal < 0) {
                const e = Math.min(0.45, wallConfig.restitution + 0.1);
                const impulse = -(1 + e) * velAlongNormal / (1 / ma + 1 / mb);
                a.vxMm = (a.vxMm || 0) - (impulse / ma) * nx;
                a.vyMm = (a.vyMm || 0) - (impulse / ma) * ny;
                b.vxMm = (b.vxMm || 0) + (impulse / mb) * nx;
                b.vyMm = (b.vyMm || 0) + (impulse / mb) * ny;
              }

              // ルール 2.10.1(2): 赤青ロボット接触時の通知＆ファール計上（クールダウン3秒）
              if (isControlMode && ((a.team === 'red' && b.team === 'blue') || (a.team === 'blue' && b.team === 'red'))) {
                if (now - lastRobotContactFoulMs > 3000) {
                  lastRobotContactFoulMs = now;
                  const sel = getSelectedRobot();
                  if (sel && sel.team === 'red') {
                    matchState.redFouls += 1;
                    showToast('⚠ [ファール 2.10.1(2)] 赤青ロボット接触！青チームに +5点');
                  } else if (sel && sel.team === 'blue') {
                    matchState.blueFouls += 1;
                    showToast('⚠ [ファール 2.10.1(2)] 赤青ロボット接触！赤チームに +5点');
                  }
                  updateScoreboard();
                }
              }
            }
          }
        }
        return collidedAny;
      }

      // バスケット・サプライを中央木枠エンクロージャー外＆外周木枠内に押し出す
      function clampCircleOutsideWalls(obj) {
        if (!wallConfig.enabled) return;
        const r = obj.radius || 5;
        obj.x = Math.max(FIELD_INNER_MIN_X + r, Math.min(FIELD_INNER_MAX_X - r, obj.x));
        obj.y = Math.max(FIELD_INNER_MIN_Y + r, Math.min(FIELD_INNER_MAX_Y - r, obj.y));
        for (let i = 4; i < FIELD_WALLS.length; i++) {
          const w = FIELD_WALLS[i];
          const cx = Math.max(w.x, Math.min(obj.x, w.x + w.w));
          const cy = Math.max(w.y, Math.min(obj.y, w.y + w.h));
          const dx = obj.x - cx;
          const dy = obj.y - cy;
          const d = Math.hypot(dx, dy);
          if (d < r) {
            if (d > 0.001) {
              obj.x += (dx / d) * (r - d + 0.5);
              obj.y += (dy / d) * (r - d + 0.5);
            } else {
              const dTop = Math.abs(obj.y - w.y);
              const dBot = Math.abs(w.y + w.h - obj.y);
              if (dTop < dBot) obj.y = w.y - r - 0.5;
              else obj.y = w.y + w.h + r + 0.5;
            }
          }
        }
      }

