import { BadRequestException, ConflictException, Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { access, mkdir, rename, readdir, stat, writeFile } from 'fs/promises';
import { join } from 'path';
import { DatabaseService } from '../database/database.service';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcryptjs';
import { createOtpauthUrl, generateTotpSecret } from '../auth/totp.util';

export interface AdminCompany {
  id: string;
  name: string;
  business_name: string | null;
  commercial_name: string | null;
  slug: string;
  docs_path: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateCompanyInput {
  name: string;
  business_name?: string;
  commercial_name?: string;
  slug?: string;
}

@Injectable()
export class AdminService {
  private readonly docsRootPath = '/home/desarrollo/opencode-chat/docs';

  constructor(
    private readonly databaseService: DatabaseService,
    private readonly usersService: UsersService,
  ) {}

  private normalizeSlug(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);
  }


  private async createCompanyDocsStructure(slug: string) {
    const companyDocsPath = join(this.docsRootPath, slug);

    await mkdir(companyDocsPath, { recursive: true });
    await mkdir(join(companyDocsPath, 'pdf'), { recursive: true });
    await mkdir(join(companyDocsPath, 'txt'), { recursive: true });
    await mkdir(join(companyDocsPath, 'docx'), { recursive: true });
    await mkdir(join(companyDocsPath, 'xlsx'), { recursive: true });
    await mkdir(join(companyDocsPath, 'pptx'), { recursive: true });
  }


  private getArchiveSuffix(): string {
    return new Date()
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\..+/, '')
      .replace('T', '-');
  }

  private isSuperAdmin(currentUser?: any): boolean {
    return currentUser?.role === 'SUPER_ADMIN';
  }

  private getCurrentUserCompanySlug(currentUser?: any): string {
    const companySlug = String(currentUser?.company_slug || '').trim();

    if (!companySlug) {
      throw new ForbiddenException('Usuario sin empresa asignada');
    }

    return this.normalizeSlug(companySlug);
  }

  private requireCompanyAccess(companySlug: string, currentUser?: any): string {
    const requestedSlug = this.normalizeSlug(companySlug);

    if (!requestedSlug) {
      throw new BadRequestException('Empresa inválida');
    }

    if (!this.isSuperAdmin(currentUser)) {
      const currentCompanySlug = this.getCurrentUserCompanySlug(currentUser);

      if (requestedSlug !== currentCompanySlug) {
        throw new ForbiddenException('No tienes acceso a esta empresa');
      }
    }

    return requestedSlug;
  }

  private safeRelativePath(relativePath: string): string {
    const cleanPath = String(relativePath || '')
      .split('\\\\')
      .join('/')
      .replace(/^\/+/, '');

    if (!cleanPath || cleanPath.includes('..')) {
      throw new BadRequestException('Ruta inválida');
    }

    return cleanPath;
  }

  async listAiSettings(currentUser?: any) {
    if (!this.isSuperAdmin(currentUser)) {
      const companySlug = this.getCurrentUserCompanySlug(currentUser);

      return this.databaseService.query(
        `
        SELECT
          ai.id,
          ai.company_id,
          c.name AS company_name,
          c.slug AS company_slug,
          c.active AS company_active,
          ai.default_model,
          ai.assistant_name,
          ai.assistant_role,
          ai.assistant_tone,
          ai.assistant_rules,
          ai.created_at,
          ai.updated_at
        FROM ai_settings ai
        INNER JOIN companies c ON c.id = ai.company_id
        WHERE c.slug = $1
        ORDER BY c.name ASC
        `,
        [companySlug],
      );
    }

    return this.databaseService.query(
      `
      SELECT
        ai.id,
        ai.company_id,
        c.name AS company_name,
        c.slug AS company_slug,
        c.active AS company_active,
        ai.default_model,
        ai.assistant_name,
        ai.assistant_role,
        ai.assistant_tone,
        ai.assistant_rules,
        ai.created_at,
        ai.updated_at
      FROM ai_settings ai
      INNER JOIN companies c ON c.id = ai.company_id
      ORDER BY c.name ASC
      `,
    );
  }

  async updateAiSettings(
    companyId: string,
    input: {
      default_model?: string;
      assistant_name?: string;
      assistant_role?: string;
      assistant_tone?: string;
      assistant_rules?: string;
    },
    currentUser?: any,
  ) {
    const companyRows = await this.databaseService.query(
      `
      SELECT id, slug
      FROM companies
      WHERE id = $1
      LIMIT 1
      `,
      [companyId],
    );

    if (!companyRows[0]) {
      throw new NotFoundException('Empresa no encontrada');
    }

    if (!this.isSuperAdmin(currentUser)) {
      const currentCompanySlug = this.getCurrentUserCompanySlug(currentUser);

      if (companyRows[0].slug !== currentCompanySlug) {
        throw new ForbiddenException('No puedes administrar la IA de otra empresa');
      }
    }

    const defaultModel = input.default_model?.trim() || 'opencode/big-pickle';
    const assistantName = input.assistant_name?.trim() || 'Asistente interno';
    const assistantRole =
      input.assistant_role?.trim() ||
      'Eres un asistente interno de la empresa. Ayuda al usuario de forma clara, amable, profesional y paso a paso.';
    const assistantTone =
      input.assistant_tone?.trim() ||
      'Amable, claro, paciente, profesional e interactivo.';
    const assistantRules =
      input.assistant_rules?.trim() ||
      'Responde en español. Usa documentos internos cuando estén disponibles. No inventes información interna. Si no sabes algo, dilo claramente.';

    const rows = await this.databaseService.query(
      `
      INSERT INTO ai_settings (
        company_id,
        default_model,
        assistant_name,
        assistant_role,
        assistant_tone,
        assistant_rules
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (company_id)
      DO UPDATE SET
        default_model = EXCLUDED.default_model,
        assistant_name = EXCLUDED.assistant_name,
        assistant_role = EXCLUDED.assistant_role,
        assistant_tone = EXCLUDED.assistant_tone,
        assistant_rules = EXCLUDED.assistant_rules,
        updated_at = NOW()
      RETURNING
        id,
        company_id,
        default_model,
        assistant_name,
        assistant_role,
        assistant_tone,
        assistant_rules,
        created_at,
        updated_at
      `,
      [
        companyId,
        defaultModel,
        assistantName,
        assistantRole,
        assistantTone,
        assistantRules,
      ],
    );

    return rows[0];
  }

  async createUser(input: {
    name: string;
    email: string;
    password: string;
    companySlug: string;
    role: string;
  }) {
    return this.usersService.createUser(
      input.name,
      input.email,
      input.password,
      input.role,
      input.companySlug,
    );
  }

  async updateUser(
    userId: string,
    input: {
      name?: string;
      email?: string;
      companySlug?: string;
      role?: string;
    },
  ) {
    const currentRows = await this.databaseService.query(
      `
      SELECT id, name, email, company_id, role_id, role
      FROM users
      WHERE id = $1
      LIMIT 1
      `,
      [userId],
    );

    const current = currentRows[0];

    if (!current) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const name = input.name?.trim() || current.name;
    const email = input.email?.trim().toLowerCase() || current.email;
    const roleName = input.role?.trim() || current.role || 'USER';

    let companyId = current.company_id;

    if (input.companySlug) {
      const companyRows = await this.databaseService.query(
        `
        SELECT id
        FROM companies
        WHERE slug = $1
          AND active = TRUE
        LIMIT 1
        `,
        [input.companySlug.trim()],
      );

      if (!companyRows[0]) {
        throw new NotFoundException('Empresa activa no encontrada');
      }

      companyId = companyRows[0].id;
    }

    const roleRows = await this.databaseService.query(
      `
      SELECT id, name
      FROM roles
      WHERE name = $1
      LIMIT 1
      `,
      [roleName],
    );

    if (!roleRows[0]) {
      throw new NotFoundException('Rol no encontrado');
    }

    const duplicatedRows = await this.databaseService.query(
      `
      SELECT id
      FROM users
      WHERE email = $1
        AND id <> $2
      LIMIT 1
      `,
      [email, userId],
    );

    if (duplicatedRows[0]) {
      throw new ConflictException('Ya existe otro usuario con ese correo');
    }

    const rows = await this.databaseService.query(
      `
      UPDATE users
      SET
        name = $1,
        email = $2,
        company_id = $3,
        role_id = $4,
        role = $5,
        updated_at = NOW()
      WHERE id = $6
      RETURNING
        id,
        name,
        email,
        active,
        CASE WHEN active THEN 'active' ELSE 'inactive' END AS status,
        created_at,
        updated_at
      `,
      [name, email, companyId, roleRows[0].id, roleRows[0].name, userId],
    );

    return rows[0];
  }

  async resetUserPassword(userId: string, password: string) {
    const cleanPassword = password?.trim();

    if (!cleanPassword || cleanPassword.length < 8) {
      throw new ConflictException('La contraseña debe tener al menos 8 caracteres');
    }

    const passwordHash = await bcrypt.hash(cleanPassword, 10);

    const rows = await this.databaseService.query(
      `
      UPDATE users
      SET
        password_hash = $1,
        updated_at = NOW()
      WHERE id = $2
      RETURNING
        id,
        name,
        email,
        active,
        CASE WHEN active THEN 'active' ELSE 'inactive' END AS status,
        created_at,
        updated_at
      `,
      [passwordHash, userId],
    );

    if (!rows[0]) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return rows[0];
  }

  async deactivateUser(userId: string, currentUserId: string) {
    if (userId === currentUserId) {
      throw new BadRequestException('No puedes borrar tu propio usuario');
    }

    const rows = await this.databaseService.query(
      `
      UPDATE users
      SET
        active = FALSE,
        status = 'inactive',
        updated_at = NOW()
      WHERE id = $1
      RETURNING
        id,
        name,
        email,
        active,
        CASE WHEN active THEN 'active' ELSE 'inactive' END AS status,
        created_at,
        updated_at
      `,
      [userId],
    );

    if (!rows[0]) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return rows[0];
  }


  async activateUser(userId: string) {
    const rows = await this.databaseService.query(
      `
      UPDATE users
      SET
        active = TRUE,
        status = 'active',
        updated_at = NOW()
      WHERE id = $1
      RETURNING
        id,
        name,
        email,
        active,
        CASE WHEN active THEN 'active' ELSE 'inactive' END AS status,
        created_at,
        updated_at
      `,
      [userId],
    );

    if (!rows[0]) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return rows[0];
  }


  async updateCompany(
    companyId: string,
    input: Partial<CreateCompanyInput>,
  ): Promise<AdminCompany> {
    const currentRows = await this.databaseService.query<AdminCompany>(
      `
      SELECT
        id,
        name,
        business_name,
        commercial_name,
        slug,
        docs_path,
        active,
        created_at,
        updated_at
      FROM companies
      WHERE id = $1
      LIMIT 1
      `,
      [companyId],
    );

    const current = currentRows[0];

    if (!current) {
      throw new NotFoundException('Empresa no encontrada');
    }

    const name = input.name?.trim() || current.name;
    const businessName = input.business_name?.trim() || name;
    const commercialName = input.commercial_name?.trim() || name;
    const slug = this.normalizeSlug(input.slug || current.slug);

    if (!name || !slug) {
      throw new ConflictException('Nombre o slug inválido');
    }

    if (slug !== current.slug) {
      const duplicatedRows = await this.databaseService.query<{ id: string }>(
        `
        SELECT id
        FROM companies
        WHERE slug = $1
          AND id <> $2
        LIMIT 1
        `,
        [slug, companyId],
      );

      if (duplicatedRows[0]) {
        throw new ConflictException('Ya existe otra empresa con ese slug');
      }

      const oldDocsPath = join(this.docsRootPath, current.docs_path || current.slug);
      const newDocsPath = join(this.docsRootPath, slug);

      try {
        await access(newDocsPath);
        throw new ConflictException('Ya existe una carpeta con ese slug');
      } catch (err) {
        const error = err as { code?: string };

        if (error.code && error.code !== 'ENOENT') {
          throw err;
        }
      }

      try {
        await access(oldDocsPath);
        await rename(oldDocsPath, newDocsPath);
      } catch (err) {
        const error = err as { code?: string };

        if (!error.code || error.code !== 'ENOENT') {
          throw err;
        }

        await this.createCompanyDocsStructure(slug);
      }
    }

    await this.createCompanyDocsStructure(slug);

    const rows = await this.databaseService.query<AdminCompany>(
      `
      UPDATE companies
      SET
        name = $1,
        business_name = $2,
        commercial_name = $3,
        slug = $4,
        docs_path = $5,
        updated_at = NOW()
      WHERE id = $6
      RETURNING
        id,
        name,
        business_name,
        commercial_name,
        slug,
        docs_path,
        active,
        created_at,
        updated_at
      `,
      [name, businessName, commercialName, slug, slug, companyId],
    );

    return rows[0];
  }

  async activateCompany(companyId: string): Promise<AdminCompany> {
    const rows = await this.databaseService.query<AdminCompany>(
      `
      UPDATE companies
      SET
        active = TRUE,
        deleted_at = NULL,
        updated_at = NOW()
      WHERE id = $1
      RETURNING
        id,
        name,
        business_name,
        commercial_name,
        slug,
        docs_path,
        active,
        created_at,
        updated_at
      `,
      [companyId],
    );

    if (!rows[0]) {
      throw new NotFoundException('Empresa no encontrada');
    }

    await this.createCompanyDocsStructure(rows[0].docs_path || rows[0].slug);

    return rows[0];
  }

  async deactivateCompany(companyId: string): Promise<AdminCompany> {
    const companyRows = await this.databaseService.query<AdminCompany>(
      `
      SELECT
        id,
        name,
        business_name,
        commercial_name,
        slug,
        docs_path,
        active,
        created_at,
        updated_at
      FROM companies
      WHERE id = $1
      LIMIT 1
      `,
      [companyId],
    );

    const company = companyRows[0];

    if (!company) {
      throw new NotFoundException('Empresa no encontrada');
    }

    if (company.slug === 'cds') {
      throw new ConflictException('La empresa principal CDS no se puede desactivar');
    }

    const rows = await this.databaseService.query<AdminCompany>(
      `
      UPDATE companies
      SET
        active = FALSE,
        deleted_at = NOW(),
        updated_at = NOW()
      WHERE id = $1
      RETURNING
        id,
        name,
        business_name,
        commercial_name,
        slug,
        docs_path,
        active,
        created_at,
        updated_at
      `,
      [companyId],
    );

    return rows[0];
  }


  async listCompanies(currentUser?: any): Promise<AdminCompany[]> {
    if (!this.isSuperAdmin(currentUser)) {
      const companySlug = this.getCurrentUserCompanySlug(currentUser);

      return this.databaseService.query(
        `
        SELECT
          id,
          name,
          business_name,
          commercial_name,
          slug,
          docs_path,
          active,
          created_at,
          updated_at
        FROM companies
        WHERE slug = $1
          AND deleted_at IS NULL
        ORDER BY name ASC
        `,
        [companySlug],
      );
    }

    return this.databaseService.query(
      `
      SELECT
        id,
        name,
        business_name,
        commercial_name,
        slug,
        docs_path,
        active,
        created_at,
        updated_at
      FROM companies
      WHERE deleted_at IS NULL
      ORDER BY active DESC, name ASC
      `,
    );
  }

  async createCompany(input: CreateCompanyInput): Promise<AdminCompany> {
    const name = String(input.name || '').trim();

    if (!name) {
      throw new BadRequestException('El nombre de la empresa es requerido');
    }

    const slug = this.normalizeSlug(input.slug || name);
    const docsPath = join(this.docsRootPath, slug);

    const rows = await this.databaseService.query(
      `
      INSERT INTO companies (
        name,
        business_name,
        commercial_name,
        slug,
        docs_path,
        active
      )
      VALUES ($1, $2, $3, $4, $5, TRUE)
      RETURNING
        id,
        name,
        business_name,
        commercial_name,
        slug,
        docs_path,
        active,
        created_at,
        updated_at
      `,
      [
        name,
        input.business_name?.trim() || null,
        input.commercial_name?.trim() || null,
        slug,
        docsPath,
      ],
    );

    await this.createCompanyDocsStructure(slug);

    await this.databaseService.query(
      `
      INSERT INTO ai_settings (
        company_id,
        default_model,
        assistant_name,
        assistant_role,
        assistant_tone,
        assistant_rules
      )
      VALUES (
        $1,
        'opencode/deepseek-v4-flash-free',
        '',
        '',
        '',
        ''
      )
      ON CONFLICT DO NOTHING
      `,
      [rows[0].id],
    );

    return rows[0];
  }

  async listUsers(currentUser?: any) {
    const params = this.isSuperAdmin(currentUser)
      ? []
      : [this.getCurrentUserCompanySlug(currentUser)];

    const companyWhere = this.isSuperAdmin(currentUser)
      ? ''
      : 'AND comp.slug = $1';

    return this.databaseService.query(
      `
      SELECT
        users.id,
        users.name,
        users.email,
        users.active,
        CASE WHEN users.active THEN 'active' ELSE 'inactive' END AS status,
        users.created_at,
        users.updated_at,
        comp.name AS company_name,
        comp.slug AS company_slug,
        role_def.name AS role,
        COALESCE(conv_stats.conversation_count, 0)::int AS conversation_count,
        COALESCE(conv_stats.recent_conversations, '[]'::json) AS recent_conversations
      FROM users
      INNER JOIN companies comp ON comp.id = users.company_id
      INNER JOIN roles role_def ON role_def.id = users.role_id
      LEFT JOIN LATERAL (
        SELECT
          COUNT(conversations.id)::int AS conversation_count,
          COALESCE(
            json_agg(
              json_build_object(
                'id', conversations.id,
                'title', conversations.title,
                'updated_at', conversations.updated_at
              )
              ORDER BY conversations.updated_at DESC
            ) FILTER (WHERE conversations.id IS NOT NULL),
            '[]'::json
          ) AS recent_conversations
        FROM (
          SELECT
            conversations.id,
            conversations.title,
            conversations.updated_at
          FROM conversations
          WHERE conversations.user_id = users.id
            AND conversations.user_deleted_at IS NULL
          ORDER BY conversations.updated_at DESC
          LIMIT 3
        ) conversations
      ) conv_stats ON TRUE
      WHERE comp.deleted_at IS NULL
      ${companyWhere}
      ORDER BY comp.name ASC, users.name ASC
      `,
      params,
    );
  }

  async enableUserTwoFactor(userId: string, currentUser?: any) {
    const rows = await this.databaseService.query(
      `
      SELECT users.id, users.email, comp.slug AS company_slug
      FROM users
      INNER JOIN companies comp ON comp.id = users.company_id
      WHERE users.id = $1
      LIMIT 1
      `,
      [userId],
    );

    const target = rows[0];

    if (!target) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (!this.isSuperAdmin(currentUser) && target.company_slug !== currentUser?.company_slug) {
      throw new ForbiddenException('No tienes acceso a este usuario');
    }

    const secret = generateTotpSecret();
    const otpauthUrl = createOtpauthUrl(target.email, 'Lumora', secret);

    await this.databaseService.query(
      `
      UPDATE users
      SET two_factor_secret = $1,
          two_factor_enabled = TRUE,
          updated_at = NOW()
      WHERE id = $2
      `,
      [secret, userId],
    );

    return {
      userId,
      email: target.email,
      secret,
      otpauth_url: otpauthUrl,
      message: '2FA activado',
    };
  }

  async disableUserTwoFactor(userId: string, currentUser?: any) {
    const rows = await this.databaseService.query(
      `
      SELECT users.id, comp.slug AS company_slug
      FROM users
      INNER JOIN companies comp ON comp.id = users.company_id
      WHERE users.id = $1
      LIMIT 1
      `,
      [userId],
    );

    const target = rows[0];

    if (!target) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (!this.isSuperAdmin(currentUser) && target.company_slug !== currentUser?.company_slug) {
      throw new ForbiddenException('No tienes acceso a este usuario');
    }

    await this.databaseService.query(
      `
      UPDATE users
      SET two_factor_secret = NULL,
          two_factor_enabled = FALSE,
          updated_at = NOW()
      WHERE id = $1
      `,
      [userId],
    );

    return {
      userId,
      two_factor_enabled: false,
    };
  }

  private async walkDocuments(basePath: string, prefix = ''): Promise<any[]> {
    try {
      const entries = await readdir(basePath, { withFileTypes: true });
      const documents: any[] = [];

      for (const entry of entries) {
        const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
        const fullPath = join(basePath, entry.name);

        if (entry.isDirectory()) {
          documents.push(...await this.walkDocuments(fullPath, relativePath));
          continue;
        }

        const fileStat = await stat(fullPath);

        documents.push({
          name: entry.name,
          path: relativePath,
          relativePath,
          size: fileStat.size,
          updated_at: fileStat.mtime.toISOString(),
        });
      }

      return documents;
    } catch {
      return [];
    }
  }

  async listCompanyDocuments(companySlug: string, currentUser?: any) {
    const slug = this.requireCompanyAccess(companySlug, currentUser);
    const companyDocsPath = join(this.docsRootPath, slug);

    const documents = await this.walkDocuments(companyDocsPath);

    return {
      companySlug: slug,
      documents,
    };
  }

  async uploadCompanyDocument(companySlug: string, file: any, currentUser?: any) {
    const slug = this.requireCompanyAccess(companySlug, currentUser);

    if (!file) {
      throw new BadRequestException('Archivo requerido');
    }

    const originalName = String(file.originalname || 'documento').replace(/[^a-zA-Z0-9._-]+/g, '_');
    const ext = originalName.split('.').pop()?.toLowerCase() || 'txt';
    const allowed = ['pdf', 'txt', 'md', 'docx', 'xlsx', 'pptx'];

    if (!allowed.includes(ext)) {
      throw new BadRequestException('Tipo de archivo no permitido');
    }

    const folder = ext === 'md' ? 'txt' : ext;
    const targetDir = join(this.docsRootPath, slug, folder);
    const targetPath = join(targetDir, originalName);

    await mkdir(targetDir, { recursive: true });
    await writeFile(targetPath, file.buffer);

    return {
      companySlug: slug,
      name: originalName,
      path: `${folder}/${originalName}`,
      relativePath: `${folder}/${originalName}`,
      size: file.size || file.buffer?.length || 0,
    };
  }

  async deleteCompanyDocument(companySlug: string, relativePath: string, currentUser?: any) {
    const slug = this.requireCompanyAccess(companySlug, currentUser);
    const cleanPath = this.safeRelativePath(relativePath);
    const sourcePath = join(this.docsRootPath, slug, cleanPath);
    const targetDir = join(this.docsRootPath, 'tempos', slug);
    const targetPath = join(targetDir, `${this.getArchiveSuffix()}-${cleanPath.replace(/\//g, '__')}`);

    await mkdir(targetDir, { recursive: true });
    await rename(sourcePath, targetPath);

    return {
      companySlug: slug,
      deleted: true,
      path: cleanPath,
      temposPath: targetPath.replace(join(this.docsRootPath, 'tempos') + '/', ''),
    };
  }

  async listCompanyDeletedDocuments(companySlug: string, currentUser?: any) {
    const slug = this.requireCompanyAccess(companySlug, currentUser);
    const deletedPath = join(this.docsRootPath, 'tempos', slug);
    const documents = await this.walkDocuments(deletedPath);

    return {
      companySlug: slug,
      documents,
    };
  }

  async restoreCompanyDocument(companySlug: string, temposRelativePath: string, currentUser?: any) {
    const slug = this.requireCompanyAccess(companySlug, currentUser);
    const cleanPath = this.safeRelativePath(temposRelativePath);
    const sourcePath = join(this.docsRootPath, 'tempos', cleanPath);
    const rawName = cleanPath.split('/').pop() || cleanPath;
    const restoredName = rawName.replace(/^\d{8}-\d{6}-/, '').replace(/__/g, '/');
    const targetPath = join(this.docsRootPath, slug, restoredName);

    await mkdir(join(targetPath, '..'), { recursive: true });
    await rename(sourcePath, targetPath);

    return {
      companySlug: slug,
      restored: true,
      path: restoredName,
    };
  }

  async listMonitoringUsers(
    currentUser?: any,
    filters?: { companySlug?: string },
  ) {
    const permissions = Array.isArray(currentUser?.permissions)
      ? currentUser.permissions
      : [];

    const canViewAllMonitoring =
      this.isSuperAdmin(currentUser) ||
      permissions.includes('monitoring.view_all');

    const selectedCompanySlug =
      canViewAllMonitoring
        ? filters?.companySlug && filters.companySlug !== 'all'
          ? filters.companySlug
          : null
        : currentUser?.company_slug;

    const canSeeAdministrativeUsers = this.isSuperAdmin(currentUser);

    const params = selectedCompanySlug ? [selectedCompanySlug] : [];
    const companyAnd = selectedCompanySlug ? 'AND comp.slug = $1' : '';
    const adminVisibilityAnd = canSeeAdministrativeUsers
      ? ''
      : "AND role_def.name NOT IN ('SUPER_ADMIN', 'COMPANY_ADMIN')";

    const rows = await this.databaseService.query(
      `
      SELECT
        users.id,
        users.name,
        users.email,
        role_def.name AS role,
        users.active,
        comp.name AS company_name,
        comp.slug AS company_slug,
        COALESCE(
          json_agg(
            json_build_object(
              'id', conv.id,
              'title', COALESCE(conv.title, 'Nuevo chat'),
              'updated_at', conv.updated_at,
              'message_count', COALESCE(conv.message_count, 0)
            )
            ORDER BY conv.updated_at DESC
          ) FILTER (WHERE conv.id IS NOT NULL),
          '[]'::json
        ) AS recent_conversations
      FROM users
      INNER JOIN companies comp ON comp.id = users.company_id
      INNER JOIN roles role_def ON role_def.id = users.role_id
      LEFT JOIN LATERAL (
        SELECT
          conversations.id,
          conversations.title,
          conversations.updated_at,
          COUNT(messages.id)::int AS message_count
        FROM conversations
        LEFT JOIN messages ON messages.conversation_id = conversations.id
        WHERE conversations.user_id = users.id
          AND conversations.company_id = comp.id
          AND conversations.user_deleted_at IS NULL
        GROUP BY conversations.id, conversations.title, conversations.updated_at
        ORDER BY conversations.updated_at DESC
        LIMIT 10
      ) conv ON TRUE
      WHERE users.active = TRUE
      ${companyAnd}
      ${adminVisibilityAnd}
      GROUP BY
        users.id,
        users.name,
        users.email,
        role_def.name,
        users.active,
        comp.name,
        comp.slug
      ORDER BY comp.name ASC, users.name ASC
      `,
      params,
    );

    return rows;
  }

  async getMonitoringStats(
    currentUser?: any,
    filters?: { companySlug?: string; period?: string },
  ) {
    const permissions = Array.isArray(currentUser?.permissions)
      ? currentUser.permissions
      : [];

    const canViewAllMonitoring =
      this.isSuperAdmin(currentUser) ||
      permissions.includes('monitoring.view_all');

    const selectedCompanySlug =
      canViewAllMonitoring
        ? filters?.companySlug && filters.companySlug !== 'all'
          ? filters.companySlug
          : null
        : currentUser?.company_slug;

    const period = filters?.period || 'all';

    let dateCondition = '';
    if (period === 'today') {
      dateCondition = "AND conv.created_at >= date_trunc('day', NOW())";
    } else if (period === '7d') {
      dateCondition = "AND conv.created_at >= NOW() - INTERVAL '7 days'";
    } else if (period === '30d') {
      dateCondition = "AND conv.created_at >= NOW() - INTERVAL '30 days'";
    }

    let messageDateCondition = '';
    if (period === 'today') {
      messageDateCondition = "AND msg.created_at >= date_trunc('day', NOW())";
    } else if (period === '7d') {
      messageDateCondition = "AND msg.created_at >= NOW() - INTERVAL '7 days'";
    } else if (period === '30d') {
      messageDateCondition = "AND msg.created_at >= NOW() - INTERVAL '30 days'";
    }

    const params = selectedCompanySlug ? [selectedCompanySlug] : [];
    const companyWhere = selectedCompanySlug ? 'WHERE comp.slug = $1' : '';
    const companyAnd = selectedCompanySlug ? 'AND comp.slug = $1' : '';

    const companiesRows = await this.databaseService.query(
      `
      SELECT
        COUNT(*)::int AS total_companies,
        COUNT(*) FILTER (WHERE comp.active = TRUE)::int AS active_companies
      FROM companies comp
      ${companyWhere}
      `,
      params,
    );

    const usersRows = await this.databaseService.query(
      `
      SELECT
        COUNT(*)::int AS total_users,
        COUNT(*) FILTER (WHERE users.active = TRUE)::int AS active_users,
        COUNT(*) FILTER (WHERE users.active = FALSE)::int AS inactive_users
      FROM users
      INNER JOIN companies comp ON comp.id = users.company_id
      ${companyWhere}
      `,
      params,
    );

    const conversationsRows = await this.databaseService.query(
      `
      SELECT COUNT(*)::int AS total_conversations
      FROM conversations conv
      INNER JOIN companies comp ON comp.id = conv.company_id
      WHERE 1 = 1
      ${companyAnd}
      ${dateCondition}
      `,
      params,
    );

    const messagesRows = await this.databaseService.query(
      `
      SELECT
        COUNT(*)::int AS total_messages,
        COUNT(*) FILTER (WHERE msg.role = 'user')::int AS user_messages,
        COUNT(*) FILTER (WHERE msg.role = 'assistant')::int AS assistant_messages
      FROM messages msg
      INNER JOIN conversations conv ON conv.id = msg.conversation_id
      INNER JOIN companies comp ON comp.id = conv.company_id
      WHERE 1 = 1
      ${companyAnd}
      ${messageDateCondition}
      `,
      params,
    );

    const filterCompanies = await this.databaseService.query(
      `
      SELECT
        comp.id,
        comp.name,
        comp.slug
      FROM companies comp
      ${companyWhere}
      ORDER BY comp.name ASC
      `,
      params,
    );

    const usageByCompany = await this.databaseService.query(
      `
      SELECT
        comp.id,
        comp.name,
        comp.slug,
        COUNT(DISTINCT conv.id)::int AS conversation_count,
        COUNT(msg.id)::int AS message_count,
        COUNT(DISTINCT users.id)::int AS user_count
      FROM companies comp
      LEFT JOIN users ON users.company_id = comp.id
      LEFT JOIN conversations conv
        ON conv.company_id = comp.id
        ${dateCondition}
      LEFT JOIN messages msg
        ON msg.conversation_id = conv.id
        ${messageDateCondition}
      ${companyWhere}
      GROUP BY comp.id, comp.name, comp.slug
      ORDER BY message_count DESC, conversation_count DESC, comp.name ASC
      LIMIT 8
      `,
      params,
    );

    const topUsers = await this.databaseService.query(
      `
      SELECT
        users.id,
        users.name,
        users.email,
        role_def.name AS role,
        comp.name AS company_name,
        comp.slug AS company_slug,
        COUNT(DISTINCT conv.id)::int AS conversation_count,
        COUNT(msg.id)::int AS message_count
      FROM users
      INNER JOIN companies comp ON comp.id = users.company_id
      INNER JOIN roles role_def ON role_def.id = users.role_id
      LEFT JOIN conversations conv
        ON conv.user_id = users.id
        ${dateCondition}
      LEFT JOIN messages msg
        ON msg.conversation_id = conv.id
        ${messageDateCondition}
      WHERE 1 = 1
      ${companyAnd}
      GROUP BY users.id, users.name, users.email, role_def.name, comp.name, comp.slug
      HAVING COUNT(msg.id) > 0 OR COUNT(DISTINCT conv.id) > 0
      ORDER BY message_count DESC, conversation_count DESC, users.name ASC
      LIMIT 8
      `,
      params,
    );

    const recentConversations = await this.databaseService.query(
      `
      SELECT
        conv.id,
        conv.title,
        conv.updated_at,
        users.name AS user_name,
        users.email AS user_email,
        comp.name AS company_name,
        comp.slug AS company_slug,
        COUNT(msg.id)::int AS message_count
      FROM conversations conv
      INNER JOIN users ON users.id = conv.user_id
      INNER JOIN roles role_def ON role_def.id = users.role_id
      INNER JOIN companies comp ON comp.id = conv.company_id
      LEFT JOIN messages msg ON msg.conversation_id = conv.id
      WHERE 1 = 1
      ${companyAnd}
      ${dateCondition}
      AND (
        $${selectedCompanySlug ? '2' : '1'}::boolean = TRUE
        OR role_def.name NOT IN ('SUPER_ADMIN', 'COMPANY_ADMIN')
      )
      GROUP BY conv.id, conv.title, conv.updated_at, users.name, users.email, comp.name, comp.slug
      ORDER BY conv.updated_at DESC
      LIMIT 10
      `,
      [...params, this.isSuperAdmin(currentUser)],
    );

    const recentUserMessages = await this.databaseService.query(
      `
      SELECT
        msg.content,
        msg.created_at,
        conv.id AS conversation_id,
        conv.title AS conversation_title,
        users.name AS user_name,
        users.email AS user_email,
        comp.name AS company_name,
        comp.slug AS company_slug
      FROM messages msg
      INNER JOIN conversations conv ON conv.id = msg.conversation_id
      INNER JOIN users ON users.id = conv.user_id
      INNER JOIN roles role_def ON role_def.id = users.role_id
      INNER JOIN companies comp ON comp.id = conv.company_id
      WHERE msg.role = 'user'
      ${companyAnd}
      ${messageDateCondition}
      AND (
        $${selectedCompanySlug ? '2' : '1'}::boolean = TRUE
        OR role_def.name NOT IN ('SUPER_ADMIN', 'COMPANY_ADMIN')
      )
      ORDER BY msg.created_at DESC
      LIMIT 200
      `,
      [...params, this.isSuperAdmin(currentUser)],
    );

    const questionMap = new Map<string, any>();

    for (const message of recentUserMessages) {
      const normalized = String(message.content || '')
        .trim()
        .replace(/\s+/g, ' ')
        .slice(0, 180);

      if (!normalized) {
        continue;
      }

      const key = normalized.toLowerCase();
      const current = questionMap.get(key);

      if (current) {
        current.count += 1;
      } else {
        questionMap.set(key, {
          question: normalized,
          count: 1,
          last_asked_at: message.created_at,
          conversation_id: message.conversation_id,
          conversation_title: message.conversation_title,
          user_name: message.user_name,
          user_email: message.user_email,
          company_name: message.company_name,
          company_slug: message.company_slug,
        });
      }
    }

    const topQuestions = Array.from(questionMap.values())
      .sort(
        (a, b) =>
          b.count - a.count ||
          new Date(b.last_asked_at).getTime() - new Date(a.last_asked_at).getTime(),
      )
      .slice(0, 8);

    return {
      filters: {
        company_slug: selectedCompanySlug || 'all',
        period,
      },
      totals: {
        total_companies: companiesRows[0]?.total_companies || 0,
        active_companies: companiesRows[0]?.active_companies || 0,
        total_users: usersRows[0]?.total_users || 0,
        active_users: usersRows[0]?.active_users || 0,
        inactive_users: usersRows[0]?.inactive_users || 0,
        total_conversations: conversationsRows[0]?.total_conversations || 0,
        total_messages: messagesRows[0]?.total_messages || 0,
        user_messages: messagesRows[0]?.user_messages || 0,
        assistant_messages: messagesRows[0]?.assistant_messages || 0,
      },
      filter_companies: filterCompanies,
      usage_by_company: usageByCompany,
      top_users: topUsers,
      recent_conversations: recentConversations,
      top_questions: topQuestions,
    };
  }

  async updateConversationTitleForAdmin(
    conversationId: string,
    title: string,
    currentUser?: any,
  ) {
    const cleanTitle = String(title || '').trim();

    if (!cleanTitle) {
      throw new BadRequestException('El título es requerido');
    }

    const conversationRows = await this.databaseService.query(
      `
      SELECT
        conv.id,
        conv.title,
        comp.slug AS company_slug,
        owner_role.name AS user_role
      FROM conversations conv
      INNER JOIN companies comp ON comp.id = conv.company_id
      INNER JOIN users owner_user ON owner_user.id = conv.user_id
      INNER JOIN roles owner_role ON owner_role.id = owner_user.role_id
      WHERE conv.id = $1
      LIMIT 1
      `,
      [conversationId],
    );

    const conversation = conversationRows[0];

    if (!conversation) {
      throw new NotFoundException('Conversación no encontrada');
    }

    if (
      !this.isSuperAdmin(currentUser) &&
      ['SUPER_ADMIN', 'COMPANY_ADMIN'].includes(conversation.user_role)
    ) {
      throw new ForbiddenException('No puedes modificar conversaciones administrativas');
    }

    if (!this.isSuperAdmin(currentUser)) {
      const currentCompanySlug = this.getCurrentUserCompanySlug(currentUser);

      if (conversation.company_slug !== currentCompanySlug) {
        throw new ForbiddenException('No tienes acceso a esta conversación');
      }
    }

    const updatedRows = await this.databaseService.query(
      `
      UPDATE conversations
      SET title = $1,
          updated_at = NOW()
      WHERE id = $2
      RETURNING id, user_id, company_id, title, model, created_at, updated_at
      `,
      [cleanTitle, conversationId],
    );

    return updatedRows[0];
  }

  async getConversationMessagesForAdmin(conversationId: string, currentUser?: any) {
    const conversationRows = await this.databaseService.query(
      `
      SELECT
        conv.id,
        conv.user_id,
        conv.company_id,
        conv.title,
        conv.model,
        conv.created_at,
        conv.updated_at,
        comp.slug AS company_slug,
        comp.name AS company_name,
        users.name AS user_name,
        users.email AS user_email,
        role_def.name AS user_role
      FROM conversations conv
      INNER JOIN companies comp ON comp.id = conv.company_id
      INNER JOIN users ON users.id = conv.user_id
      INNER JOIN roles role_def ON role_def.id = users.role_id
      WHERE conv.id = $1
        AND conv.user_deleted_at IS NULL
      LIMIT 1
      `,
      [conversationId],
    );

    const conversation = conversationRows[0];

    if (!conversation) {
      throw new NotFoundException('Conversación no encontrada');
    }

    if (
      !this.isSuperAdmin(currentUser) &&
      ['SUPER_ADMIN', 'COMPANY_ADMIN'].includes(conversation.user_role)
    ) {
      throw new ForbiddenException('No puedes ver conversaciones administrativas');
    }

    const permissions = Array.isArray(currentUser?.permissions)
      ? currentUser.permissions
      : [];

    const canViewAllMonitoring =
      this.isSuperAdmin(currentUser) ||
      permissions.includes('monitoring.view_all');

    if (!canViewAllMonitoring) {
      const currentCompanySlug = this.getCurrentUserCompanySlug(currentUser);

      if (conversation.company_slug !== currentCompanySlug) {
        throw new ForbiddenException('No puedes ver conversaciones de otra empresa');
      }
    }

    const messages = await this.databaseService.query(
      `
      SELECT
        id,
        conversation_id,
        role,
        content,
        created_at
      FROM messages
      WHERE conversation_id = $1
      ORDER BY created_at ASC
      `,
      [conversationId],
    );

    return {
      conversation,
      messages,
    };
  }

}
