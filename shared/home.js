(() => {
  'use strict';
  const root = document.documentElement;
  const cards = Array.from(document.querySelectorAll('.postcard'));
  const words = {
    en: { choose: 'Choose your world', dino: 'Paint, build and race', crocodile: 'Swim, catch fish and grow', flowers: 'Fly together and wake the flowers' },
    es: { choose: 'Elige tu mundo', dino: 'Pinta, construye y corre', crocodile: 'Nada, pesca y crece', flowers: 'Vuelen juntos y despierten las flores' },
    nl: { choose: 'Kies je wereld', dino: 'Verf, bouw en race', crocodile: 'Zwem, vang vissen en groei', flowers: 'Vlieg samen en maak de bloemen wakker' },
    pl: { choose: 'Wybierz swój świat', dino: 'Maluj, buduj i ścigaj się', crocodile: 'Pływaj, łap ryby i rośnij', flowers: 'Latajcie razem i budźcie kwiaty' },
  };
  const language = [...(navigator.languages || []), navigator.language]
    .map(tag => String(tag).toLowerCase().split(/[-_]/)[0]).find(tag => Object.hasOwn(words, tag)) || 'es';
  root.lang = language;
  document.querySelectorAll('[data-copy]').forEach(el => { el.textContent = words[language][el.dataset.copy]; });
  const map = ToyIcons.svg('islandMap', 40);
  document.querySelector('.map-stamp').innerHTML = map;
  document.getElementById('world-favicon').href = 'data:image/svg+xml,' + encodeURIComponent(map);
  if (location.protocol !== 'file:') {
    for (const card of cards) card.href = './' + card.dataset.destination + '/';
  }

  function move(direction) {
    const current = Math.max(0, cards.indexOf(document.activeElement));
    cards[Math.max(0, Math.min(cards.length - 1, current + direction))].focus();
  }
  const arrows = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  window.addEventListener('keydown', event => {
    delete root.dataset.controller;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (Object.hasOwn(arrows, event.key)) {
      event.preventDefault();
      move(arrows[event.key]);
    } else if (event.key === ' ' && cards.includes(document.activeElement)) {
      event.preventDefault();
      if (!event.repeat) document.activeElement.click();
    }
  });
  window.addEventListener('pointerdown', () => { delete root.dataset.controller; });

  // Confirm on release so a held A cannot also start the game on the next page.
  let frame = 0, previous = null, armed = false;
  function poll() {
    frame = 0;
    let pad;
    try { pad = Array.from(navigator.getGamepads?.() || []).find(p => p?.connected && p.mapping === 'standard'); }
    catch { return; }
    if (!pad || document.hidden) { previous = null; armed = false; return; }
    const pressed = i => !!pad.buttons[i]?.pressed;
    const x = pad.axes[0] || 0, y = pad.axes[1] || 0;
    const axis = Math.abs(x) > Math.abs(y) ? x : y;
    let direction = Math.abs(axis) > .55 ? Math.sign(axis) : 0;
    if (pressed(15) || pressed(13)) direction = 1;
    else if (pressed(14) || pressed(12)) direction = -1;
    const confirm = pressed(0);
    if (previous?.index === pad.index) {
      if (direction && direction !== previous.direction) { root.dataset.controller = ''; move(direction); }
      if (confirm && !previous.confirm) {
        root.dataset.controller = '';
        if (!cards.includes(document.activeElement)) cards[0].focus();
        armed = true;
      }
      if (armed && !confirm && previous.confirm) { armed = false; document.activeElement?.click(); }
    } else { armed = false; }
    previous = { index: pad.index, confirm, direction };
    frame = requestAnimationFrame(poll);
  }
  function startPolling() { if (!frame && !document.hidden) frame = requestAnimationFrame(poll); }
  function stopPolling() { cancelAnimationFrame(frame); frame = 0; previous = null; armed = false; }
  window.addEventListener('gamepadconnected', startPolling);
  window.addEventListener('pageshow', startPolling);
  window.addEventListener('pagehide', stopPolling);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopPolling(); else startPolling(); });
})();
