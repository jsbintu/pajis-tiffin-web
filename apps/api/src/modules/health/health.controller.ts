import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async health() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '0.1.0',
    };
  }

  @Get('ready')
  async ready() {
    try {
      // Check database connection
      await this.prisma.$queryRaw`SELECT 1`;
      
      // Check Redis connection (if configured)
      const redisUrl = process.env.REDIS_URL;
      let redisStatus = 'not_configured';
      
      if (redisUrl) {
        try {
          const IORedis = (await import('ioredis')).default;
          const redis = new IORedis(redisUrl);
          await redis.ping();
          await redis.quit();
          redisStatus = 'connected';
        } catch {
          redisStatus = 'failed';
        }
      }

      return {
        status: 'ready',
        timestamp: new Date().toISOString(),
        checks: {
          database: 'connected',
          redis: redisStatus,
          stripe: process.env.STRIPE_SECRET_KEY ? 'configured' : 'not_configured',
        },
      };
    } catch (error: any) {
      return {
        status: 'not_ready',
        timestamp: new Date().toISOString(),
        error: error?.message || 'Unknown error',
        checks: {
          database: 'failed',
        },
      };
    }
  }
}