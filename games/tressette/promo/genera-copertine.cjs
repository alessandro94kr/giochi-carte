const { chromium } = require('playwright');
const out = process.argv[2] || __dirname + '/';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('http://localhost:5173/');
  await p.waitForFunction(() => window.gioco?.scene.getScene('Avvio')?.children?.length > 5, null, { timeout: 20000 });
  const svg = await p.evaluate(async () => {
    const m = await import('/@fs/home/user/giochi-carte/packages/carte/src/index.ts');
    const ui = await import('/@fs/home/user/giochi-carte/packages/carte/src/interfaccia.ts');
    const carta = (seme, valore) => m.svgCarta({ seme, valore });
    const nonno = m.PERSONAGGI[0].ritratto();
    return { nonno, tre: carta('denari', 3), due: carta('coppe', 2), asso: carta('spade', 1), re: carta('bastoni', 10),
      dorso: m.svgDorso(), tazzina: ui.svgTazzina(), bicchiere: ui.svgBicchiere() };
  });
  const url = (s) => 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64');
  // Busto senza medaglione: si toglie il tondo di sfondo e il ritaglio.
  const peppino = require('./peppino.cjs');
  const bustoVecchio = svg.nonno.replace(/<circle cx="100" cy="100" r="96"[^>]*\/>/, '').replace(/ clip-path="url\(#tondo-nonno\)"/, '').replace('viewBox="0 0 200 200"', 'viewBox="20 30 160 170"');
  const U = { busto: url(peppino(url(svg.dorso))), tre: url(svg.tre), due: url(svg.due), asso: url(svg.asso), re: url(svg.re), dorso: url(svg.dorso), tazzina: url(svg.tazzina), bicchiere: url(svg.bicchiere) };
  const font = "font-family:Gelasio,Georgia,serif";
  const carta = (src, w, x, y, r, z = 5) => `<img src="${src}" style="position:absolute;width:${w}px;height:${w * 1.6}px;left:${x}px;top:${y}px;transform:rotate(${r}deg);z-index:${z};filter:drop-shadow(${w*0.04}px ${w*0.07}px ${w*0.06}px rgba(0,0,0,.55))">`;
  const pagina = (w, h, corpo) => `<!doctype html><html><head><style>
    html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;position:relative}
    .muro{position:absolute;inset:0;background:
      radial-gradient(ellipse 55% 60% at 30% 30%, rgba(255,196,110,.55), transparent 70%),
      repeating-linear-gradient(90deg, #5a1f17 0 46px, #4d1a13 46px 92px);}
    .boiserie{position:absolute;left:0;right:0;background:linear-gradient(#5b3a1e,#3b2210);border-top:10px solid #7a5230}
    .tovaglia{position:absolute;left:-30%;right:-30%;transform-origin:50% 0;transform:perspective(900px) rotateX(58deg);
      background:repeating-linear-gradient(0deg, rgba(190,30,30,.75) 0 70px, transparent 70px 140px), repeating-linear-gradient(90deg, rgba(190,30,30,.75) 0 70px, #f7efdf 70px 140px);
      box-shadow:0 -12px 30px rgba(0,0,0,.5)}
    .vignetta{position:absolute;inset:0;background:radial-gradient(ellipse at 40% 45%, transparent 50%, rgba(20,6,2,.6));z-index:20;pointer-events:none}
    .titolo{${font};font-weight:700;font-style:italic;color:#fff4d6;line-height:.95;
      -webkit-text-stroke:0.035em #6e1410;paint-order:stroke fill;text-shadow:0 .05em 0 #c99a2e, 0 .09em 0 #6e1410, 0 .16em .14em rgba(0,0,0,.55)}
    .sotto{${font};font-weight:700;letter-spacing:.22em;color:#f2d16b;text-shadow:0 3px 6px rgba(0,0,0,.7)}
    .fumetto{position:absolute;${font};font-weight:700;font-style:italic;color:#2b1d12;background:#fff6d8;border:5px solid #e5b53a;border-radius:28px;box-shadow:0 10px 24px rgba(0,0,0,.45);z-index:15}
  </style></head><body>${corpo}<div class="vignetta"></div></body></html>`;

  const orizzontale = (w, h) => pagina(w, h, `
    <div class="muro"></div>
    <div class="boiserie" style="top:${h*0.56}px;height:${h*0.2}px"></div>
    <img src="${U.busto}" style="position:absolute;left:${w*0.03}px;top:${h*0.0}px;width:${h*0.86}px;height:${h*0.86*1.2}px;z-index:5;filter:drop-shadow(0 20px 30px rgba(0,0,0,.5))">
    <div class="tovaglia" style="top:${h*0.74}px;height:${h*0.9}px;z-index:4"></div>
    <div class="fumetto" style="left:${w*0.42}px;top:${h*0.44}px;font-size:${h*0.05}px;padding:${h*0.02}px ${h*0.035}px">Your turn, kid!</div>
    
    ${carta(U.re, h*0.24, w*0.46, h*0.58, -14, 8)}${carta(U.asso, h*0.24, w*0.55, h*0.55, 3, 9)}${carta(U.tre, h*0.25, w*0.64, h*0.56, 17, 10)}
    <img src="${U.bicchiere}" style="position:absolute;width:${h*0.2}px;left:${w*0.87}px;top:${h*0.66}px;z-index:7">
    <img src="${U.tazzina}" style="position:absolute;width:${h*0.17}px;left:${w*0.76}px;top:${h*0.8}px;z-index:7">
    <div style="position:absolute;right:${w*0.04}px;top:${h*0.12}px;text-align:center;z-index:12">
      <div class="titolo" style="font-size:${h*0.2}px">Tressette</div>
      <div class="sotto" style="font-size:${h*0.042}px;margin-top:${h*0.035}px">ITALIAN CARD GAME</div>
    </div>`);

  const verticale = (w, h) => pagina(w, h, `
    <div class="muro"></div>
    <div class="boiserie" style="top:${h*0.6}px;height:${h*0.14}px"></div>
    <div style="position:absolute;left:0;right:0;top:${h*0.115}px;text-align:center;z-index:12">
      <div class="titolo" style="font-size:${w*0.2}px">Tressette</div>
      <div class="sotto" style="font-size:${w*0.042}px;margin-top:${w*0.03}px">ITALIAN CARD GAME</div>
    </div>
    <img src="${U.busto}" style="position:absolute;left:${w*0.1}px;top:${h*0.31}px;width:${w*0.8}px;height:${w*0.96}px;z-index:5;filter:drop-shadow(0 20px 30px rgba(0,0,0,.5))">
    <div class="tovaglia" style="top:${h*0.72}px;height:${h*0.9}px;z-index:4"></div>
    ${carta(U.re, w*0.24, w*0.12, h*0.7, -16, 8)}${carta(U.asso, w*0.24, w*0.38, h*0.68, 2, 9)}${carta(U.tre, w*0.26, w*0.63, h*0.69, 16, 10)}
  `);

  const quadrata = (w, h) => pagina(w, h, `
    <div class="muro"></div>
    <div class="boiserie" style="top:${h*0.58}px;height:${h*0.16}px"></div>
    <img src="${U.busto}" style="position:absolute;left:${w*0.02}px;top:${h*0.3}px;width:${w*0.6}px;height:${w*0.72}px;z-index:5;filter:drop-shadow(0 20px 30px rgba(0,0,0,.5))">
    <div class="tovaglia" style="top:${h*0.76}px;height:${h*0.9}px;z-index:4"></div>
    ${carta(U.asso, w*0.2, w*0.56, h*0.56, -8, 9)}${carta(U.tre, w*0.22, w*0.74, h*0.55, 14, 10)}
    <div style="position:absolute;right:${w*0.04}px;top:${h*0.07}px;text-align:center;z-index:12">
      <div class="titolo" style="font-size:${w*0.14}px">Tressette</div>
      <div class="sotto" style="font-size:${w*0.03}px;margin-top:${w*0.02}px">ITALIAN CARD GAME</div>
    </div>`);

  for (const [w, h, nome, f] of [[1920, 1080, 'copertina-1920x1080', orizzontale], [800, 1200, 'copertina-800x1200', verticale], [800, 800, 'copertina-800x800', quadrata]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.evaluate((html) => { document.open(); document.write(html); document.close(); }, f(w, h));
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(500);
    await p.screenshot({ path: out + nome + '.png' });
  }
  await b.close();
})();
