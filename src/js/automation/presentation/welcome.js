for (let i = 0; i < 36; i++) {
    const petal = document.createElement('i');
    petal.style.cssText = `left:${(i * 37) % 100}%;--petal-rest:${(i * 23)%100}%;width:${8 + i % 7}px;height:${10 + i % 8}px;animation-duration:${4 + i % 5}s;animation-delay:-${i % 6}s`;
    autoEl('autoWelcome').querySelector('.auto-petals').append(petal);
}
function autoDismissWelcome() { autoEl('autoWelcome').close(); try {
    sessionStorage.setItem('harurobo14-welcome', '1');
}
catch (_) { } }
autoEl('autoWelcomeStart').onclick = autoDismissWelcome;
autoEl('autoWelcome').addEventListener('cancel', autoDismissWelcome);
function autoInitWelcome() { try {
    if (sessionStorage.getItem('harurobo14-welcome'))
        return;
}
catch (_) { } autoEl('autoWelcome').showModal(); }
