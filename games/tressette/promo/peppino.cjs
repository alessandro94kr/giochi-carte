// Peppino da copertina: più dettagliato del ritratto del gioco. viewBox 400x440.
module.exports = (dorso) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 400 480" width="400" height="480">
<defs>
  <radialGradient id="pelle" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#f8d6b0"/><stop offset=".7" stop-color="#eebb8f"/><stop offset="1" stop-color="#d99a6c"/></radialGradient>
  <linearGradient id="coppola" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d6a55"/><stop offset="1" stop-color="#4f4032"/></linearGradient>
  <linearGradient id="gilet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3424"/><stop offset="1" stop-color="#2e1f15"/></linearGradient>
  <radialGradient id="naso" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f2b493"/><stop offset="1" stop-color="#d98468"/></radialGradient>
  <pattern id="tweed" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0,8 L8,0 M-2,2 L2,-2 M6,10 L10,6" stroke="#3b2f24" stroke-width="1" opacity=".35"/></pattern>
</defs>
<g stroke="#2b1d12" stroke-linejoin="round" stroke-linecap="round">
  <!-- spalle: camicia e gilet -->
  <path d="M40,480 Q48,330 140,306 L260,306 Q352,330 360,480 Z" fill="#f7f4ec" stroke-width="5"/>
  <path d="M40,480 Q48,330 140,306 L170,306 L190,480 Z" fill="url(#gilet)" stroke-width="5"/>
  <path d="M360,480 Q352,330 260,306 L230,306 L210,480 Z" fill="url(#gilet)" stroke-width="5"/>
  <circle cx="186" cy="372" r="5" fill="#c99a2e" stroke-width="2"/><circle cx="188" cy="410" r="5" fill="#c99a2e" stroke-width="2"/>
  <path d="M168,300 L200,340 L232,300" fill="#f7f4ec" stroke-width="5"/>
  <!-- collo -->
  <path d="M168,262 L168,306 Q200,322 232,306 L232,262 Z" fill="#e2a77c" stroke-width="5"/>
  <!-- orecchie -->
  <path d="M104,168 Q80,160 82,190 Q86,222 112,222" fill="url(#pelle)" stroke-width="5"/>
  <path d="M296,168 Q320,160 318,190 Q314,222 288,222" fill="url(#pelle)" stroke-width="5"/>
  <path d="M96,182 Q92,196 102,206 M304,182 Q308,196 298,206" fill="none" stroke-width="3"/>
  <!-- testa -->
  <path d="M104,140 Q102,84 200,80 Q298,84 296,140 L298,200 Q296,268 200,284 Q104,268 102,200 Z" fill="url(#pelle)" stroke-width="5"/>
  <!-- rughe -->
  <path d="M150,122 Q200,112 250,122 M160,136 Q200,128 240,136" fill="none" stroke="#b9805a" stroke-width="3"/>
  <path d="M118,176 L106,170 M120,186 L106,186 M282,176 L294,170 M280,186 L294,186" fill="none" stroke="#b9805a" stroke-width="3"/>
  <!-- sopracciglia: una alzata -->
  <path d="M126,150 Q150,128 178,144" fill="none" stroke="#bdbdbd" stroke-width="13"/>
  <path d="M126,150 Q150,128 178,144" fill="none" stroke="#2b1d12" stroke-width="2" opacity=".0"/>
  <path d="M222,158 Q248,150 276,160" fill="none" stroke="#bdbdbd" stroke-width="13"/>
  <!-- occhio aperto (sinistro) -->
  <ellipse cx="152" cy="172" rx="17" ry="15" fill="#ffffff" stroke-width="4"/>
  <circle cx="156" cy="174" r="9" fill="#5a3a22" stroke="none"/>
  <circle cx="157" cy="175" r="4.5" fill="#1a110b" stroke="none"/>
  <circle cx="160" cy="170" r="3" fill="#ffffff" stroke="none"/>
  <path d="M134,166 Q152,152 170,164" fill="none" stroke-width="4"/>
  <!-- occhiolino (destro) -->
  <path d="M228,176 Q248,166 270,176" fill="none" stroke-width="6"/>
  <path d="M232,184 Q250,190 266,184" fill="none" stroke="#b9805a" stroke-width="3"/>
  <!-- guance -->
  <ellipse cx="136" cy="214" rx="20" ry="13" fill="#e8846e" opacity=".45" stroke="none"/>
  <ellipse cx="264" cy="214" rx="20" ry="13" fill="#e8846e" opacity=".45" stroke="none"/>
  <!-- naso -->
  <path d="M196,184 Q188,208 178,218 Q178,236 200,236 Q224,238 224,216 Q212,206 206,184" fill="url(#naso)" stroke-width="4.5"/>
  <ellipse cx="190" cy="212" rx="6" ry="4" fill="#fff" opacity=".45" stroke="none"/>
  <!-- bocca furba -->
  <path d="M168,262 Q200,276 236,252" fill="none" stroke-width="5"/>
  <path d="M232,250 Q240,250 240,258" fill="none" stroke-width="4"/>
  <!-- baffoni -->
  <path d="M200,236 Q172,232 150,244 Q128,256 112,244 Q116,264 140,264 Q168,262 200,250 Q232,262 260,264 Q284,264 288,244 Q272,256 250,244 Q228,232 200,236 Z" fill="#e1e1e1" stroke-width="4.5"/>
  <path d="M150,250 Q170,246 186,248 M214,248 Q230,246 250,250" fill="none" stroke="#a9a9a9" stroke-width="3"/>
  <g transform="translate(0 -26)">
  <!-- coppola -->
  <path d="M96,138 Q92,66 196,54 Q300,52 306,126 Q300,140 286,136 Q200,112 112,140 Q100,146 96,138 Z" fill="url(#coppola)" stroke-width="5"/>
  <path d="M96,138 Q92,66 196,54 Q300,52 306,126 Q300,140 286,136 Q200,112 112,140 Q100,146 96,138 Z" fill="url(#tweed)" stroke="none"/>
  <path d="M90,140 Q150,112 232,116 Q262,118 270,132 Q200,124 120,152 Q92,160 90,140 Z" fill="#3e3226" stroke-width="5"/>
  <path d="M150,70 Q190,90 196,114" fill="none" stroke="#3b2f24" stroke-width="3"/>
  <circle cx="196" cy="58" r="6" fill="#4f4032" stroke-width="3"/>
  </g>
  <!-- carte a ventaglio tenute in mano -->
  <g transform="translate(200 545)">
    ${[-30, -15, 0, 15, 30].map((a) => `<g transform="rotate(${a}) translate(-45 -205)"><image href="${dorso}" width="90" height="144"/><rect width="90" height="144" rx="7" fill="none" stroke-width="2.5"/></g>`).join('')}
  </g>
  <g transform="translate(0 52)">
  <!-- mani -->
  <path d="M120,392 Q112,362 136,352 Q160,346 176,356 Q190,366 184,382 Q196,392 186,408 Q180,424 160,428 L124,430 Z" fill="url(#pelle)" stroke-width="5"/>
  <path d="M150,360 Q168,358 176,372 M154,384 Q170,382 184,384 M156,404 Q170,404 182,404" fill="none" stroke="#b9805a" stroke-width="3"/>
  <path d="M280,392 Q288,362 264,352 Q240,346 224,356 Q210,366 216,382 Q204,392 214,408 Q220,424 240,428 L276,430 Z" fill="url(#pelle)" stroke-width="5"/>
  <path d="M250,360 Q232,358 224,372 M246,384 Q230,382 216,384 M244,404 Q230,404 218,404" fill="none" stroke="#b9805a" stroke-width="3"/>
  </g>
</g>
</svg>`;
