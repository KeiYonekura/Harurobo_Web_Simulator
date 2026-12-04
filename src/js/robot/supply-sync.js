      function syncHeldSupplies() {
        robots.forEach((r) => {
          if (!r.holders) return;
          r.holders.forEach((h) => {
            if (!h.heldSupplyId) return;
            const sup = suppliesState.find((s) => s.id === h.heldSupplyId);
            if (!sup) {
              // A legacy H-slot may hold a front; the extension synchronizes that object.
              if (basketsState.some(b=>b.type==='front'&&b.id===h.heldSupplyId)) return;
              h.heldSupplyId = null;
              return;
            }
            const pos = getHolderWorldPos(r, h);
            sup.x = pos.x;
            sup.y = pos.y;
            const mainSupEl = suppliesLayer.querySelector(`[data-id="${sup.id}"]`);
            if (mainSupEl) {
              mainSupEl.setAttribute('transform', `translate(${sup.x}, ${sup.y})`);
            }
          });
        });
      }

      function releaseSupplyFromAllHolders(supplyId) {
        let released = false;
        robots.forEach((r) => {
          if (!r.holders) return;
          r.holders.forEach((h) => {
            if (h.heldSupplyId === supplyId) {
              h.heldSupplyId = null;
              released = true;
            }
          });
        });
        return released;
      }

      function trySnapSupplyToHolder(supply) {
        releaseSupplyFromAllHolders(supply.id);

        let bestMatch = null;
        let bestDist = Infinity;

        robots.forEach((r) => {
          if (!r.visible || !r.holders || r.team !== supply.team) return;
          r.holders.forEach((h, hIdx) => {
            if (h.heldSupplyId) return;
            const pos = getHolderWorldPos(r, h);
            const dist = Math.hypot(supply.x - pos.x, supply.y - pos.y);
            if (pickupContact(r, h, supply) && dist < bestDist) {
              bestDist = dist;
              bestMatch = { robot: r, holder: h, holderIndex: hIdx, pos };
            }
          });
        });

        if (bestMatch) {
          removeSupplyFromAllBaskets(supply.id);
          bestMatch.holder.heldSupplyId = supply.id;
          supply.x = bestMatch.pos.x;
          supply.y = bestMatch.pos.y;
          const mainSupEl = suppliesLayer.querySelector(`[data-id="${supply.id}"]`);
          if (mainSupEl) {
            mainSupEl.setAttribute('transform', `translate(${supply.x}, ${supply.y})`);
          }
          showToast(`${supply.label} を ${bestMatch.robot.name} の保持円 #${bestMatch.holderIndex + 1} に収納しました`);
          return true;
        }
        return false;
      }

