import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './setup';
import { assertProdConfig, loadConfig } from './infra/config';

async function bootstrap() {
  const cfg = loadConfig();
  assertProdConfig(cfg);
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: true });
  configureApp(app, cfg.webOrigin);
  await app.listen(cfg.port);
}
bootstrap();
