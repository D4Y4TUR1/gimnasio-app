# Gimnasio App

App móvil para que los coaches de un gimnasio administren miembros, planes, pagos y vencimientos desde el celular. Hecha con React Native, Expo y Firebase.

La desarrollé para un gimnasio pequeño que llevaba el control en Excel y en un cuaderno. Hoy la usan sus 3 coaches y ha registrado más de 400 miembros. Esta es una versión pública: no incluye la marca, los datos ni la configuración del gimnasio.

## Qué hace

- **Miembros:** registro, edición, búsqueda, filtros por estado, archivo y paginación.
- **Membresías:** planes, renovaciones (también anticipadas, sin perder días) e historial de pagos.
- **Vencimientos:** recordatorios en el teléfono y mensaje de WhatsApp ya escrito para cada miembro.
- **Reportes:** ingresos por periodo, popularidad de los planes y miembros inactivos.
- **Exportación:** miembros y pagos a Excel.
- **Apariencia:** modo claro y oscuro, y temas que cambian cada mes.

## Tecnologías

| Área | Herramientas |
|---|---|
| App | React Native, Expo (SDK 58), Expo Router, TypeScript |
| Datos y sesión | Cloud Firestore, Firebase Authentication |
| Calidad | Pruebas con `node --test`, ESLint, GitHub Actions |
| Publicación y errores | EAS Build, EAS Update, Sentry |

## Decisiones técnicas

- **Seguridad en la base de datos.** `firestore.rules` solo permite el acceso a coaches con sesión, valida la forma de cada documento e impide borrar a un miembro que no esté archivado. Las reglas tienen sus propias pruebas en el emulador (`firestore-tests/`).
- **Lógica separada de las pantallas.** Fechas, membresías, filtros y recordatorios están en `utils/` y se prueban sin abrir la app.
- **Credenciales cifradas.** "Recordar usuario y contraseña" usa el almacenamiento seguro del teléfono.
- **Privacidad en los reportes de errores.** Sentry está configurado para no recibir datos personales ni lo que se escribe en la consola.

## Cómo ejecutarla

Necesitas Node.js 22.18 o superior y un proyecto de Firebase con Authentication (correo y contraseña) y Firestore.

```bash
npm install
cp .env.example .env   # completa los datos de tu proyecto de Firebase
npx expo start
```

Antes de usarla con datos reales:

1. Publica las reglas: `firebase deploy --only firestore:rules --project <tu-proyecto>`.
2. Desactiva el registro de usuarios en Authentication → Configuración → Acciones del usuario. Las reglas dan acceso a cualquier cuenta con correo y contraseña, así que las cuentas deben crearse desde la consola.

El nombre del gimnasio se cambia en `utils/marca.ts`. Para compilar con EAS, cambia los identificadores de `app.json` y ejecuta `eas init`.

## Pruebas

| Comando | Qué revisa |
|---|---|
| `npm test` | Lógica de miembros, membresías, reportes y recordatorios |
| `npx tsc --noEmit -p .` | Tipos de la app |
| `npx tsc --noEmit -p tests` | Tipos de las pruebas |
| `npm run lint` | ESLint |
| `cd firestore-tests && npm install && npm test` | Reglas de Firestore (requiere Java 11 o superior) |

## Estructura

| Carpeta | Contenido |
|---|---|
| `app/` | Pantallas (Expo Router): acceso, miembros, reportes y configuración |
| `components/` | Componentes por sección |
| `context/` y `hooks/` | Tema, miembros compartidos entre pestañas y planes |
| `services/` | Firestore, credenciales y WhatsApp |
| `utils/` | Lógica sin interfaz |
| `tests/` | Pruebas de la lógica |

## Autor

David Tupayachi Rivas – [GitHub](https://github.com/D4Y4TUR1)
