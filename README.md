# Mis Manhwas 🌸

App de celular para calificar, ordenar y dar seguimiento a los manhwas (y también mangas, webtoons y libros) que leemos mi hermana y yo. Estilo tierno y rosado, con tarjetas de vidrio, modo claro y modo oscuro, y Mochi, la mascota de la app.

App publicada: https://dianaolayunca.github.io/manhwa-tracker/

## Qué hace

- **Agregar títulos** con portada elegida de la galería del celular. Tipos: manhwa, manga, manhua, webtoon, libro y novela ligera.
- **Estado**: leyendo, pendiente, terminado, en pausa o abandonado.
- **Me quedé en**: botones + y − para el capítulo (o página, en libros), y un +1 rápido desde la lista.
- **Calificación por capítulo** con corazones (1 a 5), emociones (😍😭🔥…) y una nota para detallar.
- **Marcadores** de dónde te quedaste: capítulo, página o panel, nota y captura opcional.
- **Personajes** con foto de la galería, rol, notas y favoritos.
- **Ordenar y filtrar** por estado, tipo, quién lo lee, calificación, nombre o progreso, y buscar por título, autor o género.
- **Decoración**: Mochi la mascota, o un collage con hasta 6 imágenes de tu protagonista favorito (la primera se usa como fondo difuminado).
- **Tema** claro, oscuro o como el celular, con el botón de la luna en la barra de abajo.
- **Íconos**: sin emojis; se usan íconos de [Lucide](https://lucide.dev) (licencia ISC, copia local en `icons.js`).
- **Géneros** con opciones para tocar (y agregar uno propio), y filtro por género en la lista.
- **Copia de seguridad**: descarga un archivo y cárgalo en otro celular para pasar la lista.

Los datos se guardan solo en el celular (IndexedDB). No necesita internet después de abrirla la primera vez.

## Cómo instalarla en el celular

Es una app web instalable (PWA). Una vez publicada en una dirección web:

- **Android (Chrome)**: abre el link → menú ⋮ → *Agregar a la pantalla principal* / *Instalar app*.
- **iPhone (Safari)**: abre el link → botón Compartir → *Agregar a inicio*.

## Para programar

No hay que compilar nada: son archivos HTML, CSS y JavaScript. Para probarla en la computadora:

```
npx serve .
```

Archivos: `index.html`, `styles.css`, `app.js` (la app), `mascot.js` (dibujo de Mochi), `db.js` (almacenamiento), `sw.js` (funciona sin internet), `manifest.webmanifest` e `icons/`.
