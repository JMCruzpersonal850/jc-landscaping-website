(function () {
  const menu = document.querySelector('.main-nav');
  const button = document.querySelector('.nav-toggle');
  if (menu && button) {
    function openMenu(open) {
      menu.classList.toggle('is-open', open);
      button.setAttribute('aria-expanded', String(open));
    }
    button.addEventListener('click', () => openMenu(button.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (event) => { if (event.target.closest('a')) openMenu(false); });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        openMenu(false);
        button.focus();
      }
    });
  }
  const frame = document.querySelector('[data-quote-frame]');
  if (!frame) return;
  const formOrigin = new URL(frame.src).origin;
  window.addEventListener('message', (event) => {
    if (event.origin !== formOrigin || event.source !== frame.contentWindow ||
        !event.data || event.data.type !== 'lcf-resize' ||
        typeof event.data.height !== 'number' || !Number.isFinite(event.data.height) ||
        event.data.height < 1 || event.data.height > 4000) return;
    const nextHeight = Math.max(320, Math.ceil(event.data.height));
    frame.style.height = nextHeight + 'px';
  });
})();
