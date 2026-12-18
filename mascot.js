// Mochi: la mascota de la app (dibujo SVG original).
// Estados: 'feliz', 'saluda', 'lee', 'duerme', 'wow'
function mascot(mood = 'feliz', size = 120) {
  const ink = '#3a2433';
  const eyes = mood === 'duerme'
    ? `<path d="M43 64 q5 4 10 0 M67 64 q5 4 10 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : mood === 'wow'
      ? `<circle cx="48" cy="63" r="5" fill="${ink}"/><circle cx="72" cy="63" r="5" fill="${ink}"/><circle cx="49.5" cy="61" r="1.6" fill="#fff"/><circle cx="73.5" cy="61" r="1.6" fill="#fff"/>`
      : `<ellipse cx="48" cy="63" rx="3.6" ry="5.2" fill="${ink}"/><ellipse cx="72" cy="63" rx="3.6" ry="5.2" fill="${ink}"/><circle cx="49.2" cy="61" r="1.3" fill="#fff"/><circle cx="73.2" cy="61" r="1.3" fill="#fff"/>`;
  const mouth = mood === 'wow'
    ? `<ellipse cx="60" cy="76" rx="4" ry="5" fill="${ink}"/>`
    : mood === 'duerme'
      ? `<path d="M56 75 q4 3 8 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`
      : `<path d="M53 72 q7 8 14 0" stroke="${ink}" stroke-width="3" fill="#ff7fb0" stroke-linecap="round" stroke-linejoin="round"/>`;
  const leftArm = `<path d="M24 74 q-8 4 -6 12" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const rightArm = mood === 'saluda'
    ? `<g class="m-wave"><path d="M96 66 q10 -8 8 -20" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="104" cy="44" r="5" fill="#fff5f8" stroke="${ink}" stroke-width="3"/></g>`
    : `<path d="M96 74 q8 4 6 12" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const book = mood === 'lee'
    ? `<g transform="translate(0 2)"><path d="M38 84 q11 -6 22 0 q11 -6 22 0 v16 q-11 -6 -22 0 q-11 -6 -22 0z" fill="#ffd1e6" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M60 84 v16" stroke="${ink}" stroke-width="2.5"/></g>`
    : '';
  const zz = mood === 'duerme' ? `<text x="88" y="34" font-size="14" font-weight="800" fill="#c9a7ff" font-family="sans-serif">z</text><text x="98" y="22" font-size="10" font-weight="800" fill="#c9a7ff" font-family="sans-serif">z</text>` : '';
  return `<svg class="mascot m-${mood}" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
    <ellipse cx="60" cy="110" rx="30" ry="5" fill="rgba(58,36,51,.18)"/>
    <g class="m-body">
      <g transform="rotate(14 76 30)"><path d="M69 10 h15 v30 l-7.5 -6 l-7.5 6z" fill="#ff8fc7" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M73 18 l3 -3 l3 3 l-3 3z" fill="#fff"/></g>
      <ellipse cx="52" cy="104" rx="8" ry="5" fill="#fff5f8" stroke="${ink}" stroke-width="3"/>
      <ellipse cx="68" cy="104" rx="8" ry="5" fill="#fff5f8" stroke="${ink}" stroke-width="3"/>
      <path d="M60 30 C88 30 100 50 100 70 C100 92 82 102 60 102 C38 102 20 92 20 70 C20 50 32 30 60 30Z" fill="#fff5f8" stroke="${ink}" stroke-width="3"/>
      <path d="M30 56 C34 42 46 36 58 36" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".9"/>
      ${leftArm}${rightArm}
      <ellipse cx="38" cy="73" rx="6.5" ry="4" fill="#ff9fc8" opacity=".75"/>
      <ellipse cx="82" cy="73" rx="6.5" ry="4" fill="#ff9fc8" opacity=".75"/>
      ${eyes}${mouth}${book}${zz}
    </g></svg>`;
}
