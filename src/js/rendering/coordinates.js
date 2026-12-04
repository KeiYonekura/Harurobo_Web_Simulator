      // =========================================================================
      // 座標・拡大図Aヘルパー
      // =========================================================================
      // Fixed team ownership; selected robot only changes the inset of its own team.
      function getDetailAFocus(team='red', list=robots, selected=selectedRobotId, preferred=[]) {
        const candidates=list.filter(r=>r.team===team&&r.visible);
        const robot=candidates.find(r=>preferred.includes(r.id)) || candidates.find(r=>r.id===selected) || candidates[0] || null;
        const start=team==='red'?RED_START_CENTER:BLUE_START_CENTER;
        return {x:robot?robot.x:start.x,y:robot?robot.y:start.y,robot};
      }
      function mainToDetailACoords(mainX, mainY, team='red') {
        const focus = getDetailAFocus(team,robots,selectedRobotId,detailTrackedIds());
        return {x: DETAIL_A_CLIP_CENTER.x+(mainX-focus.x)*DETAIL_A_SCALE,
                y: DETAIL_A_CLIP_CENTER.y+(mainY-focus.y)*DETAIL_A_SCALE};
      }
      function detailTrackedIds(){return autoState.running?(duelActive()?duelIds():[autoRobot()?.id]):[];}
      function detailVisibleTeams(team=null){return ['red','blue'].filter(t=>detailVisibility[t]&&(!team||team===t));}
      function detailLayout(team=null){
        const shown=detailVisibleTeams(team), stacked=shown.length===2;
        return shown.map((t,i)=>({team:t,dx:team==='blue'?1200:0,dy:stacked?(i===0?-185:185):0}));
      }
      function detailCamera(team=null, running=false){
        const shown=detailVisibleTeams(team);
        if(!running)return shown.length?'65 36 1205 812':'475 36 815 812';
        if(!shown.length)return team==='red'?'550 70 512 700':team==='blue'?'744 70 512 700':'550 70 706 700';
        return team==='red'?'65 36 997 812':team==='blue'?'744 36 861 812':'65 36 1205 812';
      }

      function getLocalCircleWorldPos(robot, circleObj) {
        const rad = (robot.angle * Math.PI) / 180;
        const lx = circleObj.offsetXMm * PX_PER_MM;
        const ly = circleObj.offsetYMm * PX_PER_MM;
        return {
          x: robot.x + lx * Math.cos(rad) - ly * Math.sin(rad),
          y: robot.y + lx * Math.sin(rad) + ly * Math.cos(rad)
        };
      }

      function getHolderWorldPos(robot, holder) {
        return getLocalCircleWorldPos(robot, holder);
      }

      function getReleaserWorldPos(robot, releaser) {
        return getLocalCircleWorldPos(robot, releaser);
      }

