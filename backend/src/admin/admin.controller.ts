import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  Query,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { AdminService } from './admin.service';

interface CreateCompanyBody {
  name: string;
  business_name?: string;
  commercial_name?: string;
  slug?: string;
}

interface CreateAdminUserBody {
  name: string;
  email: string;
  password: string;
  companySlug: string;
  role: string;
}

@UseGuards(JwtAuthGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  private requirePermission(request: any, permission: string) {
    const permissions = request.user?.permissions || [];

    if (!permissions.includes(permission)) {
      throw new ForbiddenException('No tienes permiso para esta acción');
    }
  }

  @Get('companies')
  async listCompanies(@Req() request: any) {
    this.requirePermission(request, 'admin.access');

    return {
      companies: await this.adminService.listCompanies(request.user),
    };
  }

  @Post('companies')
  async createCompany(
    @Req() request: any,
    @Body() body: CreateCompanyBody,
  ) {
    this.requirePermission(request, 'companies.manage');

    return {
      company: await this.adminService.createCompany({
        name: body.name,
        business_name: body.business_name,
        commercial_name: body.commercial_name,
        slug: body.slug,
      }),
    };
  }


  @Patch('companies/:id')
  async updateCompany(
    @Req() request: any,
    @Param('id') id: string,
    @Body() body: Partial<CreateCompanyBody>,
  ) {
    this.requirePermission(request, 'companies.manage');

    return {
      company: await this.adminService.updateCompany(id, {
        name: body.name,
        business_name: body.business_name,
        commercial_name: body.commercial_name,
        slug: body.slug,
      }),
    };
  }

  @Patch('companies/:id/activate')
  async activateCompany(@Req() request: any, @Param('id') id: string) {
    this.requirePermission(request, 'companies.manage');

    return {
      company: await this.adminService.activateCompany(id),
      activated: true,
    };
  }

  @Patch('companies/:id/disable')
  async disableCompany(@Req() request: any, @Param('id') id: string) {
    this.requirePermission(request, 'companies.manage');

    return {
      company: await this.adminService.deactivateCompany(id),
      deactivated: true,
    };
  }

  @Patch('users/:id')
  async updateUser(
    @Req() request: any,
    @Param('id') id: string,
    @Body() body: {
      name?: string;
      email?: string;
      companySlug?: string;
      role?: string;
    },
  ) {
    this.requirePermission(request, 'users.manage');

    return {
      user: await this.adminService.updateUser(id, {
        name: body.name,
        email: body.email,
        companySlug: body.companySlug,
        role: body.role,
      }),
    };
  }

  @Patch('users/:id/password')
  async resetUserPassword(
    @Req() request: any,
    @Param('id') id: string,
    @Body() body: { password?: string },
  ) {
    this.requirePermission(request, 'users.manage');

    return {
      user: await this.adminService.resetUserPassword(id, body.password || ''),
      passwordReset: true,
    };
  }

  @Patch('users/:id/2fa/enable')
  async enableUserTwoFactor(@Req() request: any, @Param('id') id: string) {
    if (request.user.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Solo SUPER_ADMIN puede administrar 2FA');
    }

    return await this.adminService.enableUserTwoFactor(id, request.user);
  }

  @Patch('users/:id/2fa/disable')
  async disableUserTwoFactor(@Req() request: any, @Param('id') id: string) {
    if (request.user.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Solo SUPER_ADMIN puede administrar 2FA');
    }

    return await this.adminService.disableUserTwoFactor(id, request.user);
  }

  @Patch('users/:id/activate')
  async activateUser(@Req() request: any, @Param('id') id: string) {
    this.requirePermission(request, 'users.manage');

    return {
      user: await this.adminService.activateUser(id),
      activated: true,
    };
  }


  @Delete('users/:id')
  async deactivateUser(@Req() request: any, @Param('id') id: string) {
    this.requirePermission(request, 'users.manage');

    return {
      user: await this.adminService.deactivateUser(id, request.user.sub),
      deactivated: true,
    };
  }


  @Delete('companies/:id')
  async deactivateCompany(@Req() request: any, @Param('id') id: string) {
    this.requirePermission(request, 'companies.manage');

    return {
      company: await this.adminService.deactivateCompany(id),
      deactivated: true,
    };
  }

  @Get('documents/:companySlug')
  async listDocuments(
    @Req() request: any,
    @Param('companySlug') companySlug: string,
  ) {
    this.requirePermission(request, 'admin.access');

    return await this.adminService.listCompanyDocuments(companySlug, request.user);
  }

  @Post('documents/:companySlug/upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @Req() request: any,
    @Param('companySlug') companySlug: string,
    @UploadedFile() file: any,
  ) {
    this.requirePermission(request, 'admin.access');

    return {
      document: await this.adminService.uploadCompanyDocument(companySlug, file, request.user),
    };
  }

  @Delete('documents/:companySlug')
  async deleteDocument(
    @Req() request: any,
    @Param('companySlug') companySlug: string,
    @Body() body: { relativePath?: string },
  ) {
    this.requirePermission(request, 'admin.access');

    return await this.adminService.deleteCompanyDocument(
      companySlug,
      body.relativePath || '',
      request.user,
    );
  }

  @Get('documents/:companySlug/tempos')
  async listDeletedDocuments(
    @Req() request: any,
    @Param('companySlug') companySlug: string,
  ) {
    this.requirePermission(request, 'admin.access');

    return await this.adminService.listCompanyDeletedDocuments(companySlug, request.user);
  }

  @Patch('documents/:companySlug/restore')
  async restoreDocument(
    @Req() request: any,
    @Param('companySlug') companySlug: string,
    @Body() body: { temposRelativePath?: string },
  ) {
    this.requirePermission(request, 'admin.access');

    return await this.adminService.restoreCompanyDocument(
      companySlug,
      body.temposRelativePath || '',
      request.user,
    );
  }

  @Get('ai-settings')
  async listAiSettings(@Req() request: any) {
    this.requirePermission(request, 'ai_settings.manage');

    return {
      settings: await this.adminService.listAiSettings(request.user),
    };
  }

  @Patch('ai-settings/:companyId')
  async updateAiSettings(
    @Req() request: any,
    @Param('companyId') companyId: string,
    @Body()
    body: {
      default_model?: string;
      assistant_name?: string;
      assistant_role?: string;
      assistant_tone?: string;
      assistant_rules?: string;
    },
  ) {
    this.requirePermission(request, 'ai_settings.manage');

    return {
      settings: await this.adminService.updateAiSettings(
        companyId,
        {
          default_model: body.default_model,
          assistant_name: body.assistant_name,
          assistant_role: body.assistant_role,
          assistant_tone: body.assistant_tone,
          assistant_rules: body.assistant_rules,
        },
        request.user,
      ),
    };
  }


  @Get('monitoring/users')
  async listMonitoringUsers(
    @Req() request: any,
    @Query('companySlug') companySlug?: string,
  ) {
    this.requirePermission(request, 'monitoring.view');

    return {
      users: await this.adminService.listMonitoringUsers(request.user, {
        companySlug,
      }),
    };
  }

  @Get('monitoring')
  async getMonitoringStats(
    @Req() request: any,
    @Query('companySlug') companySlug?: string,
    @Query('period') period?: string,
  ) {
    this.requirePermission(request, 'monitoring.view');

    return this.adminService.getMonitoringStats(request.user, {
      companySlug,
      period,
    });
  }

  @Patch('conversations/:conversationId/title')
  async updateConversationTitleForAdmin(
    @Param('conversationId') conversationId: string,
    @Body() body: { title?: string },
    @Req() request: any,
  ) {
    return this.adminService.updateConversationTitleForAdmin(
      conversationId,
      body.title || '',
      request.user,
    );
  }

  @Get('conversations/:conversationId/messages')
  async getAdminConversationMessages(
    @Req() request: any,
    @Param('conversationId') conversationId: string,
  ) {
    const permissions = request.user?.permissions || [];

    if (
      !permissions.includes('admin.access') &&
      !permissions.includes('monitoring.view')
    ) {
      throw new ForbiddenException('No tienes permiso para ver esta conversación');
    }

    return await this.adminService.getConversationMessagesForAdmin(
      conversationId,
      request.user,
    );
  }

  @Get('users')
  async listUsers(@Req() request: any) {
    this.requirePermission(request, 'users.manage');

    return {
      users: await this.adminService.listUsers(request.user),
    };
  }

  @Post('users')
  async createUser(@Req() request: any, @Body() body: CreateAdminUserBody) {
    this.requirePermission(request, 'users.manage');

    return {
      user: await this.adminService.createUser({
        name: body.name,
        email: body.email,
        password: body.password,
        companySlug: body.companySlug,
        role: body.role,
      }),
    };
  }
}
