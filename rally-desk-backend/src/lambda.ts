import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { Handler } from 'aws-lambda';
import { configure as serverlessExpress } from '@codegenie/serverless-express';
import { AppModule } from './app.module';

let server: ReturnType<typeof serverlessExpress> | undefined;

export const handler: Handler = async (event, context, callback) => {
  if (!server) {
    const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
    app.useBodyParser('json', { limit: '2mb' });

    const allowedOrigins = (process.env.CORS_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);

    app.enableCors({
      origin: allowedOrigins,
      allowedHeaders: ['Content-Type', 'Authorization'],
    });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

    await app.init();
    server = serverlessExpress({ app: app.getHttpAdapter().getInstance() });
  }

  return server(event, context, callback);
};