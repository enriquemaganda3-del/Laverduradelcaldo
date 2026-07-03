# Handoff completo - Proyecto Lumora / OpenCode Chat

Fecha de corte: 2026-07-03  
Proyecto: `/home/desarrollo/opencode-chat`

Este documento resume el estado completo de la conversacion para continuar en un chat nuevo sin perder contexto. Esta escrito como guia operativa para retomar el desarrollo exactamente desde donde quedo.

---

## 1. Objetivo general

Se esta construyendo una aplicacion interna tipo ChatGPT empresarial, privada, con login propio, multitenancy por empresa, chat con IA usando OpenCode, contexto documental por empresa, panel administrativo, gestion de usuarios/empresas/documentos/configuracion IA, monitoreo tipo supervisor y permisos granulares.

Nombre visual del producto: **Lumora**.

---

## 2. Rutas principales

Raiz del proyecto:

```bash
/home/desarrollo/opencode-chat
```

Estructura:

```text
/home/desarrollo/opencode-chat
├── backend
├── frontend
├── docker
└── docs
```

Rutas importantes:

```bash
/home/desarrollo/opencode-chat/docker/docker-compose.yml
/home/desarrollo/opencode-chat/backend
/home/desarrollo/opencode-chat/frontend
/home/desarrollo/opencode-chat/docs/<company>
/home/desarrollo/opencode-chat/docs/tempos
```

---

## 3. Puertos y servicios

Infra Docker:

- Qdrant: `6333`
- Redis: `6379`
- Postgres app: host `5434` -> container `5432`
- DB: `opencode_chat`
- Usuario DB: `opencode_user`

Puertos app:

- Backend NestJS: `3002`
- Frontend Next.js: `3001`

Otros servicios existentes en maquina:

- medsupply: `3000`
- SQL Server: `1433`
- Postgres host: `5432`
- Portainer: `8000/9443`

---

## 4. Comandos base

Infra:

```bash
cd ~/opencode-chat/docker
docker compose up -d
```

Backend:

```bash
cd ~/opencode-chat/backend
npm run start:dev
```

Frontend:

```bash
cd ~/opencode-chat/frontend
npm run dev -- -p 3001
```

Build backend:

```bash
cd ~/opencode-chat/backend
rm -rf dist
npm run build
```

Build frontend:

```bash
cd ~/opencode-chat/frontend
npm run build
```

Reinicio fuerte backend:

```bash
cd ~/opencode-chat/backend
pkill -f "nest start" || true
pkill -f "npm run start:dev" || true
pkill -f "node.*dist/main" || true
rm -rf dist
npm run build
npm run start:dev
```

Reinicio fuerte frontend:

```bash
cd ~/opencode-chat/frontend
pkill -f "next dev" || true
rm -rf .next
npm run dev -- -p 3001
```

---

## 5. Credenciales importantes

Admin principal:

```text
admin@local.com
Admin123456
```

Si el admin tiene 2FA activo, requiere OTP.

---

## 6. Backend

Framework: NestJS  
Ruta: `/home/desarrollo/opencode-chat/backend`

`.env` esperado:

```text
PORT=3002
DB localhost 5434
Redis URL
Qdrant URL
JWT_SECRET
JWT_EXPIRES_IN=8h
```

Permisos recomendados:

```bash
chmod 600 .env
```

OpenCode:

```bash
opencode --version
# 1.17.9
```

Comando usado por el servicio:

```bash
opencode run -m 'opencode/deepseek-v4-flash-free' 'prompt'
```

MarkItDown:

```bash
/home/desarrollo/opencode-chat/backend/.venv-markitdown/bin/markitdown
```

Se usa para convertir PDF, DOCX, PPTX y XLSX. MD/TXT se leen directo.

---

## 7. Base de datos

Tablas principales:

- `companies`
- `roles`
- `permissions`
- `role_permissions`
- `users`
- `conversations`
- `messages`
- `ai_settings`

Empresas conocidas:

- `cds`
- `a1slime`
- `prime`
- `cdd`
- `flamingos`
- `Empresa Demo` / demo inactiva

`users.company_id` es obligatorio:

```text
company_id | NO | uuid
role_id    | NO | uuid
role       | NO | varchar
```

Por eso `MONITOR_GLOBAL` tiene empresa base real. No se crea una empresa llamada `Todo`.

---

## 8. Roles y permisos

Roles:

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

Regla final:

```text
USER:
- Chat normal si tiene chat.use.
- No ve monitoreo ni admin.

MONITOR:
- Ve monitoreo solo de su empresa.
- Solo lectura.
- No chat normal si no tiene chat.use.
- No ve conversaciones administrativas.

MONITOR_GLOBAL:
- Ve monitoreo global.
- Puede filtrar todas o una empresa.
- Solo lectura.
- No chat normal si no tiene chat.use.
- No ve conversaciones administrativas.

COMPANY_ADMIN:
- Administra su empresa.
- Ve admin y monitoreo de su empresa.
- No ve conversaciones del SUPER_ADMIN ni de otros admins en monitoreo.

SUPER_ADMIN:
- Ve todo.
- Administra todo.
- Puede ver conversaciones administrativas.
```

Permisos de monitoreo agregados:

```text
monitoring.view      -> ver Monitoreo
monitoring.export    -> exportar reportes, pendiente implementar
monitoring.view_all  -> ver todas las empresas en Monitoreo
```

Asignacion conceptual:

```text
SUPER_ADMIN: monitoring.view, monitoring.export, monitoring.view_all, admin completo
COMPANY_ADMIN: monitoring.view, monitoring.export, admin.access, users.manage, ai_settings.manage, chat.*
MONITOR: monitoring.view
MONITOR_GLOBAL: monitoring.view, monitoring.export, monitoring.view_all
VIEW_ONLY: monitoring.view
USER: chat.use, chat.rename_own, chat.delete_own
```

Nota: en BD hay roles duplicados `COMPANY_ADMIN` y `USER`. Funciona, pero despues conviene normalizar.

---

## 9. Frontend

Framework: Next.js App Router + TypeScript + Tailwind  
Ruta: `/home/desarrollo/opencode-chat/frontend`

Archivos principales:

```bash
src/app/page.tsx
src/lib/api.ts
```

API URL:

```ts
API_URL = "http://localhost:3002"
```

Vista activa:

```ts
activeView: "chat" | "monitor" | "admin"
```

Variables de permisos esperadas:

```ts
const hasAdminAccess = Boolean(user?.permissions?.includes("admin.access"));
const hasChatAccess = Boolean(user?.permissions?.includes("chat.use"));
const canRenameOwnChat = Boolean(user?.permissions?.includes("chat.rename_own"));
const canDeleteOwnChat = Boolean(user?.permissions?.includes("chat.delete_own"));
const hasMonitoringAccess = Boolean(user?.permissions?.includes("monitoring.view"));
const canViewAllMonitoring = Boolean(
  user?.role === "SUPER_ADMIN" || user?.permissions?.includes("monitoring.view_all"),
);
const canExportMonitoring = Boolean(user?.permissions?.includes("monitoring.export"));
```

Reglas visuales:

```text
Chat normal: solo hasChatAccess
Monitoreo: solo hasMonitoringAccess
Admin: solo hasAdminAccess
Todas las empresas: solo canViewAllMonitoring
Exportar: pendiente, usar canExportMonitoring
```

---

## 10. Diseno visual Lumora

Implementado:

- Modo claro/oscuro.
- Idioma ES/EN.
- Sidebar/rail lateral.
- Logo `L`.
- Icono chat.
- Icono monitoreo con cuadritos.
- Icono admin con escudo.
- Boton idioma.
- Boton tema.
- Logout abajo.
- Sidebar colapsable.
- Panel admin oscuro/claro.
- Modales estilizados.
- Chat con diseno Lumora.

---

## 11. Chat normal

Usuarios con `chat.use` pueden crear chat, escribir mensajes y ver sus conversaciones.

Renombrar requiere:

```text
chat.rename_own
```

Borrar requiere:

```text
chat.delete_own
```

Borrado de chat normal:

- No elimina fisicamente de BD.
- Usa soft-delete por usuario con `user_deleted_at`.
- Texto user-facing simple, sin mencionar BD.

Reglas UX pedidas:

```text
El boton debe decir Borrar, no Ocultar.
No mencionar DB al usuario.
```

---

## 12. Panel Admin

Acceso con `admin.access`.

Funciones trabajadas:

- Empresas.
- Usuarios.
- Documentos.
- Documentos eliminados/restauracion.
- Configuracion IA por empresa.
- Crear usuarios.
- Editar usuarios.
- Activar/desactivar usuarios.
- Reset password.
- Activar/desactivar 2FA.
- Renombrar conversaciones administrativas.
- Borrar conversaciones del panel admin solo oculta localmente para el admin.

Reglas:

```text
Renombrar conversacion administrativa persiste en BD.
Borrar conversacion administrativa no borra BD; solo oculta en localStorage/vista admin.
Texto de borrar admin: Este chat se quitara de tu vista.
```

---

## 13. Crear usuario

Formulario actual debe permitir roles:

```text
USER
MONITOR
MONITOR_GLOBAL
COMPANY_ADMIN
SUPER_ADMIN solo si el usuario actual es SUPER_ADMIN
```

Importante:

```text
No poner empresa Todo en crear usuario.
MONITOR_GLOBAL usa empresa base real.
El alcance global lo da monitoring.view_all.
```

Pendiente UX:

```text
Cambiar etiqueta Empresa a Empresa base.
Agregar nota para MONITOR_GLOBAL: La empresa base solo identifica al usuario. Este rol puede ver monitoreo de todas las empresas.
```

---

## 14. Monitoreo - estado final

Monitoreo tiene:

- Dashboard de metricas.
- Filtros arriba: empresa, periodo, actualizar.
- `Todas las empresas` para `SUPER_ADMIN` y `MONITOR_GLOBAL`.
- Empresas individuales visibles para `MONITOR_GLOBAL`.
- Panel tipo supervisor arriba del dashboard.
- Usuarios y chats por usuario.
- Boton `<` / `>` por usuario para mostrar/ocultar conversaciones.
- Conversacion en solo lectura.
- Banner inferior:

```text
Estas viendo la conversacion de otro usuario. No puedes escribir en este modo.
```

Estructura del visor supervisor:

```text
Izquierda:
- Empresa
- Buscar usuario
- Usuarios
  - Usuario
    - chats

Derecha:
- Conversacion abierta
- Solo lectura
- Mensajes
- Banner inferior de solo lectura
```

Estado visual final confirmado:

```text
MONITOR_GLOBAL ya no ve Administrador.
```

---

## 15. Endpoints de monitoreo

En `admin.controller.ts`:

```ts
@Get('monitoring')
getMonitoringStats(...)
```

Protegido con:

```text
monitoring.view
```

Endpoint agregado:

```ts
@Get('monitoring/users')
listMonitoringUsers(...)
```

Protegido con:

```text
monitoring.view
```

Endpoint para abrir conversaciones:

```ts
@Get('conversations/:conversationId/messages')
getAdminConversationMessages(...)
```

Permite:

```text
admin.access o monitoring.view
```

El servicio decide alcance real.

---

## 16. API frontend de monitoreo

En `src/lib/api.ts`:

```ts
export type AdminMonitoringStats = {
  totals: {
    total_companies: number;
    active_companies: number;
    total_users: number;
    active_users: number;
    inactive_users: number;
    total_conversations: number;
    total_messages: number;
    user_messages: number;
    assistant_messages: number;
  };
  filter_companies: Array<{ id: string; name: string; slug: string }>;
  usage_by_company: Array<{
    id: string;
    name: string;
    slug: string;
    conversation_count: number;
    message_count: number;
    user_count: number;
  }>;
  top_users: Array<any>;
  recent_conversations: Array<any>;
  top_questions: Array<any>;
};
```

Tipo agregado:

```ts
export type AdminMonitoringUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  company_name: string;
  company_slug: string;
  recent_conversations: Array<{
    id: string;
    title: string | null;
    updated_at: string;
    message_count: number;
  }>;
};
```

Funciones:

```ts
getAdminMonitoringStats(token, filters?)
listAdminMonitoringUsers(token, filters?)
listAdminConversationMessages(token, conversationId)
renameAdminConversation(token, conversationId, title)
```

---

## 17. Seguridad de conversaciones administrativas

Regla final pedida:

```text
Nadie debe poder ver ni administrar conversaciones de usuarios administrativos.
Solo SUPER_ADMIN puede ver chats administrativos.
```

Usuarios administrativos son aquellos cuyo rol real sea:

```text
SUPER_ADMIN
COMPANY_ADMIN
```

Problema detectado:

El campo viejo `users.role` puede estar desfasado.

Ejemplo real:

```text
Administrador | admin@local.com | old_role_field=admin | real_role=SUPER_ADMIN | company_slug=cds
```

Por eso se debe usar `roles.name` via `users.role_id`, no `users.role`.

Consulta correcta:

```sql
INNER JOIN roles role_def ON role_def.id = users.role_id
```

Filtro correcto para monitores/no superadmin:

```sql
role_def.name NOT IN ('SUPER_ADMIN', 'COMPANY_ADMIN')
```

Confirmado visualmente al final:

```text
MONITOR_GLOBAL ya no ve Administrador.
```

---

## 18. Incidente y reparacion de `admin.service.ts`

Hubo un incidente: un parche metio codigo incorrecto dentro de `getCurrentUserCompanySlug()` y rompio `admin.service.ts`.

Errores vistos:

```text
listCompanies does not exist
getMonitoringStats does not exist
conversation is not defined
await expressions only allowed within async functions
```

Se busco recuperacion:

- Git: no existe.
- Backups: estaban rotos.
- VS Code history: no tenia version completa.
- `dist` y sourcemap: tambien contenian roto.

Se reconstruyo manualmente `admin.service.ts` agregando metodos faltantes:

- `listCompanies`
- `createCompany`
- `listUsers`
- `enableUserTwoFactor`
- `disableUserTwoFactor`
- `walkDocuments`
- `listCompanyDocuments`
- `uploadCompanyDocument`
- `deleteCompanyDocument`
- `listCompanyDeletedDocuments`
- `restoreCompanyDocument`
- `listMonitoringUsers`
- `getMonitoringStats`
- `updateConversationTitleForAdmin`
- `getConversationMessagesForAdmin`

Correccion 2FA:

```ts
createOtpauthUrl(target.email, 'Lumora', secret)
```

Correccion `safeRelativePath` para evitar regex roto:

```ts
private safeRelativePath(relativePath: string): string {
  const cleanPath = String(relativePath || '')
    .split('\\\\')
    .join('/')
    .replace(/^\/+/, '');

  if (!cleanPath || cleanPath.includes('..')) {
    throw new BadRequestException('Ruta invalida');
  }

  return cleanPath;
}
```

El backend compilo despues de esta reparacion, pero se recomienda validar funcionalmente todo el Admin.

---

## 19. Advertencia importante

`admin.service.ts` fue reconstruido manualmente. Aunque compilo, hay que probar:

- Crear empresa.
- Editar empresa.
- Activar/desactivar empresa.
- Crear usuario.
- Editar usuario.
- Activar/desactivar usuario.
- Reset password.
- Activar/desactivar 2FA.
- Listar documentos.
- Subir documento.
- Eliminar documento.
- Restaurar documento.
- Listar AI settings.
- Actualizar AI settings.
- Monitoreo.
- Abrir conversaciones solo lectura.
- Renombrar conversacion admin.

No asumir que todo esta perfecto solo porque compila.

---

## 20. Bugs corregidos frontend

### React keys duplicadas

Error:

```text
Encountered two children with the same key
```

Solucion:

```tsx
key={`${conversation.conversation_id}-${index}`}
```

### Columna Rol confusa

Antes:

```text
Rol -> 6x / 4x
```

Ahora:

```text
Veces -> 6 veces / 4 veces
```

### Variables viejas corregidas

- `monitorUsageByCompany` -> `monitorRealUsageByCompany`
- `company.total` -> `company.message_count || company.conversation_count`
- `monitorTopQuestions` -> `monitorTopQuestionsReal`
- `conversation.id` -> `conversation.conversation_id`
- `conversation.updated_at` -> `conversation.last_asked_at`

---

## 21. Metricas de monitoreo

Dashboard muestra:

- Empresas
- Usuarios
- Usuarios activos
- Conversaciones
- Mensajes
- Uso por empresa
- Estado usuarios
- Usuarios mas activos
- Chats recientes
- Preguntas / chats mas recientes

Variables esperadas:

```ts
const monitorTotalCompanies = monitoringStats?.totals.total_companies ?? 0;
const monitorActiveCompanies = monitoringStats?.totals.active_companies ?? 0;
const monitorTotalUsers = monitoringStats?.totals.total_users ?? 0;
const monitorActiveUsers = monitoringStats?.totals.active_users ?? 0;
const monitorInactiveUsers = monitoringStats?.totals.inactive_users ?? 0;
const monitorTotalConversations = monitoringStats?.totals.total_conversations ?? 0;
const monitorTotalMessages = monitoringStats?.totals.total_messages ?? 0;
const monitorUserMessages = monitoringStats?.totals.user_messages ?? 0;
const monitorAssistantMessages = monitoringStats?.totals.assistant_messages ?? 0;
```

---

## 22. Problemas comunes

Backend `ENOTEMPTY dist`:

```bash
cd ~/opencode-chat/backend
pkill -f "nest start" || true
pkill -f "npm run start:dev" || true
pkill -f "node.*dist/main" || true
rm -rf dist
npm run build
```

Frontend cache:

```bash
cd ~/opencode-chat/frontend
pkill -f "next dev" || true
rm -rf .next
npm run dev -- -p 3001
```

Redis ECONNREFUSED:

```bash
cd ~/opencode-chat/docker
docker compose up -d
```

---

## 23. Pendientes inmediatos

1. Validar funcionalmente `admin.service.ts` reconstruido.
2. Mejorar scroll fijo del visor supervisor:
   - panel izquierdo con scroll interno.
   - panel derecho con scroll interno.
   - dashboard abajo sin afectar lectura del chat.
3. Mejorar boton expandir/contraer chats por usuario:
   - cambiar `<` / `>` por `▾` / `▸` o similar.
4. Implementar Exportar reporte:
   - visible solo con `monitoring.export`.
   - endpoint protegido con `monitoring.export`.
   - CSV primero, PDF despues.
5. Cambiar etiqueta `Empresa` a `Empresa base` en crear usuario.
6. Normalizar roles duplicados en BD.

---

## 24. Reglas UX importantes

- Boton debe decir **Borrar**, no **Ocultar**.
- No mencionar BD en textos al usuario.
- Renombrar conversacion persiste en BD.
- Borrar conversacion admin solo quita de vista.
- Borrar conversacion usuario normal es soft-delete.
- En crear usuario no poner empresa `Todo`.
- Alcance global viene por rol/permiso, no por empresa.
- Nadie excepto SUPER_ADMIN debe ver chats administrativos.
- Monitoreo debe parecer visor supervisor, no solo dashboard.
- Perfiles de monitoreo no deben crear chat ni escribir.
- Chats abiertos desde monitoreo son solo lectura.

---

## 25. Estado visual final confirmado

Ultima captura confirmada:

- MONITOR_GLOBAL entra a Monitoreo.
- Ya no aparece `Administrador`.
- Aparecen usuarios normales:
  - Usuario OTP Test
  - prueba
  - Usuario Editado API
- Selector de empresa tiene:
  - Todas las empresas
  - CDS
  - flamingos
  - prime
- Vista derecha muestra conversacion solo lectura.
- Banner inferior de solo lectura visible.

Usuario confirmo:

```text
bien ya no se ven los del admin
```

---

## 26. Proximo paso recomendado para chat nuevo

Arrancar el chat nuevo con:

```text
Ya tenemos el MD de handoff. Quiero continuar desde el estado final.
Primero validemos admin.service.ts reconstruido y luego ajustemos el visor de monitoreo para que panel izquierdo y derecho tengan scroll interno fijo.
```

Primeros comandos recomendados:

```bash
cd ~/opencode-chat/backend
npm run build

cd ~/opencode-chat/frontend
npm run build
```

Consulta para revisar roles reales:

```bash
cd ~/opencode-chat/docker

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

---

## 27. Resumen corto para pegar en un chat nuevo

```text
Proyecto en /home/desarrollo/opencode-chat. Backend NestJS puerto 3002, frontend Next puerto 3001, Docker Postgres en 5434, Redis, Qdrant. App Lumora tipo ChatGPT empresarial con login, multitenancy, docs por empresa y panel admin.

Roles: SUPER_ADMIN, COMPANY_ADMIN, USER, MONITOR, MONITOR_GLOBAL, VIEW_ONLY.
Permisos clave: admin.access, chat.use, chat.rename_own, chat.delete_own, monitoring.view, monitoring.export, monitoring.view_all.
MONITOR_GLOBAL usa empresa base real, no empresa Todo; ve todas por monitoring.view_all.

Monitoreo ya tiene dashboard y visor supervisor: empresa, buscar usuario, usuarios, chats por usuario, conversacion solo lectura. MONITOR_GLOBAL ya no ve chats del Administrador. Solo SUPER_ADMIN puede ver usuarios/chats administrativos. Para filtrar admin se debe usar roles.name por users.role_id, no users.role viejo.

Backend admin.service.ts fue reconstruido manualmente tras romperse; compila pero hay que validar funcionalidades admin/documentos/usuarios/ai_settings. safeRelativePath quedo usando split('\\\\').join('/') para evitar regex roto. createOtpauthUrl usa createOtpauthUrl(target.email, 'Lumora', secret).

Pendientes: mejorar scroll fijo del visor supervisor, hacer mas claro boton expandir/contraer chats, exportar reporte con monitoring.export, cambiar etiqueta Empresa a Empresa base en crear usuario, validar todo admin.service.ts reconstruido.
```
