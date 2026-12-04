let autoAudio = null;
function autoBeep(high = false) { if (!autoEl('autoSound').checked)
    return; try {
    autoAudio ??= new (window.AudioContext || window.webkitAudioContext)();
    autoAudio.resume().catch(() => { });
    const o = autoAudio.createOscillator(), g = autoAudio.createGain();
    o.frequency.value = high ? 1050 : 600;
    g.gain.value = .07;
    o.connect(g);
    g.connect(autoAudio.destination);
    o.start();
    o.stop(autoAudio.currentTime + .12);
}
catch (_) { } }
