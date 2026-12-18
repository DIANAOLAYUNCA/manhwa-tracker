// La mascota: la foto de los dos perritos (la bulldog francesa crema con suéter de rayas
// y el pug negro con suéter de corazón), tal cual, sin animación.
// "mood" se mantiene por compatibilidad, pero siempre es la misma foto.
function mascot(mood = 'feliz', size = 120) {
  const w = Math.round(size * 1.45);
  return `<img class="mascot mascot-photo" src="mascot.png" width="${w}" height="${Math.round(w * 375 / 457)}" alt="Los perritos" draggable="false">`;
}
