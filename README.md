# DEE · Pitching Lab

Espacio de entrenamiento para revisar videos de lanzamientos, anotar capturas y guardar devoluciones por jugador. Incluye el perfil inicial de DEE y un enlace de WhatsApp configurable en las devoluciones.

## Desarrollo y validación

Requiere Node.js 24 y npm.

```sh
npm ci
npm run check
npm test
npm start
```

Abrir `http://localhost:3000`. No requiere compilación. El servidor escucha en `0.0.0.0` y respeta `PORT` (3000 por defecto). Solo sirve los tres archivos públicos de `dist/` y `/health`; no expone el repositorio ni respaldos.

## Desplegar luego en Railway

1. Crear un servicio desde `ezebellino/PitchingLab` y seleccionar la rama `main`.
2. Usar la raíz del repositorio. Runtime: Node.js 24; comando de inicio: `npm start`. No hay build de frontend.
3. Configurar la ruta de healthcheck `/health`. Railway proporciona `PORT`; no fijar otro puerto salvo que el servicio lo requiera.
4. Generar un dominio desde la configuración de red del servicio y probar el alta de jugador y una devolución.

Referencia oficial: https://docs.railway.com/deployments/healthchecks

Este commit prepara el despliegue; no crea ni despliega un servicio de Railway. No necesita variables secretas, base de datos o volumen para esta versión.

## Datos y alcance

- Un navegador nuevo empieza sin jugadores ni devoluciones. El primer ingreso ofrece configurar el WhatsApp del entrenador; se puede posponer.
- Los datos existentes en ese navegador se conservan. Las fichas y capturas se guardan en localStorage; todavía no hay base de datos compartida, cuentas de alumnos o sincronización.
- Los videos originales se usan localmente durante la sesión de revisión. No se suben al servidor.
- Exportar respaldo permite guardar fichas y devoluciones en JSON. El número de WhatsApp se configura por separado.
- Al cambiar del dominio de Sites al de Railway, los datos no se trasladan automáticamente. Importar un respaldo solo si se desea conservar las pruebas; para la entrega limpia no importar datos de ejemplo.
- La privacidad de la publicación de Sites no se transfiere a Railway. Esta versión no implementa inicio de sesión; un dominio público sirve la aplicación a cualquier visitante, aunque cada navegador conserva sus propios datos locales.

## Funciones

Jugadores y grupos, filtros, video a velocidad reducida, capturas, flechas, líneas, círculos y trazos libres; devoluciones con explicación y próximo paso; historial, descarga de imágenes y copia de texto con enlace de WhatsApp. Los saltos de 1/30 s son aproximados y no garantizan precisión de fotograma. La reproducción depende de los códecs soportados por el navegador.

## Historial y documentación

Esta rama conserva los commits originales de Sites y los cambios posteriores de marca, WhatsApp y configuración inicial. `.openai/hosting.json` identifica la publicación anterior; el servidor de Railway no utiliza ni sirve ese archivo. Las preferencias de Obsidian siguen pendientes de incorporación.

Ver [documento de proyecto](docs/PROYECTO.md). Las pruebas automatizadas cubren DOM y HTTP; no sustituyen una revisión visual ni la reproducción de videos reales.
