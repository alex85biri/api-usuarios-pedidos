import request from 'supertest';
import { createTestApp, STARTUP_TIMEOUT, TestApp } from './create-test-app';

describe('AppController (e2e)', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
  }, STARTUP_TIMEOUT);

  afterAll(async () => {
    await testApp?.close();
  });

  it('/ (GET)', () => {
    return request(testApp.app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });
});
