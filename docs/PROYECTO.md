# Proyecto DiegoteApp

Estado: primera versión funcional para validación del flujo. Fecha: 2026-12-04.

## Contexto confirmado
Diegote entrena pitchers, está a cargo de la Selección Femenina de Baseball de Argentina y atiende alumnos personalizados adolescentes y adultos. Recibe videos por WhatsApp, dibuja sobre capturas y realiza videollamadas para observar y explicar movimientos. La cantidad de alumnos y la herramienta de llamadas todavía no están confirmadas.

## Objetivo
Convertir video → captura → dibujo → explicación → seguimiento en un flujo sencillo y recuperable. La experiencia del entrenador es la fuente de la corrección.

## Entrega actual
Inicio con acceso al estudio, fichas de jugadores, selección de grupo, editor de captura anotada, devolución e historial. Exportación de imagen y texto para compartir manualmente por WhatsApp. Datos locales y respaldo JSON. La lámina de práctica es una ilustración esquemática, no una evaluación de biomecánica.

## Decisiones provisionales
- Aplicación web responsive en español.
- Primera versión de uso individual por Diegote.
- Selección Femenina y Personalizados como grupos; esta versión tiene un grupo por ficha. Migrar a membresías múltiples si se confirma la necesidad.
- Videos locales; sin envío a servicios de IA.
- Publicación privada del prototipo. Esto no implementa roles internos ni un portal para alumnos.
- No se incluyen grabación de voz, videollamadas propias, agenda, cobros, comparación sincronizada de videos ni análisis automático en esta entrega.

## Validación con Diegote
1. Crear una ficha y cargar un video real autorizado.
2. Encontrar el instante relevante y capturarlo.
3. Dibujar una corrección y escribir una indicación.
4. Guardarla, recuperarla y compartir imagen y texto por WhatsApp.
5. Medir tiempo total y preguntar qué paso le resulta más difícil que su método actual.

Criterios: claridad de la devolución, recuperación del historial, facilidad de uso en teléfono y tiempo requerido. Comprobar precisión y reproducción con videos reales de diferentes resoluciones, orientaciones y tasas de cuadros.

## Próximas etapas
1. Incorporar preferencias de Obsidian y validar con Diegote esta primera versión.
2. Persistencia compartida: autenticación, permisos por jugador, almacenamiento privado de archivos, copias de seguridad y política de retención. Definir participación de responsables de menores antes del piloto con alumnos.
3. Agenda con enlace al servicio de videollamadas que use Diegote, registro de sesiones y biblioteca de ejercicios propios.
4. Portal de alumnos, envío de material y seguimiento de tareas; probar con un grupo pequeño.
5. Comparación de ejecuciones, voz y automatizaciones según los resultados del piloto.
6. Investigar asistencia de IA solo con criterios explícitos de precisión y aprobación del entrenador; sin presentar estimaciones como mediciones clínicas.

## Reglas pendientes
El usuario indicó `C:\Users\ezebe\Documents\Second Brain\Second Brain\00-System\Preferencias de diseño y animaciones.md` y solicitó revisar el resto de `00-System`. Esa ruta no está montada en Cloud. No se leyó ni se afirmó cumplimiento de esas reglas. El diseño es provisional hasta recibirlas.

## Repositorio y alcance del entorno
Fuente creada en `/workspace/sites/diegote-app`; no modifica el proyecto Windows `DiegoteApp` registrado en Codex. Mantener esta diferencia visible al entregar o sincronizar.

## Actualización: respaldo en GitHub y preparación de Railway

Se recuperó la versión de Sites `5c3aefe`, que incluye la marca DEE, el enlace de WhatsApp y el formulario inicial del entrenador. Se conserva todo el historial en `ezebellino/PitchingLab`.

La versión preparada para Railway elimina perfiles de ejemplo del estado inicial, sin borrar registros ya guardados. Agrega un servidor HTTP Node.js 24 con `PORT`, ruta `/health` y lista explícita de archivos públicos; pruebas DOM/HTTP reproducibles y lockfile de npm. El alcance sigue siendo almacenamiento local, no una base de datos compartida. El despliegue en Railway es un paso posterior.

El checkout preparado en este chat está en `/workspace/PitchingLab`. La publicación existente de Sites no fue modificada durante esta preparación.

## Login y perfil administrador

La entrega incorpora autenticación real y perfil persistente en SQLite sobre un volumen Railway de 1 GB en `/data`. Se mantienen 0,5 GB RAM, 1 vCPU y una instancia. El correo de DEE aún no está confirmado: elegirá correo y contraseña mediante una invitación privada de un solo uso. No se crearon credenciales por defecto ni una cuenta con correo ficticio.

El WhatsApp del perfil se utiliza en nuevas devoluciones copiadas. Jugadores y devoluciones continúan en el navegador; no se migraron ni eliminaron datos locales. El login protege las rutas y el perfil del servidor. La invitación no verifica titularidad del correo ni envía mensajes. La recuperación por correo se incorporó mediante Hostinger, pendiente de validación real de SMTP. Próximos pasos: respaldo automatizado del volumen y datos de entrenamiento sincronizados con permisos.

## Remitente común solicitado

El propietario solicita que los correos de sus aplicaciones se envíen a través de `admin@zeqebellino.com` (Hostinger). En PitchingLab se implementa este remitente con el nombre DEE · Pitching Lab y recuperación de contraseña. No se modificaron otros proyectos ni se copiaron sus credenciales. La contraseña SMTP debe cargarse como variable secreta en este servicio para habilitar el envío.


### Evolución por jugador — diciembre 2026
Se reemplazó el guardado local de fichas y correcciones por almacenamiento autenticado persistente en Railway. Se incorporaron sesiones, seguimiento de correcciones, filtros, métricas explicables, gráfico y exportación CSV. La URL vigente es https://pitchinglab.up.railway.app. La conexión y autenticación SMTP de Hostinger fue verificada sin enviar mensajes. Ver README para fórmulas, límites y operación; estos puntos actualizan las limitaciones de entregas anteriores.
