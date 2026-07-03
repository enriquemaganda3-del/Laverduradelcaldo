# Guia de base de datos y deploy Docker - Lumora / OpenCode Chat

Fecha: 2026-07-03  
Proyecto: Lumora / OpenCode Chat  
Ruta principal del proyecto:

```bash
/home/desarrollo/opencode-chat
```

## 1. Ubicacion del proyecto

El proyecto esta guardado en:

```bash
/home/desarrollo/opencode-chat
```

Estructura principal:

```text
/home/desarrollo/opencode-chat
├── backend
├── frontend
├── docker
└── docs
```

Rutas importantes:

```bash
/home/desarrollo/opencode-chat/backend
/home/desarrollo/opencode-chat/frontend
/home/desarrollo/opencode-chat/docker/docker-compose.yml
/home/desarrollo/opencode-chat/docs
/home/desarrollo/opencode-chat/docs/<empresa>
/home/desarrollo/opencode-chat/docs/tempos
```

## 2. Servicios usados

La aplicacion usa estos servicios:

| Servicio | Uso | Puerto host | Puerto contenedor |
|---|---|---:|---:|
| PostgreSQL | Base de datos principal | 5434 | 5432 |
| Redis | Cache / cola / soporte backend | 6379 | 6379 |
| Qdrant | Vector database para contexto documental | 6333 | 6333 |
| Backend NestJS | API principal | 3002 | 3002 |
| Frontend Next.js | Interfaz web | 3001 | 3001 |

Servicios externos o ya existentes en la maquina:

```text
medsupply: 3000
SQL Server: 1433
Postgres host: 5432
Portainer: 8000/9443
```

Por eso el PostgreSQL de Lumora usa el puerto host `5434`, para no chocar con otro PostgreSQL local en `5432`.

## 3. Variables de entorno esperadas

Archivo:

```bash
/home/desarrollo/opencode-chat/backend/.env
```

Ejemplo base:

```env
PORT=3002

DB_HOST=localhost
DB_PORT=5434
DB_USERNAME=opencode_user
DB_PASSWORD=CAMBIAR_PASSWORD
DB_NAME=opencode_chat

REDIS_URL=redis://localhost:6379
QDRANT_URL=http://localhost:6333

JWT_SECRET=CAMBIAR_SECRET_SEGURO
JWT_EXPIRES_IN=8h
```

Recomendado proteger el archivo:

```bash
cd /home/desarrollo/opencode-chat/backend
chmod 600 .env
```

> Importante: no subir `.env` real a Git. Subir solo un `.env.example` sin secretos reales.

## 4. Docker Compose

Archivo principal:

```bash
/home/desarrollo/opencode-chat/docker/docker-compose.yml
```

Comandos base:

```bash
cd /home/desarrollo/opencode-chat/docker
docker compose up -d
```

Ver contenedores:

```bash
docker compose ps
```

Ver logs:

```bash
docker compose logs -f
```

Apagar servicios:

```bash
docker compose down
```

Apagar y borrar volumenes, solo si se quiere reiniciar toda la base:

```bash
docker compose down -v
```

> Cuidado: `docker compose down -v` borra los datos persistidos de PostgreSQL, Redis y Qdrant si estan montados como volumenes de Docker.

## 5. Crear base de datos manualmente

Si el contenedor de PostgreSQL ya esta levantado pero la base no existe, entrar al contenedor:

```bash
cd /home/desarrollo/opencode-chat/docker
docker compose exec postgres psql -U opencode_user
```

Crear base:

```sql
CREATE DATABASE opencode_chat;
```

Conectarse a la base:

```sql
\c opencode_chat
```

Tambien se puede entrar directo asi:

```bash
cd /home/desarrollo/opencode-chat/docker
docker compose exec postgres psql -U opencode_user -d opencode_chat
```

## 6. Tablas principales

Tablas principales de la aplicacion:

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

Descripcion general:

| Tabla | Proposito |
|---|---|
| companies | Empresas/tenants del sistema |
| roles | Roles globales como SUPER_ADMIN, COMPANY_ADMIN, USER, MONITOR |
| permissions | Permisos granulares del sistema |
| role_permissions | Relacion muchos-a-muchos entre roles y permisos |
| users | Usuarios de la aplicacion |
| conversations | Conversaciones de chat |
| messages | Mensajes de cada conversacion |
| ai_settings | Configuracion IA por empresa |

## 7. Esquema SQL base recomendado

> Nota: este esquema es una guia base para documentacion y despliegue. Antes de usarlo en produccion, conviene compararlo con las entidades reales del backend reconstruido.

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS companies (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name varchar(255) NOT NULL,
  slug varchar(120) NOT NULL UNIQUE,
  business_name varchar(255),
  commercial_name varchar(255),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS roles (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name varchar(80) NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS permissions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name varchar(120) NOT NULL UNIQUE,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id uuid NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id uuid NOT NULL REFERENCES companies(id),
  role_id uuid NOT NULL REFERENCES roles(id),
  role varchar(80) NOT NULL,
  name varchar(255) NOT NULL,
  email varchar(255) NOT NULL UNIQUE,
  password_hash text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  two_factor_enabled boolean NOT NULL DEFAULT false,
  two_factor_secret text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES users(id),
  company_id uuid NOT NULL REFERENCES companies(id),
  title varchar(255),
  user_deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role varchar(40) NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_settings (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id uuid NOT NULL UNIQUE REFERENCES companies(id) ON DELETE CASCADE,
  model varchar(255) NOT NULL DEFAULT 'opencode/deepseek-v4-flash-free',
  temperature numeric(4,2) DEFAULT 0.20,
  max_tokens integer DEFAULT 4096,
  system_prompt text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

## 8. Roles y permisos iniciales

Roles esperados:

```text
SUPER_ADMIN
COMPANY_ADMIN
USER
MONITOR
MONITOR_GLOBAL
VIEW_ONLY
```

Permisos clave:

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

Insercion base:

```sql
INSERT INTO permissions (name, description) VALUES
  ('admin.access', 'Acceso al panel administrativo'),
  ('users.manage', 'Gestion de usuarios'),
  ('companies.manage', 'Gestion de empresas'),
  ('roles.manage', 'Gestion de roles'),
  ('ai_settings.manage', 'Gestion de configuracion IA'),
  ('chat.use', 'Uso de chat'),
  ('chat.rename_own', 'Renombrar chats propios'),
  ('chat.delete_own', 'Borrar chats propios'),
  ('monitoring.view', 'Ver monitoreo'),
  ('monitoring.export', 'Exportar reportes de monitoreo'),
  ('monitoring.view_all', 'Ver monitoreo global')
ON CONFLICT (name) DO NOTHING;

INSERT INTO roles (name, description) VALUES
  ('SUPER_ADMIN', 'Administrador global'),
  ('COMPANY_ADMIN', 'Administrador de empresa'),
  ('USER', 'Usuario de chat'),
  ('MONITOR', 'Monitor de empresa'),
  ('MONITOR_GLOBAL', 'Monitor global'),
  ('VIEW_ONLY', 'Solo lectura')
ON CONFLICT DO NOTHING;
```

Asignacion conceptual de permisos:

```text
SUPER_ADMIN:
- admin.access
- users.manage
- companies.manage
- roles.manage
- ai_settings.manage
- chat.use
- chat.rename_own
- chat.delete_own
- monitoring.view
- monitoring.export
- monitoring.view_all

COMPANY_ADMIN:
- admin.access
- users.manage
- ai_settings.manage
- chat.use
- chat.rename_own
- chat.delete_own
- monitoring.view
- monitoring.export

USER:
- chat.use
- chat.rename_own
- chat.delete_own

MONITOR:
- monitoring.view

MONITOR_GLOBAL:
- monitoring.view
- monitoring.export
- monitoring.view_all

VIEW_ONLY:
- monitoring.view
```

## 9. Reglas importantes de permisos

```text
USER:
- Solo usa chat si tiene chat.use.
- No ve monitoreo.
- No ve admin.

MONITOR:
- Ve monitoreo solo de su empresa.
- No escribe chats.
- No ve conversaciones administrativas.

MONITOR_GLOBAL:
- Ve monitoreo de todas las empresas por monitoring.view_all.
- Usa una empresa base real.
- No debe existir empresa llamada Todo.
- No ve conversaciones administrativas.

COMPANY_ADMIN:
- Administra su empresa.
- Ve admin y monitoreo de su empresa.
- No debe ver conversaciones del SUPER_ADMIN ni de otros admins en monitoreo.

SUPER_ADMIN:
- Ve todo.
- Administra todo.
- Puede ver conversaciones administrativas.
```

Para detectar usuarios administrativos se debe usar `roles.name` por `users.role_id`, no el campo viejo `users.role`.

Consulta recomendada:

```sql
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
```

Filtro correcto para ocultar chats administrativos a monitores y no-superadmin:

```sql
INNER JOIN roles role_def ON role_def.id = users.role_id
WHERE role_def.name NOT IN ('SUPER_ADMIN', 'COMPANY_ADMIN')
```

## 10. Crear empresa base y admin inicial

Ejemplo de empresa base:

```sql
INSERT INTO companies (name, slug, business_name, commercial_name, active)
VALUES ('CDS', 'cds', 'CDS', 'CDS', true)
ON CONFLICT (slug) DO NOTHING;
```

El admin inicial conocido del entorno actual es:

```text
admin@local.com
Admin123456
```

> Nota: en produccion se debe cambiar esta contraseña y activar 2FA.

## 11. Levantar backend

Instalar dependencias:

```bash
cd /home/desarrollo/opencode-chat/backend
npm install
```

Compilar:

```bash
cd /home/desarrollo/opencode-chat/backend
rm -rf dist
npm run build
```

Modo desarrollo:

```bash
npm run start:dev
```

Reinicio fuerte backend:

```bash
cd /home/desarrollo/opencode-chat/backend
pkill -f "nest start" || true
pkill -f "npm run start:dev" || true
pkill -f "node.*dist/main" || true
rm -rf dist
npm run build
npm run start:dev
```

Validacion esperada:

```text
[NestApplication] Nest application successfully started
```

## 12. Levantar frontend

Instalar dependencias:

```bash
cd /home/desarrollo/opencode-chat/frontend
npm install
```

Compilar:

```bash
cd /home/desarrollo/opencode-chat/frontend
npm run build
```

Modo desarrollo:

```bash
npm run dev -- -p 3001
```

Reinicio fuerte frontend:

```bash
cd /home/desarrollo/opencode-chat/frontend
pkill -f "next dev" || true
rm -rf .next
npm run dev -- -p 3001
```

Frontend disponible en:

```text
http://localhost:3001
```

Backend disponible en:

```text
http://localhost:3002
```

## 13. OpenCode y MarkItDown

OpenCode usado por el backend:

```bash
opencode --version
# 1.17.9
```

Comando usado para IA:

```bash
opencode run -m 'opencode/deepseek-v4-flash-free' 'prompt'
```

MarkItDown:

```bash
/home/desarrollo/opencode-chat/backend/.venv-markitdown/bin/markitdown
```

Se usa para convertir documentos:

```text
PDF
DOCX
PPTX
XLSX
```

MD y TXT se leen directo.

## 14. Carpetas de documentos

Ruta base:

```bash
/home/desarrollo/opencode-chat/docs
```

Cada empresa tiene su carpeta:

```bash
/home/desarrollo/opencode-chat/docs/<company_slug>
```

Temporales:

```bash
/home/desarrollo/opencode-chat/docs/tempos
```

Ejemplos:

```bash
/home/desarrollo/opencode-chat/docs/cds
/home/desarrollo/opencode-chat/docs/a1slime
/home/desarrollo/opencode-chat/docs/prime
/home/desarrollo/opencode-chat/docs/flamingos
```

## 15. Validacion despues del deploy

Backend:

```bash
cd /home/desarrollo/opencode-chat/backend
npm run build
npm run start:dev
```

Frontend:

```bash
cd /home/desarrollo/opencode-chat/frontend
npm run build
npm run dev -- -p 3001
```

Docker:

```bash
cd /home/desarrollo/opencode-chat/docker
docker compose ps
```

Base de datos:

```bash
cd /home/desarrollo/opencode-chat/docker
docker compose exec postgres psql -U opencode_user -d opencode_chat -c "\dt"
```

Roles reales:

```bash
cd /home/desarrollo/opencode-chat/docker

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

## 16. Recomendaciones antes de subir a Git

No subir estos archivos o carpetas:

```text
backend/.env
frontend/.env
node_modules/
backend/dist/
frontend/.next/
*.log
```

Ejemplo `.gitignore`:

```gitignore
# dependencies
node_modules/

# env
.env
.env.local
.env.*.local

# build
backend/dist/
frontend/.next/
frontend/out/

# logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# OS/editor
.DS_Store
.vscode/
.idea/
```

Crear `.env.example` para backend:

```env
PORT=3002
DB_HOST=localhost
DB_PORT=5434
DB_USERNAME=opencode_user
DB_PASSWORD=change_me
DB_NAME=opencode_chat
REDIS_URL=redis://localhost:6379
QDRANT_URL=http://localhost:6333
JWT_SECRET=change_me
JWT_EXPIRES_IN=8h
```

## 17. Estado validado al 2026-07-03

Validado:

```text
Backend compila.
Nest arranca correctamente.
Rutas admin y monitoring se registran.
Frontend compila con Next.js 16.2.9.
Chat/Admin/Monitoreo ya estan separados correctamente.
Usuario normal no ve Admin ni Monitoreo sin permisos.
Admin en Chat ve sus chats propios y Nuevo chat.
Monitoreo conserva visor supervisor.
Scroll interno del visor de monitoreo corregido.
```

Pendientes recomendados:

```text
Cambiar etiqueta Empresa a Empresa base al crear usuario.
Agregar nota para MONITOR_GLOBAL.
Implementar Exportar reporte con monitoring.export.
Normalizar roles duplicados en BD.
Revisar schema real contra este documento antes de usar SQL en produccion.
```
