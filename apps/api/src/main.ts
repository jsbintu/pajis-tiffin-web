import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import express, { json, urlencoded } from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });
  app.setGlobalPrefix('api');
  // Braintree requires raw body for webhook signature verification
  app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));
  app.use(json({ limit: '1mb' }));
  app.use(urlencoded({ extended: true }));

  const port = process.env.PORT || 4000;
  await app.listen(port);
  console.log(`API listening on http://localhost:${port}/api`);
}

bootstrap();
