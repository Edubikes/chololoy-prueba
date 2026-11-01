# Editor visual gratis (Pages CMS) para Chololoy v2

**Qué editan:** todos los textos, fotos, links y URLs de video del home en inglés (`index.html`) y español (`es/index.html`). El diseño, animaciones y CSS no se tocan.

## Cómo entran Kristina y Patrick
1. Cada uno crea cuenta gratis en https://github.com/signup.
2. Eduardo los invita al repo del preview: Settings → Collaborators → Add people (rol **Write**). El nombre previsto es `Edubikes/chololoy-prueba`. Hasta que ese rename exista, el repo sigue siendo `Edubikes/chololoy-v2`.
3. Entran a https://app.pagescms.org → "Sign in with GitHub" → aceptan dar acceso → eligen ese repo (rama `main`). El preview nuevo, sin dominio propio, es https://edubikes.github.io/chololoy-prueba/ . Mientras el repo se llame `chololoy-v2`, Pages sigue en https://edubikes.github.io/chololoy-v2/ .
4. Menú izquierdo: **Home – English** o **Inicio – Español**. Cada sección de la página (Cine — el hero aprobado —, Recipe Videos, FAQ…) es un bloque; cambian el texto o suben una foto y le dan **Save**.
5. Al guardar, GitHub Actions (`.github/workflows/cms-build.yml`) regenera el HTML en ~1 min y GitHub Pages lo publica.

El home que edita el CMS es la versión aprobada (hero oscuro: “Authentic tortilla soup, ready in minutes.”) en la raíz del preview, https://edubikes.github.io/chololoy-prueba/ y `/es/`. La versión v3.7 quedó en `/nueva/` (noindex); el CMS no la toca. `/aprobada/` sigue siendo la copia congelada.

## Técnico
- `_cms/templates/home-*.html`: HTML de la v2 con marcadores `{{clave}}` (generado por `extract.py`).
- `_cms/content/home-*.json`: lo que se edita.
- `python3 _cms/build.py` regenera. Si un campo queda igual o vacío, se usa el original byte por byte.
- Si cambian el diseño a mano en `index.html`, volver a generar plantillas con `extract.py` (ver script en el PR).
- Fotos subidas van a `assets/uploads/`.
