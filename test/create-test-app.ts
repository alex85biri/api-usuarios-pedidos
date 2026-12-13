import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

// La primera vez se descarga MongoDB, así que damos un margen amplio.
export const STARTUP_TIMEOUT = 300_000;

export interface TestApp {
  app: INestApplication<App>;
  close: () => Promise<void>;
}

// Arranca la aplicación completa contra un MongoDB temporal en memoria.
export async function createTestApp(): Promise<TestApp> {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();

  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleFixture.createNestApplication<INestApplication<App>>();
  await app.init();

  return {
    app,
    close: async () => {
      await app.close();
      await mongod.stop();
    },
  };
}
