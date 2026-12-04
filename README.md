# DEE · Pitching Lab

Aplicación de entrenamiento de pitchers con acceso privado, perfil del entrenador, revisión de videos, capturas anotadas e historial de devoluciones.

## Ejecutar y verificar

Requiere Node.js 24 (usa `node:sqlite`).

```sh
npm ci
npm run check
npm test
npm start
```

El servidor escucha en `0.0.0.0:$PORT` (3000 por defecto) y `/health` responde con estado de salud. En desarrollo, SQLite se guarda en `.data/auth.sqlite`, excluido de Git. Sin invitación configurada no hay registro abierto ni credenciales por defecto.

## Autenticación y perfil

- Un enlace privado permite crear **una sola cuenta administradora** eligiendo correo, nombre, contraseña y WhatsApp opcional. No envía correos ni verifica la propiedad de esa dirección; el enlace de invitación es la autorización para crear la cuenta.
- El token de invitación viaja en el fragmento de URL; el navegador lo quita de la barra y lo envía únicamente al endpoint de activación. Solo su hash queda guardado en el servidor.
- No existe endpoint público de registro. Invitaciones vencidas o consumidas no crean cuentas. La cuenta no se vuelve a crear al reiniciar.
- Contraseñas protegidas con scrypt y sal aleatoria, límite de intentos persistente, validación de origen y CSRF para cambios autenticados.
- Sesiones de 7 días en cookie HttpOnly, SameSite=Lax y Secure en producción. El servidor guarda únicamente el hash del identificador de sesión.
- Cerrar sesión revoca la sesión actual. Cambiar contraseña revoca las demás sesiones y renueva la actual.
- En **Mi perfil** se actualizan nombre y WhatsApp. Los datos se guardan en SQLite y se recuperan desde cualquier navegador que inicie sesión.
- Las fichas, capturas y devoluciones siguen guardadas en localStorage del navegador. No se sincronizan en esta entrega. Los videos originales no se suben al servidor.

## Railway

Servicio `pitchinglab`, proyecto `PitchingLab`, workspace `Pink Panthers`, rama `main`. Arranque: `npm start`; healthcheck: `/health`. Una réplica, límite de 0,5 GB RAM y 1 vCPU. El volumen persistente `pitchinglab-auth` está montado en `/data`.

Variables de producción:

| Variable | Uso |
|---|---|
| `NODE_ENV=production` | Cookie Secure, HSTS y requisitos de almacenamiento. |
| `APP_ORIGIN` | Origen HTTPS exacto para validar solicitudes, sin barra final. |
| `AUTH_DB_PATH=/data/auth.sqlite` | Base persistente de usuarios, sesiones e invitaciones. |
| `ADMIN_ACTIVATION_HASH` | SHA-256 del token inicial; nunca la contraseña ni el token sin hash. |
| `ADMIN_ACTIVATION_EXPIRES` | Vencimiento de la invitación inicial, epoch en milisegundos. |
| `ADMIN_EMAIL` | Opcional: restringir la invitación a un correo. Omitido si DEE elegirá su correo. |

Las variables de invitación solo inicializan una base sin usuario y sin invitación. No sobrescriben la cuenta ni una invitación existente. No guardar secretos en Git ni incluir el enlace de activación en documentación pública.

Si el enlace vence antes de usarse, el operador puede ejecutar `node scripts/create-invitation.mjs` **dentro del servicio con acceso al volumen**. Invalida el enlace previo e imprime uno nuevo válido 7 días. Se niega a ejecutarse si ya existe un administrador. El nuevo enlace debe entregarse de forma privada.

La opción «Olvidé mi contraseña» envía un enlace privado de un solo uso, válido por 30 minutos, mediante Hostinger. Al restablecer se invalidan todas las sesiones y los enlaces previos. Si SMTP no está configurado, la aplicación lo informa sin simular un envío. No se confirma públicamente si un correo corresponde a una cuenta.

El volumen debe respaldarse mediante las funciones de Railway antes de cambios de infraestructura. No escalar horizontalmente esta implementación SQLite: para múltiples réplicas migrar a una base compartida. No borrar el volumen: contiene la cuenta y su perfil.

## Validación

`npm test` verifica el flujo de jugadores en DOM y autenticación HTTP real: invitación de un solo uso, carrera de activación, login, rutas protegidas, CSRF, sesión, cambio de contraseña, persistencia después de reiniciar y límite de intentos. No usa cuentas reales.

Las preferencias de Obsidian siguen pendientes de incorporación. `.openai/hosting.json` identifica la antigua publicación de Sites; Railway no utiliza ni sirve ese archivo. Esta versión necesita el servidor Node y no puede publicarse como HTML estático.

## Correo Hostinger

Todo correo de la aplicación sale por el módulo central `lib/mail.mjs`. Remitente: `DEE · Pitching Lab <admin@zeqebellino.com>`; Reply-To: `admin@zeqebellino.com`.

Variables: `SMTP_HOST=smtp.hostinger.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`, `SMTP_USER=admin@zeqebellino.com`, `MAIL_FROM=admin@zeqebellino.com`, `MAIL_FROM_NAME=DEE · Pitching Lab` y **`SMTP_PASSWORD` como secreto del servicio Railway**. No poner la contraseña en Git, capturas ni chats.

`npm run check:smtp`, ejecutado dentro del servicio con sus variables, verifica conexión y autenticación sin enviar mensajes. La presencia de las variables no prueba autenticación ni entrega; una aceptación SMTP tampoco garantiza llegada a la bandeja. En los logs solo se registran estados técnicos y códigos de error permitidos, nunca destinatarios, contenido, enlaces o credenciales.

Documentación oficial: https://www.hostinger.com/support/1575756-how-to-get-email-account-configuration-details-for-hostinger-email/

Ver `docs/ESTANDAR-CORREO.md` para el criterio común indicado por el propietario.
