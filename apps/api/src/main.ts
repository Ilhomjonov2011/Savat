import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'node:path';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Xavfsiz HTTP headerlar
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

  // CORS: faqat ruxsat berilgan frontend manzillari
  const origins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000').split(',').map((s) => s.trim());
  app.enableCors({ origin: origins, credentials: true });

  // Reverse proxy (Caddy/Nginx) orqasida haqiqiy mijoz IP sini bilish uchun: aks holda rate limit hamma uchun bitta bo'lib qoladi
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));
  app.use(compression());
  app.use(cookieParser());
  // Yuklangan rasmlar. nosniff: brauzer faylni boshqa tur deb talqin qilmasligi uchun
  app.useStaticAssets(join(process.cwd(), 'uploads'), { prefix: '/uploads', setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff') });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));

  const doc = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle('Savat API').setVersion('0.1').build(),
  );
  SwaggerModule.setup('api/docs', app, doc);

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  console.log(`Savat API: http://localhost:${port}/api  (Swagger: /api/docs)`);
}
bootstrap();
