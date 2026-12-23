# PTE Lab

App de práctica para PTE Academic, con las explicaciones en español y la práctica en inglés. Es un sitio estático para GitHub Pages que funciona en celular y computador.

Dirección: `https://jordan9117pmi-prog.github.io/pte-lab/`

## Qué trae esta versión

Curso completo de 12 semanas, una hora de lunes a viernes y hora y media sábado y domingo. Trae las 22 tareas del examen (14 a fondo y 8 cortas), lecciones, expresiones con repaso espaciado, sonidos, trucos por tarea, modo examen y simulacros. Avance muestra el porcentaje del curso y un estimado por componente, que es un cálculo de la app y no un puntaje PTE.

Todas las preguntas y los datos de las gráficas son originales. Los aciertos de la app y la guía de Azure **no son puntajes PTE**. Este proyecto no está afiliado a Pearson.

## Publicar (una sola vez)

1. **Settings > Secrets and variables > Actions > New repository secret**: nombre `AZURE_SPEECH_KEY`, valor la clave de un recurso de Azure Speech. Si la región no es `australiaeast`, crea también `AZURE_SPEECH_REGION`.
2. **Settings > Pages > Source: GitHub Actions**.
3. **Actions > Build audio and deploy > Run workflow**. Crea los audios que falten y publica.

## En cada dispositivo

En **Ajustes** se escriben la clave de voz, los datos del coach (Azure OpenAI) y un token de GitHub con permiso solo de `gist` para sincronizar. Cada persona debe usar un token de su propia cuenta.

## Privacidad

Las claves se guardan solo en el navegador. El progreso se guarda en el navegador y, si se activa la sincronización, en un Gist secreto. Un Gist secreto no aparece en búsquedas, pero quien tenga su enlace puede verlo. **Nunca subas a este repositorio nombres, resultados ni claves.**

## Desarrollo

- `node tools/test.mjs` revisa las reglas de calificación y el contenido.
- `node tools/gen-audio.mjs --dry` cuenta los audios pendientes.
- El contenido está en `content/*.json`. Cada publicación recibe su propia versión, así que no hay que cambiar números a mano.
- `vendor/speech-sdk.js` es el Speech SDK de Microsoft, con su licencia al lado.
