// Las mascotas: dos perritos (una bulldog francesa crema con suéter de rayas
// y un pug negro con suéter de corazón). Dibujo SVG original.
// Estados: 'feliz', 'saluda', 'lee', 'duerme', 'wow'
function mascot(mood = 'feliz', size = 120) {
  const ink = '#2a2022', red = '#c8323c', cream = '#f8efe2', cream2 = '#efe1cc', grey = '#8f8a90', blk = '#231d1f', blk2 = '#3b3336';
  const sleep = mood === 'duerme', wow = mood === 'wow', wave = mood === 'saluda', read = mood === 'lee';

  // ---- Frenchie (izquierda) ----
  const fEyes = sleep
    ? `<path d="M44 57 q5 4 10 0 M70 57 q5 4 10 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : `<circle cx="49" cy="56" r="${wow ? 6 : 5.2}" fill="${ink}"/><circle cx="75" cy="56" r="${wow ? 6 : 5.2}" fill="${ink}"/>
       <circle cx="50.8" cy="54" r="1.8" fill="#fff"/><circle cx="76.8" cy="54" r="1.8" fill="#fff"/>`;
  const fMouth = wow ? `<ellipse cx="62" cy="76" rx="3.5" ry="4" fill="${ink}"/>`
    : `<path d="M56 74 q6 5 12 0" stroke="${ink}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  const fArmR = wave
    ? `<g class="m-wave" style="transform-origin:32px 90px"><ellipse cx="24" cy="78" rx="7" ry="13" fill="#fff" stroke="${ink}" stroke-width="3" transform="rotate(35 24 78)"/><path d="M14 68 h12" stroke="${red}" stroke-width="4" transform="rotate(35 20 68)"/><circle cx="16" cy="66" r="6.5" fill="${cream}" stroke="${ink}" stroke-width="3"/></g>`
    : `<ellipse cx="27" cy="98" rx="7" ry="10" fill="#fff" stroke="${ink}" stroke-width="3" transform="rotate(20 27 98)"/>`;
  const frenchie = `
    <g class="m-a">
      <ellipse cx="50" cy="128" rx="8" ry="5" fill="${cream}" stroke="${ink}" stroke-width="3"/>
      <ellipse cx="74" cy="128" rx="8" ry="5" fill="${cream}" stroke="${ink}" stroke-width="3"/>
      <path d="M32 92 C32 80 44 76 62 76 C80 76 92 80 92 92 L92 116 C92 124 84 127 62 127 C40 127 32 124 32 116Z" fill="#fff" stroke="${ink}" stroke-width="3"/>
      <path d="M33 98 H91 M33 109 H91 M34 120 H90" stroke="${red}" stroke-width="5"/>
      <path d="M32 92 C32 80 44 76 62 76 C80 76 92 80 92 92 L92 116 C92 124 84 127 62 127 C40 127 32 124 32 116Z" fill="none" stroke="${ink}" stroke-width="3"/>
      ${fArmR}
      <ellipse cx="97" cy="98" rx="7" ry="10" fill="#fff" stroke="${ink}" stroke-width="3" transform="rotate(-20 97 98)"/>
      <path d="M36 48 C28 38 26 26 30 22 C35 19 48 26 56 36Z" fill="${cream}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M38 42 C33 35 32 28 34 27 C38 26 45 31 49 36Z" fill="#f2c4c4"/>
      <path d="M88 48 C96 38 98 26 94 22 C89 19 76 26 68 36Z" fill="${cream}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M86 42 C91 35 92 28 90 27 C86 26 79 31 75 36Z" fill="#f2c4c4"/>
      <ellipse cx="62" cy="58" rx="31" ry="25" fill="${cream}" stroke="${ink}" stroke-width="3"/>
      <ellipse cx="62" cy="70" rx="14" ry="10" fill="${grey}" opacity=".55"/>
      <path d="M57 64 q5 -4 10 0 q-5 5 -10 0Z" fill="${ink}"/>
      ${fEyes}${fMouth}
      <ellipse cx="41" cy="68" rx="5" ry="3" fill="#f3a5a5" opacity=".7"/><ellipse cx="83" cy="68" rx="5" ry="3" fill="#f3a5a5" opacity=".7"/>
      <path d="M40 80 Q62 88 84 80" stroke="${red}" stroke-width="5" fill="none" stroke-linecap="round"/>
    </g>`;

  // ---- Pug (derecha) ----
  const pEyes = (sleep)
    ? `<path d="M124 58 q5 4 10 0 M144 58 q5 4 10 0" stroke="#e9dfe2" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : wow
      ? `<circle cx="129" cy="57" r="5.5" fill="#120e0f" stroke="#e9dfe2" stroke-width="2"/><circle cx="149" cy="57" r="5.5" fill="#120e0f" stroke="#e9dfe2" stroke-width="2"/>`
      : `<path d="M124 58 q5 -5 10 0" stroke="#e9dfe2" stroke-width="3" fill="none" stroke-linecap="round"/>
         <circle cx="149" cy="57" r="4.6" fill="#120e0f" stroke="#e9dfe2" stroke-width="2"/><circle cx="150.3" cy="55.6" r="1.4" fill="#fff"/>`;
  const pMouth = wow ? `<ellipse cx="139" cy="78" rx="3.5" ry="4.5" fill="#e15b6c"/>`
    : `<path d="M133 73 q6 4 12 0" stroke="#e9dfe2" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M137 75 h5 v4 a2.5 2.5 0 0 1 -5 0z" fill="#f07c8c"/>`;
  const pug = `
    <g class="m-b">
      <ellipse cx="127" cy="128" rx="8" ry="5" fill="${blk}" stroke="${ink}" stroke-width="3"/>
      <ellipse cx="151" cy="128" rx="8" ry="5" fill="${blk}" stroke="${ink}" stroke-width="3"/>
      <path d="M109 94 C109 82 121 78 139 78 C157 78 169 82 169 94 L169 116 C169 124 161 127 139 127 C117 127 109 124 109 116Z" fill="${cream}" stroke="${ink}" stroke-width="3"/>
      <path d="M110 119 H168" stroke="${red}" stroke-width="6"/>
      <path d="M139 113 C126 104 126 94 132 92 C136 90 139 94 139 96 C139 94 142 90 146 92 C152 94 152 104 139 113Z" fill="${red}"/>
      <path d="M109 94 C109 82 121 78 139 78 C157 78 169 82 169 94 L169 116 C169 124 161 127 139 127 C117 127 109 124 109 116Z" fill="none" stroke="${ink}" stroke-width="3"/>
      <ellipse cx="104" cy="99" rx="7" ry="10" fill="${blk}" stroke="${ink}" stroke-width="3" transform="rotate(20 104 99)"/>
      <ellipse cx="174" cy="99" rx="7" ry="10" fill="${blk}" stroke="${ink}" stroke-width="3" transform="rotate(-20 174 99)"/>
      <ellipse cx="139" cy="60" rx="29" ry="25" fill="${blk}" stroke="${ink}" stroke-width="3"/>
      <path d="M113 48 Q106 40 112 34 Q120 32 124 40Z" fill="${blk2}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M165 48 Q172 40 166 34 Q158 32 154 40Z" fill="${blk2}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M130 45 q9 -4 18 0" stroke="${blk2}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <path d="M134 66 q5 -3 10 0 q-5 5 -10 0Z" fill="#0d0a0b"/>
      ${pEyes}${pMouth}
      <ellipse cx="119" cy="70" rx="5" ry="3" fill="#e15b6c" opacity=".55"/><ellipse cx="159" cy="70" rx="5" ry="3" fill="#e15b6c" opacity=".55"/>
    </g>`;

  const book = read
    ? `<g><path d="M78 100 q22 -9 44 0 q22 -9 44 0 v22 q-22 -9 -44 0 q-22 -9 -44 0z" transform="translate(-22 4) scale(1)" fill="#fff" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M100 100 v26" stroke="${ink}" stroke-width="2.5"/><path d="M100 104 c-6 -5 -12 -2 -10 3 c2 4 10 7 10 7 c0 0 8 -3 10 -7 c2 -5 -4 -8 -10 -3z" fill="${red}"/></g>`
    : '';
  const zz = sleep ? `<text x="168" y="26" font-size="15" font-weight="800" fill="#c8323c" font-family="sans-serif" opacity=".7">z</text><text x="180" y="14" font-size="11" font-weight="800" fill="#c8323c" font-family="sans-serif" opacity=".5">z</text>` : '';
  const w = Math.round(size * 1.45);
  return `<svg class="mascot m-${mood}" width="${w}" height="${size}" viewBox="0 0 200 140" aria-hidden="true">
    <ellipse cx="100" cy="134" rx="78" ry="5" fill="rgba(42,32,34,.16)"/>
    <g class="m-body">${frenchie}${pug}${book}${zz}</g></svg>`;
}
