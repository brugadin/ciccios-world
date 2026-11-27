/* Ciccio's Dino World · original vector artwork, drawn on a 32-unit grid. */
(() => {
  'use strict';
  const ink = '#254c46';
  const forest = '#337065';
  const grass = '#83c477';
  const mint = '#ade4c7';
  const lagoon = '#64c9ca';
  const sea = '#439aab';
  const mango = '#ffcc66';
  const gold = '#e7a341';
  const coral = '#f48b76';
  const berry = '#cf6476';
  const cream = '#fff3d8';
  const paper = '#fffae9';
  const lilac = '#b6a7da';
  const wood = '#ce9161';
  const p = (d, fill = 'none', stroke = ink, width = 1.9) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const fill = (d, color) => p(d, color, 'none', 0);
  const dot = (x, y, r, color, stroke = 'none', width = 1.7) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="${stroke}" stroke-width="${width}"/>`;
  const line = (d, width = 2.5, color = ink) => p(d, 'none', color, width);
  const stone = (x, y, w, h, rx, color, stroke = ink) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${color}" stroke="${stroke}" stroke-width="1.8"/>`;
  const draw = {};

  draw.brand =
    p('M3 24v-6h3v-6h4V7h5V4h9v3h4v4h2v11h-4v4h-8l-3 3H8v-3H5z', grass, ink, 2) +
    fill('M6 18h3v6h5v2H8v-2H6zm4-6h3v3h-3zm5-5h3v2h-3z', '#65a66b') +
    fill('M18 19h11v3h-4v3h-7z', '#e5e7a6') +
    p('M19 9h4v2h1v4h-6v-4h1z', paper, ink, 1.3) +
    stone(21, 10.8, 2.1, 3, 0.5, ink, 'none') + dot(22, 11.2, .55, paper) +
    dot(27, 16.1, 1, ink) + fill('M13 16h4v2h-4z', coral) +
    line('M21 20h6', 1.6) + fill('M23 20.8h2v2h-2z', paper);

  draw.footprint =
    p('M8.5 16.1c-2.1-2.3-4.1-5.2-3.3-6.7 1-1.7 4.7.1 7.1 3.2.2-4.2 1.5-9 3.5-9.3 2.6-.4 3.3 5 2.8 9.2 2.8-3.1 6.5-4.9 7.5-3.2.8 1.4-1.4 5-4.7 8.2-1.1 1.3-1.2 3.2-1.8 5.7-.7 2.6-2.8 4.4-5.9 4.1-3.2-.3-5.5-2.5-5.5-5.7 0-1.9.9-3.6.3-5.5z', grass) +
    line('M11.5 22.1c.1 1.5.9 2.4 2.1 2.8', 1.8, mint);
  draw.home =
    p('M6 14v13h7v-8h6v8h7V14l-10-8z', cream) +
    p('M3.2 14.6 14.9 4.4a1.7 1.7 0 0 1 2.2 0l11.7 10.2-2.5 2.7L16 8.5 5.7 17.3z', coral);
  draw.paint =
    p('M3.9 17.4C3.7 10.3 9.4 5.1 17 4.6c5.6-.3 11.3 3 11.7 8.5.4 3.9-1.5 6.6-4.6 6.8-2.2.1-3.2-.9-4.7-.8-1.7.1-2.4 1.6-1.5 3.2 1 1.7.7 4.1-1.7 5-4.9 1.5-12.2-2.7-12.3-9.9z', cream) +
    dot(9.2, 16.7, 2.4, sea) + dot(12.6, 10.6, 2.35, coral) +
    dot(18.9, 9.3, 2.25, gold) + dot(24.2, 13.8, 2.2, grass) +
    dot(12.7, 22.2, 1.6, ink);
  draw.build =
    p('M3 18.4 9.6 15l6.8 3.4v7.3l-6.8 3.6L3 25.7z', lagoon) +
    line('m3.8 18.7 5.8 3 5.9-3m-5.9 3v6.7', 1.35) +
    p('m15.4 18.4 6.6-3.5 7 3.5v7.3l-7 3.6-6.6-3.6z', coral) +
    line('m16 18.8 6 3 6-3m-6 3v6.5', 1.35) +
    p('m9.2 8.4 6.9-3.6 6.8 3.6v7.7l-6.8 3.6-6.9-3.6z', mango) +
    line('m9.9 8.8 6.2 3.1 6.1-3.1m-6.1 3.1v6.8', 1.35);
  draw.explore =
    p('m4 8.5 7.5-3 9 3 7.5-3v20l-7.5 2.6-9-3L4 28z', cream) +
    fill('m4.9 16 5.8-2.6v10.4l-5.8 2.3zm16.5-6.7 5.6-2.2v9l-5.6 2.7z', mint) +
    line('M11.5 6.8v16.6m9-13.7v16.7', 1.1, '#a99873') +
    p('M18 9.1c3.3 0 5.3 2.2 5.3 5.1 0 3.1-3.3 6.3-5.3 8.1-2-1.8-5.3-5-5.3-8.1 0-2.9 2.2-5.1 5.3-5.1z', coral, ink, 1.7) +
    dot(18, 14, 1.7, paper);
  draw.brush =
    p('M13.3 16.7c3.8-4.4 10-11.2 12.2-12.8 1.4-.9 3.1.6 2.3 2.1-1.6 2.9-8 10.1-11.5 13.8z', mango) +
    p('m11.3 17.7 3-3.1 4.3 3.7-3 3.5z', lagoon) +
    p('M3.3 27.8c3.5-1.7 3.9-4.4 4.5-6.3.9-3.3 3.6-4.4 6.4-2.2 2.9 2.3 2.1 5.9-1.2 7.5-2.6 1.4-5.9 2-9.7 1z', coral) +
    line('M9.2 25.2c1.6-.5 2.7-1.3 3-2.1', 1.2, paper);
  draw.bucket =
    p('M5.3 15.8 14 7.1l11.6 10.8L15 27.1a2.3 2.3 0 0 1-3.1 0l-6.6-6.5a3.2 3.2 0 0 1 0-4.8z', lagoon) +
    p('m6.1 16 8-8.1 10.8 10.2z', cream, ink, 1.5) +
    line('M9.1 11.9 7 8.7a3.4 3.4 0 1 1 5.9-3.4l3.2 5.5', 2) +
    p('M26.1 20s-2.5 3.8-2.5 5.4a2.5 2.5 0 0 0 5 0c0-1.6-2.5-5.4-2.5-5.4z', coral, ink, 1.5);
  draw.eraser =
    p('m4.4 17.4 13.9-13a2 2 0 0 1 2.8.1l6.2 6.6a2.2 2.2 0 0 1-.2 3l-13 12H11l-6.6-6.6a1.5 1.5 0 0 1 0-2.1z', coral) +
    p('m4.5 17.3 5.9-5.5 8.3 8.4-5.1 4.9h-2.7l-6.4-6.3a1 1 0 0 1 0-1.5z', cream, ink, 1.5) +
    line('m18.9 7.6 2 2.2', 1.3, paper) + line('M15.1 27.7h13', 1.7, forest);
  draw.rainbow =
    p('M2.8 25v-3.7a13.2 13.2 0 0 1 26.4 0V25h-4v-3.7a9.2 9.2 0 0 0-18.4 0V25z', coral, ink, 1.5) +
    p('M6.5 25v-3.7a9.5 9.5 0 0 1 19 0V25h-3.8v-3.7a5.7 5.7 0 0 0-11.4 0V25z', mango, ink, 1.15) +
    p('M10 25v-3.7a6 6 0 0 1 12 0V25h-3.3v-3.7a2.7 2.7 0 0 0-5.4 0V25z', lagoon, ink, 1.15) +
    p('M2.1 25.1a2.7 2.7 0 0 1 2.6-2.7 3.5 3.5 0 0 1 6.6-.9 2.9 2.9 0 0 1 .9 5.6H4.4a2.4 2.4 0 0 1-2.3-2z', paper, ink, 1.4);
  draw.heart =
    p('M16 27.5C13 25.3 3.2 18.9 3.2 11.8c0-4 2.8-6.7 6.5-6.7 2.7 0 4.9 1.3 6.3 3.7 1.4-2.4 3.7-3.7 6.4-3.7 3.7 0 6.4 2.8 6.4 6.7 0 7-9.8 13.5-12.8 15.7z', paper, '#994b56', 1.7) +
    line('M7 11.9c0-1.7 1.2-3.1 3-3.3', 2, '#ffffff');
  draw.undo =
    line('m12.8 7.2-7.7 6.4 7.7 6.2m-6.6-6.2h10c6.4 0 10 3.1 10 9.7', 3.1);
  draw.redo =
    line('m19.2 7.2 7.7 6.4-7.7 6.2m6.6-6.2h-10c-6.4 0-10 3.1-10 9.7', 3.1);
  draw.rotate =
    line('M23.4 12.2c-2.3-.8-4.7-1.1-7.4-1.1-7 0-12.7 2.7-12.7 6.4S9.1 24 16.1 24c6.1 0 11.2-2 12.5-5.1', 2.4) +
    line('m20.4 6.7 4.4 5.8-6.7 2.5', 2.4) +
    dot(15.9, 17.6, 2.6, mango, ink, 1.4);
  draw.left = line('m19.8 7.5-8.5 8.5 8.5 8.5', 3.2);
  draw.right = line('m12.2 7.5 8.5 8.5-8.5 8.5', 3.2);
  draw.chevron = line('m7.7 12.1 8.3 7.9 8.3-7.9', 2.8);
  const speaker = p('M4.3 12h5.6l6.6-5.5c.7-.6 1.5-.2 1.5.7v17.6c0 .9-.8 1.3-1.5.7L10 20H4.3z', mint);
  draw.sound = speaker + line('M21.1 11.5a7 7 0 0 1 0 9m3.5-12.2a11.8 11.8 0 0 1 0 15.4', 2.1);
  draw.mute = speaker + line('m22.4 12.6 6.2 6.8m0-6.8-6.2 6.8', 2.3, berry);
  draw.fullscreen = line('M5.8 12.3V5.9h6.5m7.4 0h6.5v6.4m0 7.4v6.4h-6.5m-7.4 0H5.8v-6.4', 2.8);
  draw.settings =
    p('m13.5 4.3 5-.1 1 3.3 2.6 1.2 3.1-1.6 3 3.8-2.2 2.6.4 2.8 2.6 2-1.8 4.5-3.3-.1-2.3 1.9-.5 3.3-4.9.7-1.4-3.1-2.8-.8-2.6 1.8-3.5-3.4 1.7-2.9-.7-2.8-3-1.5 1.2-4.8 3.3-.3L11 8.4l.1-2.1z', mint, ink, 1.8) +
    dot(16.2, 16.2, 4.6, paper, ink, 1.9);
  draw.album =
    p('M5.2 6.2 22.1 4.4l2.3 21-16.8 2z', mango) +
    stone(8, 7.1, 19.4, 20, 2, cream) +
    stone(10.5, 9.7, 14.4, 11.8, 1.1, lagoon) +
    fill('m11.4 19.7 4.1-4.3 2.6 2.5 2-1.8 3.8 3.6v.9H11.4z', forest) +
    dot(21.8, 12.9, 1.8, mango) + line('M12 24.5h6.2', 1.4, forest);
  draw.close = line('m8.5 8.5 15 15m0-15-15 15', 3);
  draw.check = line('m5.4 16.7 7 6.5L26.5 8.8', 3.5);
  draw.block =
    p('M3.8 9.3 16 3.8l12.2 5.5V23L16 28.8 3.8 23z', gold) +
    p('M3.8 9.3 16 3.8l12.2 5.5L16 15.4z', mango) +
    fill('m17 16 10.3-5.1v11.5L17 27.3z', wood) + line('M16 15.5v12.4', 1.9);
  draw.remove =
    p('M3.5 10 13 5.3l9.6 4.7v10.4L13 25.2l-9.5-4.8z', cream) +
    line('m4.3 10.4 8.7 4.2 8.8-4.2M13 14.7V24', 1.5) +
    dot(22.4, 22.3, 6.4, coral, ink, 1.7) + line('M19.3 22.3h6.2', 2, paper);
  draw.tree =
    p('m14 14.4 4-.4c-1.2 5.1-.1 9.9 2.5 13.9l-5.5.8c-1.8-4.8-1.8-9.1-1-14.3z', wood) +
    p('M16.4 12.8c-4.3-3.8-9.1-2.8-12.8.5 1.2-5.4 7.3-8.5 12.1-5C13 5.8 12 5.2 9.2 5.2c4-3.2 8.7-1.8 10.1 2.1 4.5-2.6 8.3-.9 10.3 3.4-3.9-1.8-6.2-1.2-9.7.7 4.6 1 7.3 4 6.8 8.6-2.5-3.5-5.2-5.2-9.1-5.7-3 2-4.5 4-5.4 7.3-1.6-3.6.1-7.3 4.2-8.8z', grass, ink, 1.7) +
    dot(16.6, 13.4, 1.5, gold, ink, 1);
  draw.garden =
    line('M15.8 26V14', 1.9, forest) +
    p('M15.7 22c-5.1-.4-7.6-2.8-8-6.5 4.2-.1 7.1 2.4 8 6.5zm.2 2.2c.8-5.4 3.9-7.8 8.2-8.1-.9 4.7-3.8 7.6-8.2 8.1z', grass, ink, 1.3) +
    p('M12.2 7.6c-.7-5 5.8-6 7-.9 3.9-2.4 7.3 2.9 3.2 5.3 2 4.1-3.4 6.9-6 3-3 3.7-8.2.2-5.7-3.2-5-2.2-2.1-7.4 1.5-4.2z', coral, ink, 1.6) +
    dot(16, 10.4, 2.7, mango, ink, 1.2) + line('M8.6 27.2c4.3-1.2 10.8-1.4 15.3-.2', 1.9, forest);
  draw.house =
    p('M7 13h18v14H7z', cream) + p('m3.8 15 11.6-11a1 1 0 0 1 1.3 0l11.6 11H25L16 7.6 7 15z', coral) +
    stone(10.1, 17.6, 5.8, 9.2, .5, wood) + stone(18.5, 16.2, 4, 4.7, .5, lagoon);
  draw.castle =
    p('M3.8 8.8h3.1v3.4h3.3V8.8h3.1v8.8h5.5V8.8h3.1v3.4h3.3V8.8h3v17.9H3.8z', lilac) +
    p('M12.5 26.6v-3a3.6 3.6 0 0 1 7.2 0v3z', cream, ink, 1.4) +
    line('M8 16.3v2.9m16-2.9v2.9', 1.6) +
    line('M16.1 16.5V4.8', 1.6) + p('m16.4 4.9 5.9 1.6-5.9 2z', coral, ink, 1.2);
  draw.bridge =
    p('M3.4 17.4c6.8 1 10.7 1.6 12.7 1.6 4.4 0 8.1-1 12.5-2.1v4.2c-5.9.8-8.2 1.5-12.5 1.5-4.3 0-7.6-.6-12.7-1.4z', wood) +
    line('M6.1 24.9V8.2m19.6 16.7V8.2', 2.6) +
    line('M6.7 9.3q9.3 10 18.4.1m-13.7 3.5v4.5m9.1-4.4v4.3', 1.65) +
    line('M3.1 27c2 1 3.2 1 5.1 0m12 .3c1.6 1 3.6 1 5.2 0', 1.5, sea);
  draw.shelter =
    p('M6.2 14.8h2.7v12.4H6.2zm16.9 0h2.7v12.4h-2.7z', wood, ink, 1.5) +
    p('m2.7 15.6 11-10.4 5.8 1.3 9.5 9.1-2.4 1.7-2.4-1.3-2.8 1.5-2.6-1.1-2.6 1.5-2.6-1.3-2.7 1.2-2.3-1.3-3 1z', mango) +
    line('m8.6 14.7 5.5-6.1m2.9-.2-1.7 6.4m4-4.7 3.4 4.1', 1.15, '#a16b3b') +
    line('M4.1 27.3h24', 1.8, forest);
  draw.hand =
    p('m6.7 16.4 3.5 3.1-2.4-9.1a2 2 0 0 1 3.8-1.1l2 6.7-1.5-10.7a2 2 0 0 1 4-.5l1.4 10.1.1-9.2a1.9 1.9 0 0 1 3.8.1l-.1 10.4 1.6-6.3a1.8 1.8 0 0 1 3.5 1l-2.1 10.3c-.9 4.6-3.3 7.4-7.9 7.8-3.4.3-5.9-1.1-8.2-3.9l-4.8-6.2c-1.2-1.8.8-4.2 3.3-2.5z', '#f7ce94');
  draw.food =
    p('M16.1 12.8c-1.9-2.5-5.6-3.5-8.9-1.8-5.5 2.9-4.8 11 .1 15.3 2.9 2.6 5 2.3 8.2.7 3.1 1.6 5.1 2 8.1-.3 5.3-4.1 7-12.3 1.8-15.5-2.9-1.9-6.2-1.6-9.3 1.6z', coral) +
    p('M17.1 10c.6-4.3 3.7-6.6 8.1-6.2-.7 4.7-3.4 7.1-8.1 6.2z', grass, ink, 1.5) +
    line('M16 12.1c.4-3.2-.3-5.6-2.1-7.6', 2) + line('M7.7 17c.1-1.8 1-2.8 2.6-3.1', 1.7, paper);
  draw.ride =
    p('m3.5 15 5-.7 2.4-3.1 9 .1 3.5-6.1 4.9.3 1.5 3.3-.5 4-5 .6-2.2 6.6-1 6.4h-3.8l.2-5.7h-4.3l-1.3 5.7H8.6l.9-8.5-2.5-.5z', grass, ink, 1.7) +
    p('m11.7 11.3 6.8.1-1.4 5h-5.4z', wood, ink, 1.25) +
    dot(26.3, 8, .9, ink) + line('m13.1 10.8 1.2-3.5 3 1.7 2 .1', 2.2) + dot(15, 4.4, 1.7, mango, ink, 1.1);
  draw.follow =
    p('M6.7 6.4c2-.9 4.2.7 4.7 3.3.4 2.4-.4 3.5-.1 5.6l-4.5.7c-.2-1.9-1.7-2.9-2.1-4.9-.5-2.3.3-4 2-4.7z', grass, ink, 1.6) +
    p('m6.8 17 4.7-.6.2 1.6c.3 1.9-1 3-2.2 3.2-1.5.2-2.7-.8-2.8-2.5z', grass, ink, 1.55) +
    p('M24.2 13.5c2.1.5 3 2.7 2.1 5.1-.9 2.3-2.3 2.7-3 4.6l-4.3-1.7c1-1.7.4-3.4 1.2-5.2.8-2.1 2.2-3.1 4-2.8z', mango, ink, 1.6) +
    p('m18.6 23 4.3 1.6-.7 1.6c-.7 1.6-2.1 1.9-3.3 1.4-1.4-.6-1.6-2-1-3.2z', mango, ink, 1.55);
  draw.egg =
    p('M16 3.9c-4.4 0-10.3 8.4-10.3 15.2 0 5.3 4.1 9.1 10.3 9.1s10.3-3.8 10.3-9.1c0-6.8-5.9-15.2-10.3-15.2z', cream) +
    p('m6.1 19.7 5-3.5 3.7 2.7 4.4-4.1 2.2 1.5', 'none', forest, 1.65) +
    dot(14, 10.7, 1.9, coral) + dot(21.1, 21.7, 2.1, grass) + dot(11.6, 23.7, 1.3, lagoon);
  draw.music =
    p('m11.1 8.1 15.2-3.5v16.1c0 3.2-5.8 5.3-7.4 2.2-1.3-2.7 1.7-5.8 5-5.6V9.2L13.5 12v12c0 3.9-6.9 5.5-8.2 2.1-1-2.8 2.1-5.7 5.8-5.4z', lilac, ink, 1.7);
  draw.lock =
    p('M9.6 13V10a6.4 6.4 0 0 1 12.8 0v3h-3v-3a3.4 3.4 0 0 0-6.8 0v3z', mint, ink, 1.8) +
    stone(6.6, 12.5, 18.8, 15.2, 2.8, mango) +
    dot(16, 18.8, 2, ink) + line('M16 20v2.8', 1.8);
  draw.plus = line('M16 6.9v18.2M6.9 16h18.2', 3.1);
  draw.minus = line('M7 16h18', 3);
  draw.water =
    p('M16 3.5s-9.4 10.2-9.4 16a9.4 9.4 0 0 0 18.8 0c0-5.8-9.4-16-9.4-16z', lagoon) +
    line('M11.1 20.1c.2 2.2 1.7 3.8 3.7 4.1', 1.7, paper);
  draw.sun =
    dot(16, 16, 6.4, mango, ink, 1.9) +
    line('M16 2.4v4m0 19.2v4M2.4 16h4m19.2 0h4M6.4 6.4l2.8 2.8m13.6 13.6 2.8 2.8M25.6 6.4l-2.8 2.8M9.2 22.8l-2.8 2.8', 1.9);
  draw.brushmark =
    p('M3 22.8c5.2-6.1 9.6-11.1 14.4-14.5l-.3 2.9 6.4-4.4-.9 4L29 8.4c-5.4 7.4-11.1 12.7-20.4 17.2l2.2-4.4-5.4 3.1 2.9-4.2z', coral, ink, 1.45);

  draw.beach =
    p('M2 25c4-4 8-6 14-6s11 2 14 6l-2 3H6z',mango) +
    line('m14 21 3-14',2.8,wood) + p('M17 8C13 1 8 3 6 6c4-1 6 1 9 3-5-1-8 2-8 6 3-3 6-4 10-4 3 1 5 3 6 6 2-5 0-8-4-9 4-1 6-1 8 1-1-5-6-6-10-1z',grass,ink,1.5) +
    line('M3 28q3 2 6 0t6 0t6 0t7 0',1.7,sea);
  draw.falls =
    p('M2 22 4 8l8-2h12l4 5v15H3z','#a7b4a1')+p('M4 8l4-4h13l5 4-3 3H8z',grass)+
    p('M10 9h12l1 15-4 3H8l2-9z',lagoon)+line('m14 12-1 10m5-11 1 10',1.7,cream)+
    p('M3 25q3-3 7 0 3-4 7-1 4-2 6 1 4-2 6 2-12 4-26 0z',mint,ink,1.3);
  draw.volcano =
    p('m2 26 6-5 6-12h7l4 9 5 8z','#bf8d76')+p('m12 13 2-4h7l2 5-3-1-1 4-3-5-3 2z',coral)+
    line('m4 26 7-4 3 1 4-2 4 3 6 1',1.9,forest)+p('m13 6-2-2 2-2 4 1 1 2 4-1 2 2-1 2-5-1-2 1z',cream,ink,1.2);
  draw.cave =
    p('M2 26 5 15l5-6 3-4h8l6 9 3 12z','#a1ab9f') +
    p('m9 26 2-9 4-5h4l4 6 1 8z','#435f62')+line('m5 18 5-1 2-5m8-5 2 5 3 1',1.4,'#d9ddbc')+
    p('m21 27-1-4 2-4 2 4-1 4z',lilac,ink,1.1);
  draw.race = line('M7 28V5',2.7,ink)+p('M8 5q5-3 10 0t10-1v14q-5 3-10 0t-10 1z',paper)+
    p('M9 6l5-1v4l-5 1zm5 3 5 1v4l-5-1zm5-3 5 1v4l-5-1zm5 5 4-1v4l-4 1zM9 14l5-1v4l-5 1z','#45665e','none');
  draw.arch = p('M4 27V6h24v21h-4V12H8v15z',lagoon)+p('M3 5h26v7H3z',cream)+p('M5 6h4v3H5zm4 3h4v3H9zm4-3h4v3h-4zm4 3h4v3h-4zm4-3h4v3h-4z',ink,'none');
  draw.flag = line('M8 28V5',2.7,wood)+p('M9 5q5-2 10 0l8 2-7 5-11-1z',coral)+p('m6 27 2-3 3 3z',grass);
  draw.islands = p('M2 23q6-4 11-1t17-1l-3 5H5z',lagoon)+p('m4 21 7-4 8 3-2 3H5z',mango)+line('m13 17 2-9',2.2,wood)+p('m15 9-6 3 2-5 4 1 3-4 4 3-6 3 4 3-6-1z',grass)+p('m22 13 4-4 4 4z',lilac);
  draw.camp=draw.house;draw.trackBuild=draw.arch;draw.myTrack=draw.race;
  draw.starter=p('M11 7h10a9 9 0 0 1 0 18H11a9 9 0 0 1 0-18z',mango)+p('M11 12h10a4 4 0 0 1 0 8H11a4 4 0 0 1 0-8z',grass)+line('m16 7 0 5',2.3,paper);
  draw.meadow=p('m2 21 10-7 18 3-10 9z',grass)+p('m2 21 18 5v3L2 24z',forest)+line('M14 19v-7',1.6,forest)+p('m11 12 2-2 1-3 2 3 3 1-2 3h-4z',mango);
  draw.erasePiece=p('M8 10h16l-1 17H9z',coral)+p('M5 7h22v4H5z',cream)+p('M12 4h8v3h-8z',mango)+line('m13 14 .4 9m5-9-.4 9',1.6,paper);
  draw.clearTrack=draw.erasePiece;draw.trackHere=draw.arch;draw.editTrack=draw.arch;draw.newTrack=draw.arch;
  draw.restoreTrack=draw.redo;draw.overview=p('m3 7 8-3 10 3 8-3v21l-8 3-10-3-8 3z',mint)+line('m11 5 0 18m10-15 0 18',1.4,forest)+p('m12 16 7-6-2 8z',coral);
  draw.islandMap=draw.overview;draw.spring=draw.falls;draw.field=draw.race;
  draw.upperLake=p('M2 21 11 7l5 7 5-10 10 17z',forest)+p('m16 14 5-10 4 8-3-1-2 3-2-2z',cream)+p('M2 22q7-4 14-1t14 0l-3 6H6z',lagoon)+line('m9 24 5 1m4-1 5-1',1.4,paper);
  draw.lagoon=p('M2 23q6-3 14-1t14 0l-2 5H5z',lagoon)+p('M5 16q4 4 10 2l2-5q-2-6 3-7 7-2 8 5 0 4-5 5-1 8-10 8-8 0-8-8z',mango)+p('m25 11 5 2-5 2z',coral)+p('m21 9 2 0 0 2h-2z',ink,'none')+line('m10 19 5 1',1.3,wood);
  draw.pinwheels=line('M16 15v14',2.8,wood)+p('m16 15-2-12 6 2 1 5z',coral)+p('m16 15 12-2-2 7-5 1z',mango)+p('m16 15 2 12-7-2-1-5z',mint)+p('m16 15-12 2 2-7 5-1z',lilac)+p('m14 14 4-1 1 4-4 1z',cream);
  const compass=angle=>'<g transform="rotate('+angle+' 16 16)">'+p('M4 12h12V6l12 10-12 10v-6H4z',lagoon)+'</g>';
  draw.islandWest=compass(180);draw.islandNorth=compass(-90);draw.islandSouth=compass(90);draw.homePort=draw.home;
  draw.pause=p('M6 5h7v22H6zm13 0h7v22h-7z',mango);draw.again=draw.redo;
  draw.go=p('m9 5 17 11-17 11z',grass);draw.startLap=draw.go;draw.exitRace=draw.explore;
  function svg(name, size = 24) {
    const edge = Number.isFinite(size) && size > 0 ? size : 24;
    const picture = Object.hasOwn(draw, name) ? draw[name] : draw.footprint;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${edge}" height="${edge}" viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true">${picture}</svg>`;
  }
  globalThis.ToyIcons = Object.freeze({ svg });
})();
