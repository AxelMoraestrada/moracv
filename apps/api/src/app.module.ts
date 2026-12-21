import { Module } from '@nestjs/common';
import { AdminAuthService, AdminGuard } from './common/admin-auth';
import { RateLimiter } from './common/rate-limit';
import { Config, loadConfig } from './infra/config';
import { PgDb } from './infra/db';
import { MemoryKv, UpstashKv } from './infra/kv';
import { CONFIG, DB, KV } from './infra/tokens';
import { AdminController } from './modules/admin/admin.controller';
import { AdminService } from './modules/admin/admin.service';
import { EventsController } from './modules/events/events.controller';
import { HealthController } from './modules/health/health.controller';

@Module({
  controllers: [HealthController, EventsController, AdminController],
  providers: [
    { provide: CONFIG, useFactory: loadConfig },
    { provide: DB, useFactory: (c: Config) => new PgDb(c.databaseUrl), inject: [CONFIG] },
    { provide: KV, useFactory: (c: Config) => (c.upstashUrl ? new UpstashKv(c.upstashUrl, c.upstashToken) : new MemoryKv()), inject: [CONFIG] },
    RateLimiter, AdminAuthService, AdminGuard, AdminService,
  ],
})
export class AppModule {}
