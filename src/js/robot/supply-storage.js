      function isSupplyHeldByAnyRobot(supplyId) {
        return robots.some((r) => r.holders && r.holders.some((h) => h.heldSupplyId === supplyId));
      }

      function findBasketStoringSupply(supplyId) {
        return basketsState.find((b) => b.storedSupplyIds && b.storedSupplyIds.includes(supplyId)) || null;
      }

      function removeSupplyFromAllBaskets(supplyId) {
        let removedFrom = null;
        basketsState.forEach((b) => {
          if (!b.storedSupplyIds) return;
          const idx = b.storedSupplyIds.indexOf(supplyId);
          if (idx !== -1) {
            b.storedSupplyIds.splice(idx, 1);
            removedFrom = b;
          }
        });
        return removedFrom;
      }

      // Shared top-down packing for live SVG, enlarged view and replay/video.
      // Only the displayed radius is scaled; physical supply.radius is unchanged.
      function getStoredSlotOffset(index, total, basketRadius, supplyRadius) {
        const r = Math.max(0, supplyRadius);
        // Leave room for the basket rim, inner mesh border and ball outline.
        const inner = Math.max(0, basketRadius - 2.2);
        let ring = 0, angle = 0, outer = 0;
        if (total > 1 && total <= 6) {
          outer = ring = r * 1.10 / Math.sin(Math.PI / total);
          angle = index * 2 * Math.PI / total - Math.PI / 2;
        } else if (total >= 7) {
          let remaining = total - 1, offset = index - 1, layer = 1;
          while (remaining > 0) {
            const count = Math.min(6 * layer, remaining);
            // Minimum angular spacing and clearance from the preceding ring.
            const ringR = r * 2.2 * layer;
            outer = ringR;
            if (offset >= 0 && offset < count) {
              ring = ringR;
              angle = offset * 2 * Math.PI / count - Math.PI / 2 + (layer % 2 === 0 ? Math.PI / count : 0);
            }
            offset -= count;
            remaining -= count;
            layer++;
          }
        }
        const fit = outer + r > 0 ? Math.min(1, inner / (outer + r)) : 1;
        return { dx: Math.cos(angle) * ring * fit, dy: Math.sin(angle) * ring * fit,
                 drawRadius: r * fit };
      }

      function syncStoredSupplies() {
        basketsState.forEach((b) => {
          if (!b.storedSupplyIds || b.storedSupplyIds.length === 0) return;
          const total = b.storedSupplyIds.length;
          b.storedSupplyIds.forEach((supId, idx) => {
            const sup = suppliesState.find((s) => s.id === supId);
            if (!sup) return;
            const offset = getStoredSlotOffset(idx, total, b.radius, sup.radius);
            sup.x = b.x + offset.dx;
            sup.y = b.y + offset.dy;
            const mainSupEl = suppliesLayer.querySelector(`[data-id="${sup.id}"]`);
            if (mainSupEl) {
              mainSupEl.setAttribute('transform', `translate(${sup.x}, ${sup.y})`);
            }
          });
        });
      }

      function tryStoreSupplyInBasket(supply) {
        removeSupplyFromAllBaskets(supply.id);

        let targetBasket = null;
        let bestDist = Infinity;

        basketsState.forEach((b) => {
          if (b.strategyHeldBy) return;
          const dist = Math.hypot(supply.x - b.x, supply.y - b.y);
          const acceptRadius = b.radius + supply.radius + 5;
          if (dist <= acceptRadius && dist < bestDist) {
            bestDist = dist;
            targetBasket = b;
          }
        });

        if (targetBasket) {
          if (!targetBasket.storedSupplyIds) targetBasket.storedSupplyIds = [];
          if (!targetBasket.storedSupplyIds.includes(supply.id)) {
            targetBasket.storedSupplyIds.push(supply.id);
          }
          syncStoredSupplies();
          return targetBasket;
        }
        return null;
      }

