import { Injectable, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '../database/database.service';

export interface User {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  two_factor_enabled: boolean;
  two_factor_secret?: string | null;
  active: boolean;
  status: string;
  company_id: string;
  company_name: string;
  company_slug: string;
  role_id: string;
  role: string;
  permissions: string[];
  created_at: string;
  updated_at: string;
}

export type PublicUser = Omit<User, 'password_hash'>;

@Injectable()
export class UsersService {
  constructor(private readonly databaseService: DatabaseService) {}

  private async findFullUserByCondition(
    whereSql: string,
    params: unknown[],
    includePasswordHash: boolean,
  ): Promise<User | PublicUser | null> {
    const passwordColumn = includePasswordHash
      ? 'u.password_hash, u.two_factor_secret,'
      : '';

    const rows = await this.databaseService.query<User | PublicUser>(
      `
      SELECT
        u.id,
        u.name,
        u.email,
        ${passwordColumn}
        u.two_factor_enabled,
        u.active,
        CASE WHEN u.active THEN 'active' ELSE 'inactive' END AS status,
        u.company_id,
        c.name AS company_name,
        c.slug AS company_slug,
        u.role_id,
        r.name AS role,
        COALESCE(
          array_agg(p.key ORDER BY p.key) FILTER (WHERE p.key IS NOT NULL),
          '{}'
        ) AS permissions,
        u.created_at,
        u.updated_at
      FROM users u
      JOIN companies c ON c.id = u.company_id
      JOIN roles r ON r.id = u.role_id
      LEFT JOIN role_permissions rp ON rp.role_id = r.id
      LEFT JOIN permissions p ON p.id = rp.permission_id
      WHERE ${whereSql}
      GROUP BY
        u.id,
        c.name,
        c.slug,
        r.name
      LIMIT 1
      `,
      params,
    );

    return rows[0] || null;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.findFullUserByCondition(
      'LOWER(u.email) = LOWER($1)',
      [email],
      true,
    ) as Promise<User | null>;
  }

  async findById(id: string): Promise<PublicUser | null> {
    return this.findFullUserByCondition(
      'u.id = $1',
      [id],
      false,
    ) as Promise<PublicUser | null>;
  }

  async createUser(
    name: string,
    email: string,
    password: string,
    roleName = 'USER',
    companySlug = 'cds',
  ) {
    const existingUser = await this.findByEmail(email);

    if (existingUser) {
      throw new ConflictException('El correo ya está registrado');
    }

    const companyRows = await this.databaseService.query<{ id: string }>(
      `
      SELECT id
      FROM companies
      WHERE slug = $1
        AND active = TRUE
      LIMIT 1
      `,
      [companySlug],
    );

    const company = companyRows[0];

    if (!company) {
      throw new ConflictException('La empresa no existe o está inactiva');
    }

    const roleRows = await this.databaseService.query<{ id: string }>(
      `
      SELECT id
      FROM roles
      WHERE name = $1
        AND (company_id = $2 OR company_id IS NULL)
      ORDER BY company_id NULLS FIRST
      LIMIT 1
      `,
      [roleName, company.id],
    );

    const role = roleRows[0];

    if (!role) {
      throw new ConflictException('El rol no existe para esta empresa');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const rows = await this.databaseService.query<{ id: string }>(
      `
      INSERT INTO users (
        name,
        email,
        password_hash,
        company_id,
        role_id,
        active,
        role,
        status
      )
      VALUES ($1, LOWER($2), $3, $4, $5, TRUE, $6, 'active')
      RETURNING id
      `,
      [
        name,
        email,
        passwordHash,
        company.id,
        role.id,
        roleName.toLowerCase(),
      ],
    );

    return this.findById(rows[0].id);
  }
}
