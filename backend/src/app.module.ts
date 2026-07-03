import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseService } from './database/database.service';
import { RedisService } from './redis/redis.service';
import { QdrantService } from './qdrant/qdrant.service';
import { UsersService } from './users/users.service';
import { UsersController } from './users/users.controller';
import { AuthService } from './auth/auth.service';
import { AuthController } from './auth/auth.controller';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { ConversationsService } from './conversations/conversations.service';
import { ConversationsController } from './conversations/conversations.controller';
import { ChatService } from './chat/chat.service';
import { ChatController } from './chat/chat.controller';
import { OpencodeService } from './ai/opencode.service';
import { DocsContextService } from './docs-context/docs-context.service';
import { AdminController } from './admin/admin.controller';
import { AdminService } from './admin/admin.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const jwtSecret = configService.get<string>('JWT_SECRET');
        const jwtExpiresIn = configService.get<string>('JWT_EXPIRES_IN') || '8h';

        if (!jwtSecret) {
          throw new Error('JWT_SECRET no está definido en .env');
        }

        return {
          secret: jwtSecret,
          signOptions: {
            expiresIn: jwtExpiresIn as any,
          },
        };
      },
    }),
  ],
  controllers: [AppController, UsersController, AuthController, ConversationsController, ChatController, AdminController],
  providers: [
    AppService,
    DatabaseService,
    RedisService,
    QdrantService,
    UsersService,
    AuthService,
    JwtAuthGuard,
    ConversationsService,
    ChatService,
    OpencodeService,
    DocsContextService,
    AdminService,
  ],
})
export class AppModule {}
