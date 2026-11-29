# Exclusión del tráfico interno de NIA

Actualización de Codex — 29 de noviembre de 2026.

Google Analytics (GA4 mediante GTM), Meta Pixel, Vercel Web Analytics y Speed Insights esperan a que Firebase restaure la sesión y NIA compruebe el rol. Un administrador no carga esos SDKs. Los visitantes anónimos y las cuentas de clientes conservan la medición normal.

## Cómo activar la exclusión

Entrar a `https://nia-web.com/admin` e iniciar sesión con la cuenta administradora una vez en cada navegador/dispositivo que se utilice para revisar el catálogo. El Centro de Mando confirma que ese navegador está excluido. A partir de ese momento, la marca local `nia.analytics.internal=1` conserva la exclusión incluso al cerrar sesión y la comunica a las otras pestañas de NIA.

La marca pertenece al navegador y al dominio: no se transmite a Google o Meta ni concede acceso administrativo. Si se borran los datos del sitio, se utiliza otro navegador o se abre una sesión privada, hay que volver a identificarse. Si el almacenamiento está bloqueado, la sesión actual sigue excluida, pero el navegador podría no recordarlo después. Para quitar voluntariamente la marca en un equipo que deja de usarse para administración, cerrar sesión y borrar los datos de NIA de ese navegador.

La exclusión no modifica datos históricos. Una primera visita pública desde un navegador que todavía no conoce al administrador puede haberse registrado antes de iniciar sesión; entrar primero por `/admin` evita ese caso.

## Implementación y verificación

- `analyticsSession.ts` observa Firebase y consulta el mismo `/auth/me` que usa el acceso administrativo. Las solicitudes simultáneas se comparten mediante `fetchAuthProfile`. Si falla la validación de un usuario autenticado, la medición permanece suspendida; la página sigue funcionando.
- `analyticsPolicy.ts` controla estados pendientes, visitantes admitidos y navegadores excluidos. Ignora respuestas de una identidad anterior y descarta los eventos de administradores que esperaban la comprobación.
- `marketingAnalytics.ts` carga una sola vez el contenedor existente `GTM-38TF57TX` y el píxel `1656618562720762`. Mantiene GA4 `G-GXMBLBBWYM` dentro de GTM. Al iniciar sesión después de navegar como anónimo, desactiva GA4 con su bandera de exclusión y pausa Meta; los eventos explícitos `ViewContent` y `Lead` también comprueban la política.
- `SiteAnalytics.tsx` monta Vercel solamente para visitantes admitidos. `beforeSend` vuelve a comprobar la exclusión en cada visita/evento y en cada métrica de Speed Insights, incluso si los SDKs ya estaban cargados antes de iniciar sesión. Los paneles `/admin` y `/asesor` quedan fuera de la medición.
- El HTML ya no contiene scripts ni el beacon `noscript` de Meta que enviaban una visita antes de saber el rol. No se cambian las URLs, los inventarios ni las acciones de WhatsApp.
- Las pruebas cubren restauración de sesión, administrador en caché, cierre de sesión, recarga, almacenamiento bloqueado, cambio de usuario, errores al validar roles, eventos diferidos de clientes, inicialización única y filtros de Vercel/Meta/Google. La API propia de consultas de NIA no es un emisor de Meta CAPI; cualquier integración externa independiente requiere conservar esta misma exclusión en su origen.

Referencias de los proveedores: [Google: desactivar medición](https://developers.google.com/tag-platform/security/guides/privacy), [Meta: pausar el píxel](https://developers.facebook.com/documentation/meta-pixel/implementation/gdpr), [Vercel Analytics: beforeSend](https://vercel.com/docs/analytics/package#beforesend), [Speed Insights: beforeSend](https://vercel.com/docs/speed-insights/package#beforesend).
