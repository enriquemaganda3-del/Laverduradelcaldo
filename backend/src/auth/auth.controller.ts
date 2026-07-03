import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UsersService } from '../users/users.service';

interface LoginBody {
  email: string;
  password: string;
  otp?: string;
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Post('login')
  async login(@Body() body: LoginBody) {
    return this.authService.login(body.email, body.password, body.otp);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@Req() request: any) {
    const user = await this.usersService.findById(request.user.sub);

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return {
      user,
    };
  }
}
