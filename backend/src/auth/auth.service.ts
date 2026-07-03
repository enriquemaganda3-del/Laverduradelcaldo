import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { verifyTotp } from './totp.util';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(email: string, password: string, otp?: string) {
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!user.active) {
      throw new UnauthorizedException('Usuario inactivo');
    }

    const passwordIsValid = await bcrypt.compare(password, user.password_hash);

    if (!passwordIsValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (user.two_factor_enabled) {
      if (!user.two_factor_secret) {
        throw new UnauthorizedException('2FA no configurado correctamente');
      }

      if (!otp) {
        return {
          requires_2fa: true,
          message: 'Código OTP requerido',
        };
      }

      const otpIsValid = verifyTotp(otp, user.two_factor_secret);

      if (!otpIsValid) {
        throw new UnauthorizedException('Código OTP inválido');
      }
    }

    const payload = {
      sub: user.id,
      email: user.email,
      company_id: user.company_id,
      company_slug: user.company_slug,
      role: user.role,
      permissions: user.permissions,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    const { password_hash, two_factor_secret, ...publicUser } = user;

    return {
      access_token: accessToken,
      user: publicUser,
    };
  }
}
