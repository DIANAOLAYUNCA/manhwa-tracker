# Mis Historias

App de celular para calificar, ordenar y dar seguimiento a lo que leemos y vemos mi hermana y yo: manhwas (y mangas, webtoons), libros, series y películas, cada uno en su sección. Usa la letra del iPhone (la del sistema), tarjetas de vidrio, modo claro y oscuro, y dos perritos como mascotas.

App publicada: https://dianaolayunca.github.io/manhwa-tracker/

## Qué hace

- **Agregar títulos** con portada elegida de la galería del celular. Tipos: manhwa, manga, manhua, webtoon, libro y novela ligera.
- **Estado**: leyendo, pendiente, terminado, en pausa o abandonado.
- **Me quedé en**: botones + y − para el capítulo (o página, en libros), y un +1 rápido desde la lista.
- **Barra inferior**: Inicio, Seguir (lo que está en curso, con aviso de lo que lleva una semana o más esperando), + (historia o escena nueva), Escenas (todas las capturas, por título) y Ajustes. Las estadísticas se abren desde el inicio.
- **Calificación por capítulo** con corazones (1 a 5), emociones (😍😭🔥…) y una nota para detallar.
- **Marcadores** de dónde te quedaste: capítulo, página o panel, nota y captura opcional.
- **Personajes** con foto de la galería, rol, notas y favoritos.
- **Ordenar y filtrar** por estado, tipo, quién lo lee, calificación, nombre o progreso, y buscar por título, autor o género.
- **Decoración**: los perritos, o un collage con hasta 6 imágenes de tu protagonista favorito (la primera se usa como fondo difuminado).
- **Tema** claro, oscuro o como el celular, con el botón de la luna arriba en el inicio.
- **Íconos**: sin emojis; se usan íconos de [Lucide](https://lucide.dev) (licencia ISC, copia local en `icons.js`).
- **Géneros** con opciones para tocar (y agregar uno propio), y filtro por género en la lista.
- **Copia de seguridad**: descarga un archivo y cárgalo en otro celular para pasar la lista.

Los datos se guardan en el aparato (IndexedDB) y funcionan sin internet. Con cuenta, se sincronizan con Supabase para que las dos vean la misma lista en el celular y en la PC.

## Lista compartida (Supabase)

1. Crear un proyecto gratis en supabase.com.
2. En SQL Editor, correr `supabase/configurar-base-de-datos.sql`.
3. En Authentication › Sign In / Providers › Email, apagar *Confirm email*.
4. Poner la Project URL y la publishable (anon) key en `config.js`. Nunca la secret ni la service_role.
5. Cuando las dos hayan creado su cuenta, apagar *Allow new users to sign up* para que nadie más pueda entrar.

## Notificaciones (capítulos nuevos)

1. En Supabase › SQL Editor, correr `supabase/notificaciones.sql`.
2. En Supabase › Edge Functions › *Deploy a new function* › *Via Editor*, llamarla `recordatorios`, pegar `supabase/functions/recordatorios/index.ts`, desactivar *Verify JWT* y desplegar.
3. En la app: Ajustes › Notificaciones › Activar. En iPhone primero hay que instalar la app en la pantalla de inicio.

Cada hora la base de datos llama a la función, que avisa a cada una, a la hora que eligió, de los títulos que se actualizan ese día (según los días puestos en cada título).

## Cómo instalarla en el celular

Es una app web instalable (PWA). Una vez publicada en una dirección web:

- **Android (Chrome)**: abre el link → menú ⋮ → *Agregar a la pantalla principal* / *Instalar app*.
- **iPhone (Safari)**: abre el link → botón Compartir → *Agregar a inicio*.

## Para programar

No hay que compilar nada: son archivos HTML, CSS y JavaScript. Para probarla en la computadora:

```
npx serve .
```

Archivos: `index.html`, `styles.css`, `app.js` (la app), `mascot.js` (dibujo de los perritos), `db.js` (almacenamiento), `sync.js` (cuentas y sincronización), `config.js` (datos de Supabase), `vendor/supabase.js` (supabase-js), `sw.js` (funciona sin internet), `manifest.webmanifest` e `icons/`.
