# Lumora / OpenCode Chat

Lumora es una aplicación interna tipo ChatGPT empresarial, privada y multiempresa. Permite que cada empresa tenga usuarios, conversaciones, documentos propios, configuración de IA y un panel administrativo con monitoreo de uso.

El proyecto está pensado para ejecutarse en entorno local o servidor Linux usando Docker para la infraestructura y servicios separados para backend y frontend.

---

## Ubicación del proyecto

Ruta principal en el servidor actual:

```bash
Directorio de user
```

Estructura principal:

```text

├── backend
├── frontend
├── docker
└── docs
```

---

## Características principales

### Chat empresarial privado

- Chat con IA mediante OpenCode.
- Conversaciones por usuario.
- Creación de nuevos chats.
- Historial de conversaciones propias.
- Renombrar chats propios si el usuario tiene permiso.
- Borrar chats propios mediante soft-delete.
- Interfaz tipo ChatGPT con diseño Lumora.
- Soporte para modo claro y oscuro.
- Soporte de idioma español e inglés.

### Multiempresa

- Cada usuario pertenece a una empresa.
- Cada empresa puede tener sus propios documentos.
- Cada empresa puede tener configuración de IA independiente.
- Los usuarios normales solo trabajan dentro de su empresa.
- Los administradores de empresa gestionan usuarios y configuración de su empresa.
- El administrador global puede gestionar todas las empresas.

### Panel administrativo

El panel administrativo permite:

- Crear empresas.
- Editar empresas.
- Activar o desactivar empresas.
- Crear usuarios.
- Editar usuarios.
- Activar o desactivar usuarios.
- Restablecer contraseñas.
- Activar o desactivar 2FA.
- Administrar documentos por empresa.
- Ver documentos eliminados.
- Restaurar documentos eliminados.
- Configurar parámetros de IA por empresa.
- Administrar conversaciones desde contexto administrativo.

### Monitoreo tipo supervisor

El módulo de Monitoreo permite revisar actividad de usuarios en modo solo lectura.

Incluye:

- Dashboard de métricas generales.
- Filtro por empresa.
- Filtro por periodo: hoy, últimos 7 días, últimos 30 días o todo.
- Lista de usuarios con sus chats recientes.
- Apertura de conversaciones en modo solo lectura.
- Banner de advertencia indicando que no se puede escribir.
- Panel izquierdo con scroll interno.
- Panel derecho con scroll interno para mensajes.
- Dashboard separado debajo del visor.

Reglas importantes:

- `MONITOR` solo ve usuarios de su empresa.
- `MONITOR_GLOBAL` puede ver todas las empresas.
- `MONITOR_GLOBAL` no ve conversaciones administrativas.
- Solo `SUPER_ADMIN` puede ver conversaciones administrativas.
- Usuarios administrativos son los roles reales `SUPER_ADMIN` y `COMPANY_ADMIN` obtenidos desde `roles.name` mediante `users.role_id`.

### Seguridad por roles y permisos

Roles usados:

```text
SUPER_ADMIN
COMPANY_ADMIN
USER
MONITOR
MONITOR_GLOBAL
VIEW_ONLY
```

Permisos principales:

```text
admin.access
users.manage
companies.manage
roles.manage
ai_settings.manage
chat.use
chat.rename_own
chat.delete_own
monitoring.view
monitoring.export
monitoring.view_all
```

Reglas generales:

- `USER`: usa chat normal si tiene `chat.use`.
- `MONITOR`: ve monitoreo de su empresa y no escribe en chats supervisados.
- `MONITOR_GLOBAL`: ve monitoreo global por permiso `monitoring.view_all`.
- `COMPANY_ADMIN`: administra su empresa y ve monitoreo de su empresa.
- `SUPER_ADMIN`: administra todo y puede ver conversaciones administrativas.

---

## Tecnologías usadas

### Backend

- NestJS
- TypeScript
- PostgreSQL
- Redis
- Qdrant
- JWT
- 2FA mediante OTP
- OpenCode como motor de IA
- MarkItDown para conversión de documentos

Ruta:

```bash
/Directorio de user/desarrollo/opencode-chat/backend
```

Puerto por defecto:

```text
3002
```

### Frontend

- Next.js App Router
- TypeScript
- Tailwind CSS
- Interfaz responsive
- Modo claro / oscuro
- Idioma ES / EN

Ruta:

```bash
/Directorio de user/desarrollo/opencode-chat/frontend
```

Puerto por defecto:

```text
3001
```

### Infraestructura Docker

Servicios:

- PostgreSQL para datos principales.
- Redis para cache / soporte de backend.
- Qdrant para vectorización / búsqueda semántica.

Ruta:

```bash
/Directorio de user/desarrollo/opencode-chat/docker/docker-compose.yml
```

Puertos usados:

```text
Qdrant:       6333
Redis:        6379
Postgres app: host 5434 -> container 5432
Backend:      3002
Frontend:     3001
```

---

## Variables de entorno del backend

El backend usa un archivo `.env` dentro de:

```bash
/Directorio de user/desarrollo/opencode-chat/backend/.env
```

Valores esperados de referencia:

```env
PORT=3002
DB_HOST=localhost
DB_PORT=5434
DB_NAME=opencode_chat
DB_USER=opencode_user
DB_PASSWORD=CAMBIAR_PASSWORD
REDIS_URL=redis://localhost:6379
QDRANT_URL=http://localhost:6333
JWT_SECRET=CAMBIAR_SECRET
JWT_EXPIRES_IN=8h
```

Recomendación de permisos:

```bash
chmod 600 .env
```

No subir `.env` real al repositorio.

---

## Comandos de instalación y ejecución

### Levantar infraestructura Docker

```bash
cd /Directorio de user/desarrollo/opencode-chat/docker
docker compose up -d
```

Verificar servicios:

```bash
docker compose ps
```

### Backend en desarrollo

```bash
cd /Directorio de user/desarrollo/opencode-chat/backend
npm install
npm run start:dev
```

Compilar backend:

```bash
cd /Directorio de user/desarrollo/opencode-chat/backend
rm -rf dist
npm run build
```

Reinicio fuerte del backend:

```bash
cd /Directorio de user/desarrollo/opencode-chat/backend
pkill -f "nest start" || true
pkill -f "npm run start:dev" || true
pkill -f "node.*dist/main" || true
rm -rf dist
npm run build
npm run start:dev
```

### Frontend en desarrollo

```bash
cd /Directorio de user/desarrollo/opencode-chat/frontend
npm install
npm run dev -- -p 3001
```

Compilar frontend:

```bash
cd /Directorio de user/desarrollo/opencode-chat/frontend
npm run build
```

Reinicio fuerte del frontend:

```bash
cd /Directorio de user/desarrollo/opencode-chat/frontend
pkill -f "next dev" || true
rm -rf .next
npm run dev -- -p 3001
```

---

## Base de datos

Base usada:

```text
opencode_chat
```

Usuario:

```text
opencode_user
```

Tablas principales:

```text
companies
roles
permissions
role_permissions
users
conversations
messages
ai_settings
```

Relaciones importantes:

- `users.company_id` referencia a `companies.id`.
- `users.role_id` referencia a `roles.id`.
- `role_permissions.role_id` referencia a `roles.id`.
- `role_permissions.permission_id` referencia a `permissions.id`.
- `conversations.user_id` referencia a `users.id`.
- `messages.conversation_id` referencia a `conversations.id`.
- `ai_settings.company_id` referencia a `companies.id`.

Consulta útil para revisar roles reales:

```bash
cd /Directorio de user/desarrollo/opencode-chat/docker

docker compose exec postgres psql -U opencode_user -d opencode_chat -c "
SELECT
  u.name,
  u.email,
  u.role AS old_role_field,
  r.name AS real_role,
  c.slug AS company_slug
FROM users u
JOIN roles r ON r.id = u.role_id
JOIN companies c ON c.id = u.company_id
ORDER BY c.slug, r.name, u.name;
"
```

Importante: para seguridad y filtros reales se debe usar `roles.name` mediante `users.role_id`, no el campo viejo `users.role`.

---

## Documentos por empresa

Los documentos se guardan dentro de:

```bash
/Directorio de user/desarrollo/opencode-chat/docs
```

Estructura esperada:

```text
docs/
├── cds
├── a1slime
├── prime
├── cdd
├── flamingos
└── tempos
```

Formatos soportados:

```text
.md
.txt
.pdf
.docx
.pptx
.xlsx
```

Los archivos `.md` y `.txt` se leen directo.
Los documentos `.pdf`, `.docx`, `.pptx` y `.xlsx` se convierten mediante MarkItDown.

Ruta de MarkItDown:

```bash
/Directorio de user/desarrollo/opencode-chat/backend/.venv-markitdown/bin/markitdown
```

---

## OpenCode

El backend ejecuta OpenCode para generar respuestas de IA.

Versión usada en el entorno actual:

```bash
opencode --version
# 1.17.9
```

Comando base usado por el servicio:

```bash
opencode run -m 'opencode/deepseek-v4-flash-free' 'prompt'
```

---

## Endpoints relevantes

### Monitoreo

```http
GET /admin/monitoring
GET /admin/monitoring/users
GET /admin/conversations/:conversationId/messages
PATCH /admin/conversations/:conversationId/title
```

Permisos:

- `/admin/monitoring`: requiere `monitoring.view`.
- `/admin/monitoring/users`: requiere `monitoring.view`.
- `/admin/conversations/:conversationId/messages`: permite `admin.access` o `monitoring.view`, pero el backend decide el alcance real.
- Renombrar conversación administrativa requiere permisos administrativos.

### Administración

```http
GET /admin/companies
POST /admin/companies
GET /admin/users
POST /admin/users
GET /admin/ai-settings
PATCH /admin/ai-settings/:companyId
```

---

## Reglas de interfaz

### Chat

- El chat muestra conversaciones propias del usuario.
- El botón debe decir `Nuevo chat`.
- El botón de borrar debe decir `Borrar`, no `Ocultar`.
- No se deben mostrar usuarios supervisados dentro del chat normal.

### Monitoreo

- Muestra usuarios y chats supervisados.
- Las conversaciones se abren en solo lectura.
- El usuario no puede escribir desde monitoreo.
- El panel izquierdo y derecho tienen scroll interno.

### Panel Admin

- Solo visible con `admin.access`.
- No debe mostrar el panel de usuarios de monitoreo como sidebar global.
- El usuario normal no debe poder entrar ni quedarse en esta vista.

---

## Validaciones recientes realizadas

Se validó que:

```text
Backend:
- npm run build compila correctamente.
- Nest arranca correctamente.
- Rutas de admin, monitoreo y conversaciones se registran.

Frontend:
- npm run build compila correctamente.
- Usuario normal ya no entra ni se queda en Panel Admin.
- Usuario normal no ve Monitoreo sin permiso.
- Admin en Chat ve sus propios chats y Nuevo chat.
- Monitoreo conserva su visor supervisor.
- Panel Admin queda limpio.
- Scroll interno fijo del visor de Monitoreo funciona correctamente.
```

---

## Recomendaciones antes de subir a Git

No subir archivos sensibles:

```text
.env
node_modules
dist
.next
logs
archivos temporales
backups locales innecesarios
```

Ejemplo de `.gitignore` recomendado:

```gitignore
# dependencies
node_modules/

# builds
backend/dist/
frontend/.next/
frontend/out/

# env
.env
.env.*
!.env.example

# logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# system
.DS_Store
Thumbs.db

# local backups
*.bak_*
```

Crear archivos de ejemplo:

```text
backend/.env.example
frontend/.env.example si aplica
```

---

## Flujo recomendado para levantar desde cero

```bash
cd /Directorio de user/desarrollo/opencode-chat/docker
docker compose up -d

cd /Directorio de user/desarrollo/opencode-chat/backend
npm install
npm run build
npm run start:dev

cd /Directorio de user/desarrollo/opencode-chat/frontend
npm install
npm run build
npm run dev -- -p 3001
```

Luego abrir:

```text
http://localhost:3001
```

Backend:

```text
http://localhost:3002
```

---

## Usuario administrador inicial

Usuario de referencia del entorno actual:

```text
admin@local.com
Admin123456
```

Si el administrador tiene 2FA activo, será necesario ingresar OTP.

Para producción, cambiar contraseña inicial y secretos antes de exponer el sistema.

---

## Estado actual del proyecto

El proyecto está funcional en desarrollo local con:

- Backend NestJS.
- Frontend Next.js.
- PostgreSQL, Redis y Qdrant por Docker.
- Login con roles y permisos.
- Chat propio por usuario.
- Panel administrativo.
- Monitoreo supervisor.
- Separación correcta entre Chat, Monitoreo y Admin.
- Protección visual y lógica de vistas por permisos.
