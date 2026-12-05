# Resolveil — sitio web (hebreo · English · español)

- `index.html` → LANDING de highlights (bio + videos). Es la entrada principal.
- `resolveil/index.html` → la página completa de Resolveil (highlights, servicios y precios, redes).
- `club/index.html` → página para el link de la bio de Instagram: "únete a la lista y obtén 10%".
- El formulario de 10% aparece en las 3 páginas. Su código está en `signup.js` y se guarda en Google Sheets.
- Las dos tienen botón de idioma (עב / EN / ES) y se enlazan entre sí.
- Para mandar un link en un idioma: agrega `?lang=he`, `?lang=en` o `?lang=es` al final.

## Cómo publicarlo con Claude Code
Abre Claude Code en esta carpeta y pégale:

> Publica esta carpeta como sitio web con GitHub Pages: crea un repositorio público nuevo llamado resolveil-web en mi cuenta de GitHub, sube todos los archivos y activa GitHub Pages desde la rama main. Al terminar dame el link.

## Después (opcional)
1. Compra el dominio (ej. resolveil.com) y pídele a Claude Code que lo conecte a GitHub Pages.
2. Ya fuera de Claude se pueden incrustar los videos de YouTube dentro de la página.

## Conectar el formulario de 10% a Google Sheets (una sola vez, ~5 minutos)
1. Entra a https://sheets.new y crea una hoja nueva. Ponle un nombre, por ejemplo "Resolveil Club".
2. En el menú: **Extensiones → Apps Script**.
3. Borra lo que aparece y pega todo el contenido de `google-sheets/Code.gs`. Guarda (icono de disquete).
4. Arriba a la derecha: **Implementar → Nueva implementación**. En el engrane elige **Aplicación web**.
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
5. Da clic en **Implementar**, autoriza con tu cuenta de Google (si sale "Google no verificó esta app": *Configuración avanzada → Ir a ... (no seguro)*; es tu propio script).
6. Copia la **URL de la aplicación web** (termina en `/exec`).
7. Abre `signup.js` y pégala en la línea `const ENDPOINT='';` → `const ENDPOINT='https://script.google.com/macros/s/.../exec';`
8. Sube el cambio a GitHub. Cada registro aparecerá como una fila nueva en la pestaña **Signups**.

- Cada persona recibe su propio código (ej. `RV-7KQ2MX`), que queda en la columna **Code** de la hoja. Si alguien se registra otra vez con el mismo correo o teléfono, recibe el mismo código.
- Cuando alguien te dé su código, búscalo en la hoja (Ctrl + F) y marca **Code used?** para que no se use dos veces.
- Si después cambias `Code.gs`, usa **Implementar → Administrar implementaciones → Editar → Nueva versión** para que la URL siga siendo la misma.
