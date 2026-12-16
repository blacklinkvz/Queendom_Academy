# Queendom Academy — código fuente

Base reconstruida a partir de los requisitos conversados. No es una exportación del código interno de la web publicada.

## Funciones
- Catálogo de clases, profesoras y planes.
- Base de datos PostgreSQL mediante Prisma.
- Capacidad configurable por clase (8 cupos por defecto), controlada por fecha.
- Creación de reservas con comprobación transaccional del cupo.
- Cuentas de usuario (nombre, apellido, RUT, correo y teléfono), obligatorias para reservar. Cada persona ve sus reservas en `/cuenta` y puede agregarlas a su calendario (Google o archivo .ics).
- Reserva como alumno o apoderado, con aceptación de términos y condiciones. Se editan en el panel y se conserva la versión que aceptó cada reserva.
- Datos de transferencia configurables y enlace a WhatsApp.
- Panel en `/admin`, con inicio de sesión: reservas, confirmación de pagos, estadísticas por profe, mantenedor de profes y de cursos (semanales o de fecha única), lista de inscritos, y cancelación o cambio de reservas a otro curso.
- Publicaciones en `/blog` y avisos flotantes en la página principal, administrados desde el panel. Las imágenes se guardan en PostgreSQL.
- Webpay desactivado hasta configurar credenciales e integración oficial.

## Ejecutar localmente
1. Instala Node.js 20+ y PostgreSQL 15+.
2. Copia `.env.example` a `.env` y revisa las variables.
3. Ejecuta `npm install`.
4. Ejecuta `npx prisma migrate deploy`.
5. Ejecuta `npm run db:seed` (carga profes, clases y planes; se detiene si ya hay reservas).
6. Ejecuta `npm run dev` y abre http://localhost:3000.

## Ejecutar con Docker
1. Copia `.env.example` a `.env` y revisa las variables.
2. Ejecuta `docker compose up -d --build`. Las tablas se crean al arrancar.
3. La primera vez, carga profes, clases y planes con `docker compose exec web npm run db:seed`. Reemplaza el catálogo actual y se detiene si ya hay reservas.
4. Abre http://localhost:3000.

## Panel de administración
Define `ADMIN_PASSWORD` en `.env` (mínimo 12 caracteres; la clave de ejemplo no permite entrar) y abre `/admin`. La sesión dura 8 horas y cambiar la clave cierra todas las sesiones. Tras 10 intentos fallidos, el inicio de sesión se bloquea para todos durante un máximo de un minuto. Hay una sola clave compartida, sin usuarios individuales.

## Cuentas de usuario
La sesión dura 30 días. Tras 10 intentos fallidos, la cuenta se bloquea hasta cinco minutos. La app no envía correos: si alguien olvida su clave, crea desde su ficha en el panel un enlace de un solo uso, válido por 24 horas.

## Antes de producción
Configura HTTPS (el proxy debe enviar `X-Forwarded-Proto: https` para que la cookie de sesión sea segura), almacenamiento privado para comprobantes, backups de PostgreSQL y revisión de comprobantes. La transferencia no verifica automáticamente el abono. Webpay no está conectado ni procesa pagos en este proyecto; requiere credenciales oficiales Transbank y pruebas de integración.
