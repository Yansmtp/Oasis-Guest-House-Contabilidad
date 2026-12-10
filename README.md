\# Sistema de Inventario - Casa Renta



Sistema contable para administración de inventario con múltiples centros de costo y clientes.

La web seguirá siendo la fuente compartida de datos. La app móvil (Android/iOS) se conectará a la misma API y base de datos, con inicio de sesión, permisos por rol y sincronización de inventario y movimientos. El siguiente paso es elegir una solución multiplataforma, definir el modo sin conexión y publicar la API bajo HTTPS.



\## Características



\- ✅ Gestión completa de inventario

\- ✅ Múltiples centros de costo

\- ✅ Gestión de clientes

\- ✅ Movimientos de entrada y salida

\- ✅ Control de stock mínimo

\- ✅ Múltiples unidades de medida

\- ✅ Sistema de reportes

\- ✅ Autenticación JWT

\- ✅ Interfaz web responsive



\## Instalación



\### 1. Requisitos

\- Node.js 18+

\- PostgreSQL 12+

\- npm o yarn



\### 2. Backend

```bash

cd backend

npm install

npx prisma generate

npx prisma migrate dev --name init

npm run start:dev

