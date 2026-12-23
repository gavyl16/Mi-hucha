# Brote
Tus ahorros, creciendo. App de finanzas personales sin dependencias (HTML, CSS y JavaScript) con Supabase.

- `js/core.js` modelo, cálculos y sincronización · `js/auth.js` cuentas, PIN y justificantes
- `js/inicio.js`, `movimientos.js`, `planes.js`, `analitica.js`, `perfil.js` pantallas
- `css/` estilos · `vercel.json` cabeceras de seguridad

Vercel publica automáticamente lo que haya en `main`.

## Pendiente de configurar en Supabase
- Authentication → URL Configuration → Site URL: la dirección publicada.
- SMTP propio para verificar correos y enviar recuperaciones a cualquier usuario.
