import {
  Body,
  Controller,
  ForbiddenException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsersService } from './users.service';

interface CreateUserBody {
  name: string;
  email: string;
  password: string;
  role?: string;
  companySlug?: string;
}

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  private requirePermission(request: any, permission: string) {
    const permissions = request.user?.permissions || [];

    if (!permissions.includes(permission)) {
      throw new ForbiddenException('No tienes permiso para esta acción');
    }
  }

  @Post()
  async createUser(@Req() request: any, @Body() body: CreateUserBody) {
    this.requirePermission(request, 'users.manage');

    return this.usersService.createUser(
      body.name,
      body.email,
      body.password,
      body.role || 'USER',
      body.companySlug || request.user.company_slug,
    );
  }
}
