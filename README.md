# PTE Lab

App de práctica para PTE Academic, con las explicaciones en español y la práctica en inglés. Es un sitio estático para GitHub Pages que funciona en celular y computador.

Dirección: `https://jordan9117pmi-prog.github.io/pte-lab/`

## Qué trae esta versión

Semanas 1 a 4 de un plan de 12: Summarize Written Text, Describe Image, Fill in the Blanks (los dos tipos de Reading), Write from Dictation, Highlight Incorrect Words, Retell Lecture y Summarize Group Discussion. Incluye lecciones, collocations con repaso espaciado, sonidos, modo examen y un tablero contra los cuatro mínimos.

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
