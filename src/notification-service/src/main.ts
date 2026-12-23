import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: [process.env.RABBITMQ_URL || 'amqp://localhost:5672'],
      queue: 'notification-service',
      queueOptions: { durable: true },
      exchange: 'mms.events',
      exchangeOptions: { durable: true },
      noAck: true,
    },
  });
  await app.startAllMicroservices();

  const port = process.env.PORT || 3006;
  await app.listen(port);
  console.log(`notification-service listening on port ${port}`);
}
bootstrap();
