let autoDrag = null;
autoPanel.querySelector('.auto-top').addEventListener('pointerdown', e => { if (e.target.closest('button'))
    return; const p = autoPanel.getBoundingClientRect(); autoDrag = { x: e.clientX - p.left, y: e.clientY - p.top }; e.target.setPointerCapture?.(e.pointerId); });
window.addEventListener('pointermove', e => { if (!autoDrag)
    return; autoPanel.style.left = Math.max(0, Math.min(window.innerWidth - autoPanel.offsetWidth, e.clientX - autoDrag.x)) + 'px'; autoPanel.style.top = Math.max(0, Math.min(window.innerHeight - autoPanel.offsetHeight, e.clientY - autoDrag.y)) + 'px'; autoPanel.style.right = 'auto'; });
window.addEventListener('pointerup', () => autoDrag = null);
