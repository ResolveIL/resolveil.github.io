# Resolveil — sitio web (hebreo · English · español · ruso)

- `index.html` → LANDING de highlights (bio + videos). Es la entrada principal.
- `resolveil/index.html` → la página completa de Resolveil (highlights, servicios y precios, redes).
- `club/index.html` → página para el link de la bio de Instagram: "únete a la lista y obtén 10%".
  - Arriba la persona elige: **Quiero mi 10%** (se registra) o **Tengo una pregunta** (formulario de contacto). Las dos le dan su código. `club/#ask` abre directo la pregunta.
  - Abajo hay una lista de servicios con precios que lleva a la página de servicios. **Si cambias un precio, cámbialo también aquí** (lista `sv` de cada idioma).
- Las páginas están enlazadas entre sí con un menú (`RVLinks` en `signup.js`). Después de recibir el código, la persona ve un botón que la lleva a los servicios para pagar.
- El formulario de 10% aparece en las 3 páginas. Su código está en `signup.js` y se guarda en Google Sheets.
- Las dos tienen botón de idioma (עב / EN / ES / РУ) y se enlazan entre sí.
- Para mandar un link en un idioma: agrega `?lang=he`, `?lang=en`, `?lang=es` o `?lang=ru` al final.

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
- El código aparece en pantalla con un botón para guardarlo en WhatsApp. Si la persona dejó su correo, también le llega por correo en su idioma (`CODE_MAIL` en `Code.gs`).
- Cuando alguien te dé su código, búscalo en la hoja (Ctrl + F) y marca **Code used?** para que no se use dos veces.
- Si después cambias `Code.gs`, usa **Implementar → Administrar implementaciones → Editar → Nueva versión** para que la URL siga siendo la misma.

## Preguntas y cotizaciones (formulario de contacto)
- Pestaña **Contacto** en `resolveil/index.html`, y un anuncio grande ("¿Tienes una pregunta o quieres cotizar?") en esa página y en la de destacados. El código está en `contact.js`.
- El botón **Preguntar o cotizar** de cada tarjeta de servicios abre el formulario con ese servicio ya elegido.
- Según el servicio, el formulario pregunta el tamaño del proyecto. Por ejemplo, en green screen pregunta horas, personas a cuadro, equipo y fecha. Las preguntas de cada servicio están en `FIELDS` y la lista de equipo en `EQUIP_EN` (más `equipO` en cada idioma).
- Al enviar:
  - El mensaje queda en la pestaña **Messages** de la hoja. En **Status** puedes escribir `ANSWERED` cuando contestes.
  - Te llega un correo con todo. Si le das **Responder**, le contestas directo a la persona; si no dejó correo, trae el enlace a su WhatsApp.
  - La persona recibe al instante su código RV- del 10% en pantalla y, si dejó correo, también por correo con una copia de su mensaje. Queda en **Signups** como cualquier registro del club. La columna **Consent** dice si aceptó recibir ofertas (`yes`) o solo hizo una pregunta (`no`).
- Cada correo o teléfono puede mandar como máximo 5 mensajes por hora, para evitar spam.

## Pagos en línea con PayPal (en shekels)
Los botones **Pagar en línea / Pagar el depósito** de las tarjetas de servicios abren una ventana de pago (`pay.js`).
El precio real lo decide `google-sheets/Code.gs` (lista `ITEMS`), nunca la página: nadie puede cambiar el precio desde el navegador.

| Servicio | Cobro | ¿Acepta el código del club? |
|---|---|---|
| Sesión de fotos | ₪75 | Sí (queda en ₪67.50) |
| Análisis de imagen personal | ₪600 | Sí (queda en ₪540) |
| Green screen, producción completa, reels | Depósito de ₪75 | No: el 10% va en el pago final |
| Análisis en 3 pagos | ₪200 hoy + 2 cobros automáticos de ₪200 (uno al mes) | Sí (3 × ₪180) |
| Mejora con IA | 1 foto ₪30 o 5 fotos (mismo estilo) ₪120 | Sí |
| Eventos, ideas de IA con muchos cambios | Por mensaje / cotización | — |

Para cambiar un precio: cámbialo en `ITEMS` de `Code.gs` **y** en `pay.js` (ese solo sirve para mostrar el total).

- Después de cada pago, el cliente recibe un correo en su idioma con los siguientes pasos de ese servicio. En la IA le explica cómo mandar sus fotos (WeTransfer, correo o Drive).
- **Tiempos de entrega:** en `Code.gs`, `DELIVERY_DAYS` (días hábiles por servicio). Con 0 no se menciona en el correo.
- Las fotos se mandan al correo de esta cuenta de Google. Para usar otro, agrega la propiedad `RESOLVEIL_EMAIL`.
- **3 pagos:** ejecuta **setupDailyCheck** una vez. Cada mañana revisa los planes y cambia el estado en Payments (ACTIVE 2/3, PAID 3/3…). Si falla un cobro o alguien cancela, te llega un correo.

### Configuración (una sola vez)
1. En Apps Script, borra el código y pega otra vez todo `google-sheets/Code.gs`. Guarda.
2. **Configuración del proyecto (engrane) → Propiedades de la secuencia de comandos**. Debe haber tres:
   - `PAYPAL_CLIENT_ID` → el Client ID de tu app de PayPal
   - `PAYPAL_SECRET` → el Secret (solo aquí; nunca en el código ni en la página)
   - `PAYPAL_ENV` → `sandbox` para pruebas, `live` para cobrar de verdad
   - (opcional) `PAYPAL_SANDBOX_CLIENT_ID` y `PAYPAL_SANDBOX_SECRET` → las claves de prueba, para poder volver a probar sin borrar las de Live
3. Arriba elige la función **testPayPal** y dale **▶ Ejecutar**. Google pedirá permisos nuevos (conectarse a PayPal y mandarte un correo por cada pago): acéptalos. En el registro debe salir `PayPal login OK`.
4. **Implementar → Administrar implementaciones → Editar → Nueva versión → Implementar** (la URL sigue igual).
5. Sube los cambios de la página a GitHub.

### Probar con el sandbox
- Paga en la página con tu cuenta **personal** de prueba del sandbox (no la de negocio). La ventana muestra "Modo de prueba".
- Cada pago crea una fila en la pestaña **Payments** de la hoja (CREATED → PAID) y te llega un correo que dice (TEST).
- Si se usó un código del club, en **Signups** se marca solo la columna **Code used?** y ya no sirve otra vez.

### Pasar a cobros reales
En las propiedades del paso 2 cambia el Client ID y el Secret por los de **Live** y pon `PAYPAL_ENV` = `live`. No hace falta volver a implementar.

## Videos y fotos (`media.js`)
- Los videos y la galería están en **`media.js`**, una sola vez para las dos páginas.
- **Videos:** el primero sale grande. En el inicio y en Destacados salen los primeros 4; en la pestaña **Videos** salen todos. Para agregar uno, copia una línea de `VID` y cambia el link, la portada y los textos en los 4 idiomas.
- **Galería:** arriba hay botones para ver una sola categoría (Retratos, Editorial...) o todas.
- **Fotos recientes** (inicio y Destacados): salen solas; son las 4 fotos con el número más alto. A cada foto nueva dale el siguiente número (`p43`, `p44`...).
- Las animaciones están en `motion.js`.
