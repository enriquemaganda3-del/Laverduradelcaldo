import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from './database/database.service';
import { RedisService } from './redis/redis.service';
import { QdrantService } from './qdrant/qdrant.service';

@Controller()
export class AppController {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly redisService: RedisService,
    private readonly qdrantService: QdrantService,
  ) {}

  @Get()
  getRoot() {
    return {
      app: 'OpenCode Chat API',
      status: 'ok',
    };
  }

  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      service: 'backend',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('health/db')
  async getDatabaseHealth() {
    const result = await this.databaseService.query<{ now: string }>(
      'SELECT NOW() as now',
    );

    return {
      status: 'ok',
      service: 'postgres',
      databaseTime: result[0].now,
    };
  }

  @Get('health/redis')
  async getRedisHealth() {
    const pong = await this.redisService.ping();

    await this.redisService.set('opencode-chat:health', new Date().toISOString());
    const value = await this.redisService.get('opencode-chat:health');

    return {
      status: 'ok',
      service: 'redis',
      ping: pong,
      value,
    };
  }

  @Get('health/qdrant')
  async getQdrantHealth() {
    const data = await this.qdrantService.health();

    return {
      status: 'ok',
      service: 'qdrant',
      data,
    };
  }
}
