CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(180) NOT NULL,
  business_name VARCHAR(220) NULL,
  commercial_name VARCHAR(220) NULL,
  slug VARCHAR(80) NOT NULL UNIQUE,
  docs_path VARCHAR(255) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  deleted_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO companies (
  name,
  business_name,
  commercial_name,
  slug,
  docs_path
)
VALUES (
  'CDS',
  'CDS',
  'CDS',
  'cds',
  'cds'
)
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NULL REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  description TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, name)
);

CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(120) NOT NULL UNIQUE,
  description TEXT NULL
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY(role_id, permission_id)
);

INSERT INTO permissions (key, description)
VALUES
  ('admin.access', 'Acceso al panel de administrador'),
  ('companies.manage', 'Crear y administrar empresas o marcas'),
  ('users.manage', 'Crear y administrar usuarios'),
  ('roles.manage', 'Administrar roles y permisos'),
  ('ai_settings.manage', 'Cambiar modelo y personalidad de la IA'),
  ('chat.use', 'Usar el chat'),
  ('chat.rename_own', 'Renombrar chats propios'),
  ('chat.delete_own', 'Borrar chats propios de la vista')
ON CONFLICT (key) DO NOTHING;

INSERT INTO roles (company_id, name, description)
VALUES
  (NULL, 'SUPER_ADMIN', 'Administrador general del sistema'),
  ((SELECT id FROM companies WHERE slug = 'cds'), 'COMPANY_ADMIN', 'Administrador de la empresa'),
  ((SELECT id FROM companies WHERE slug = 'cds'), 'USER', 'Usuario normal del chat')
ON CONFLICT (company_id, name) DO NOTHING;

ALTER TABLE users
ADD COLUMN IF NOT EXISTS company_id UUID NULL REFERENCES companies(id);

ALTER TABLE users
ADD COLUMN IF NOT EXISTS role_id UUID NULL REFERENCES roles(id);

ALTER TABLE users
ADD COLUMN IF NOT EXISTS name VARCHAR(180) NULL;

ALTER TABLE users
ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE users
SET company_id = (SELECT id FROM companies WHERE slug = 'cds')
WHERE company_id IS NULL;

UPDATE users
SET role_id = (SELECT id FROM roles WHERE name = 'SUPER_ADMIN' AND company_id IS NULL)
WHERE role_id IS NULL;

UPDATE users
SET name = email
WHERE name IS NULL;

ALTER TABLE users
ALTER COLUMN company_id SET NOT NULL;

ALTER TABLE users
ALTER COLUMN role_id SET NOT NULL;

ALTER TABLE conversations
ADD COLUMN IF NOT EXISTS company_id UUID NULL REFERENCES companies(id);

UPDATE conversations c
SET company_id = u.company_id
FROM users u
WHERE c.user_id = u.id
  AND c.company_id IS NULL;

ALTER TABLE conversations
ALTER COLUMN company_id SET NOT NULL;

CREATE TABLE IF NOT EXISTS ai_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  default_model VARCHAR(160) NOT NULL DEFAULT 'opencode/big-pickle',
  assistant_name VARCHAR(120) NOT NULL DEFAULT 'Asistente interno',
  assistant_role TEXT NOT NULL DEFAULT 'Eres un asistente interno de la empresa. Ayuda al usuario de forma clara, amable, profesional y paso a paso.',
  assistant_tone TEXT NOT NULL DEFAULT 'Amable, claro, paciente, profesional e interactivo.',
  assistant_rules TEXT NOT NULL DEFAULT 'Responde en español. Usa documentos internos cuando estén disponibles. No inventes información interna. Si no sabes algo, dilo claramente.',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id)
);

INSERT INTO ai_settings (company_id)
SELECT id FROM companies
ON CONFLICT (company_id) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_companies_slug_active
ON companies(slug, active);

CREATE INDEX IF NOT EXISTS idx_users_company_role
ON users(company_id, role_id, active);

CREATE INDEX IF NOT EXISTS idx_conversations_company_user_deleted
ON conversations(company_id, user_id, user_deleted_at, updated_at DESC);
