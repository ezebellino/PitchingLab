# Remitente común de las aplicaciones

Preferencia explícita de Ezequiel Bellino, 4 de diciembre de 2026: cualquier correo de sus sitios y aplicaciones debe enviarse por `admin@zeqebellino.com`, alojado en Hostinger.

## Configuración común
- SMTP: `smtp.hostinger.com`, puerto 465, TLS implícito.
- Usuario y dirección From: `admin@zeqebellino.com`.
- Reply-To: `admin@zeqebellino.com`.
- Nombre visible: el nombre del producto; en esta aplicación, `DEE · Pitching Lab`.
- Contraseña: variable secreta del servicio; nunca en el repositorio, la documentación o un formulario público.

Centralizar los envíos en un módulo por aplicación para que futuras notificaciones reutilicen el mismo remitente. Las direcciones de los usuarios son destinatarios, nunca el From. Validar TLS y conservar mensajes de error seguros. Distinguir entre aceptado por SMTP y recibido en bandeja. No registrar cuerpo, enlaces de recuperación, contraseñas ni destinatarios en logs técnicos.

## Alcance actual
Se aplicó a PitchingLab. Esta nota expresa una preferencia para futuras implementaciones, no afirma que se hayan reconfigurado los demás sitios. Cuando se trabaje sobre otro proyecto, revisar su implementación, permisos y configuración antes de migrar sus envíos. Las reglas generales de Obsidian siguen pendientes de acceso; esta nota aún no fue incorporada a esa bóveda.
