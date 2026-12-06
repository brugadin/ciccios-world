(() => {
  'use strict';
  const panel = document.getElementById('world-menu');
  const current = panel.dataset.world;
  const copy = {
    en: { worlds: 'Worlds', current: 'Playing', close: 'Close' },
    es: { worlds: 'Mundos', current: 'Jugando', close: 'Cerrar' },
    nl: { worlds: 'Werelden', current: 'Je speelt', close: 'Sluiten' },
    pl: { worlds: 'Światy', current: 'Teraz grasz', close: 'Zamknij' }
  };
  const files = { crocodile: 'Ciccios-Crocodile.html', dino: 'Ciccios-Dino-World.html', flowers: 'Ciccio-and-Ada-Flower-Garden.html' };
  const inWorldFolder = /\/(?:dino|crocodile|flowers)\/(?:index\.html)?$/i.test(location.pathname);
  const base = new URL(inWorldFolder ? '../' : './', location.href);
  const standalone = location.protocol === 'file:' && !inWorldFolder;
  const choices = Array.from(panel.querySelectorAll('[data-destination]'));
  const closeButton = panel.querySelector('.worlds-close');
  let opener = null;
  const lang = () => copy[document.documentElement.lang.split('-')[0]] || copy.en;
  const picture = (name, size) => globalThis.ToyIcons.svg(name, size);

  function destination(world) {
    return new URL(standalone ? files[world] : world + '/', base).href;
  }

  function render() {
    const words = lang();
    panel.querySelector('h2').textContent = words.worlds;
    closeButton.setAttribute('aria-label', words.close);
    panel.querySelectorAll('[data-world-icon]').forEach(el => {
      el.innerHTML = picture(el.dataset.worldIcon, el.classList.contains('world-emblem') ? 60 : 24);
    });
    for (const link of choices) {
      const here = link.dataset.destination === current;
      const state = link.querySelector('.world-state');
      if (here) {
        link.removeAttribute('href');
        link.setAttribute('aria-current', 'page');
        state.replaceChildren(document.createTextNode(words.current));
        state.insertAdjacentHTML('beforeend', picture('check', 20));
      } else {
        link.href = destination(link.dataset.destination);
        state.innerHTML = picture('right', 24);
      }
    }
    document.querySelectorAll('[data-world-menu]').forEach(button => {
      button.setAttribute('aria-label', words.worlds);
      button.title = words.worlds;
      if (standalone) {
        button.setAttribute('aria-haspopup', 'dialog');
        button.setAttribute('aria-controls', 'world-menu');
        button.setAttribute('aria-expanded', String(panel.open));
      }
      const text = button.querySelector('[data-world-label]');
      if (text) text.textContent = words.worlds;
      const stamp = button.querySelector('[data-world-stamp]');
      if (stamp) stamp.innerHTML = picture('islandMap', 26);
    });
  }

  function open(button) {
    if (!standalone) {
      location.assign(new URL(location.protocol === 'file:' ? 'index.html' : './', base));
      return;
    }
    if (panel.open) return;
    opener = button;
    render();
    panel.showModal();
    opener?.setAttribute('aria-expanded', 'true');
    panel.querySelector('a[href]').focus();
  }

  function moveFocus(step) {
    const buttons = [...panel.querySelectorAll('a[href]'), closeButton];
    const currentIndex = buttons.indexOf(document.activeElement);
    buttons[(currentIndex + step + buttons.length) % buttons.length].focus();
  }
  function action(key) {
    if (!panel.open) return false;
    if (key === 'confirm') document.activeElement?.click();
    else if (key === 'back' || key === 'pause') panel.close();
    return true;
  }

  closeButton.addEventListener('click', () => panel.close());
  panel.addEventListener('close', () => {
    opener?.setAttribute('aria-expanded', 'false');
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-world-menu]');
    if (button) open(button);
  });
  window.addEventListener('keydown', event => {
    if (!panel.open) return;
    event.stopImmediatePropagation();
    if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      moveFocus(event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1);
    }
    else if (event.key === 'Escape') { event.preventDefault(); panel.close(); }
  }, true);
  window.addEventListener('keyup', event => { if (panel.open) event.stopImmediatePropagation(); }, true);
  document.addEventListener('DOMContentLoaded', () => {
    render();
    document.getElementById('world-favicon').href = current === 'crocodile'
      ? panel.querySelector('.lagoon-emblem img').src
      : 'data:image/svg+xml,' + encodeURIComponent(picture(current === 'flowers' ? 'garden' : 'brand', 32));
  }, { once: true });
  window.addEventListener('pageshow', event => { if (event.persisted && panel.open) panel.close(); });
  new MutationObserver(() => { if (globalThis.ToyIcons) render(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  window.CiccioWorldMenu = {
    label: () => lang().worlds, open, render, action,
    nav: (step = 1) => { if (!panel.open) return false; moveFocus(step < 0 ? -1 : 1); return true; }
  };
})();
