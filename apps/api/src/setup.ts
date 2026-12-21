import type { NestExpressApplication } from '@nestjs/platform-express';
import { json } from 'express';

/** Configuración común de la app (la usan main.ts y las pruebas). */
export function configureApp(app: NestExpressApplication, webOrigin: string) {
  app.set('trust proxy', 1); // detrás del proxy de la plataforma (Render/Fly): IP real para el rate limit
  app.disable('x-powered-by');
  app.use(json({ limit: '300kb' }));
  app.enableCors({ origin: webOrigin, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'], maxAge: 600 });
  app.use((_req: unknown, res: { setHeader: (k: string, v: string) => void }, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
}
