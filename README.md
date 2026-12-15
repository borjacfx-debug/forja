# Forja — dieta, gimnasio y Garmin en una app

Web app instalable (PWA) que junta:

- **Entreno estilo Hevy**: rutinas, plan semanal, registro de series (kg × reps) con lo que hiciste la última vez, temporizador de descanso, historial y récords (1RM estimado).
- **Dieta estilo FatSecret**: buscador de alimentos de Open Food Facts (por nombre o código de barras), alimentos propios, macros, y **planes de dieta** asignados a días de la semana que se marcan como comidos con un toque.
- **Tus alimentos y recetas**: crea alimentos con los datos por 100 g o por ración (los convierte solo), con código de barras opcional; edítalos o bórralos. Las recetas juntan varios ingredientes y calculan las calorías por ración y por 100 g.
- **Importar de Hevy**: sube el CSV que exporta Hevy y tendrás tu historial, tus pesos anteriores y tus récords. Cualquier entreno se puede guardar como rutina.
- **Aprende de ti**: recuerda cada alimento que usas, cuántos gramos sueles tomar y en qué comida. Al abrir el buscador te sugiere tus habituales de esa comida, los resultados tuyos salen primero mientras escribes, y lo que ya viste en Open Food Facts se puede buscar también sin conexión. Si una comida está vacía, un botón la copia igual que ayer.
- **Garmin Forerunner**: apuntas a mano las calorías activas, las de reposo, los pasos y las actividades. Las calorías activas se suman a tu objetivo del día, y puedes configurar qué porcentaje se suma.
- **Progreso**: comido vs. objetivo, balance real con Garmin, peso y récords.

Los datos se guardan en el propio móvil (localStorage). Haz copias desde Ajustes → Descargar copia.

## Dónde está publicada

https://borjacfx-debug.github.io/forja/ (GitHub Pages, rama `gh-pages`).
Para publicar cambios: `git push origin main main:gh-pages`.

Instalar en el móvil:
- **iPhone (Safari)**: Compartir → *Añadir a pantalla de inicio*.
- **Android (Chrome)**: menú ⋮ → *Instalar app*.

## Probar en el ordenador

```bash
python3 -m http.server 8000
```
y abre http://localhost:8000

## Avisos de fin de descanso (carpeta `push/`)

Servidor pequeño en Cloudflare Workers (plan gratuito) que manda la notificación cuando acaba el descanso,
aunque la app esté cerrada. Solo guarda la suscripción push y la hora del aviso.

- Dirección: https://forja-push.forja-avisos.workers.dev
- Publicar cambios: `cd push && npx wrangler deploy` (con un token de Cloudflare con permiso de Workers).
- La clave privada VAPID está guardada como secreto `VAPID_PRIVATE_JWK` en Cloudflare (no está en el repositorio).
  La pública está en `push/wrangler.toml` y en `app.js` (`PUSH_KEY`): si se cambia, hay que cambiarla en los dos.

## Figuras 3D (`fig3d.js`)

Cuerpo anatómico 3D propio, modelado por código en `src/fig3d.js` (three.js). `fig3d.js` es el archivo ya empaquetado:

```
npm i three esbuild
npx esbuild src/fig3d.js --bundle --minify --format=iife --outfile=fig3d.js
```

La versión de prueba se publica en `/beta/` y guarda sus datos aparte (`forja.beta.v1`, copia de los de la app normal la primera vez).
