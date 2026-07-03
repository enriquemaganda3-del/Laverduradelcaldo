INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'SUPER_ADMIN'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.key IN (
  'admin.access',
  'users.manage',
  'ai_settings.manage',
  'chat.use',
  'chat.rename_own',
  'chat.delete_own'
)
WHERE r.name = 'COMPANY_ADMIN'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.key IN (
  'chat.use',
  'chat.rename_own',
  'chat.delete_own'
)
WHERE r.name = 'USER'
ON CONFLICT DO NOTHING;
