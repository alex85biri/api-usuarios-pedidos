import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import request from 'supertest';
import { Order } from './../src/orders/schemas/order.schema';
import { User } from './../src/users/schemas/user.schema';
import { createTestApp, STARTUP_TIMEOUT, TestApp } from './create-test-app';

describe('Users (e2e)', () => {
  const ana = { name: 'Ana', email: 'ana@example.com' };
  const unknownId = '507f1f77bcf86cd799439011';
  let testApp: TestApp;
  let userModel: Model<User>;
  let orderModel: Model<Order>;

  const api = () => request(testApp.app.getHttpServer());
  const createUser = async (data: object = ana): Promise<string> => {
    const res = await api().post('/users').send(data).expect(201);
    return (res.body as { _id: string })._id;
  };

  beforeAll(async () => {
    testApp = await createTestApp();
    userModel = testApp.app.get<Model<User>>(getModelToken(User.name));
    orderModel = testApp.app.get<Model<Order>>(getModelToken(Order.name));
    await userModel.init(); // espera a que exista el índice único del email
  }, STARTUP_TIMEOUT);

  // Cada test empieza sin usuarios ni pedidos.
  beforeEach(async () => {
    await Promise.all([userModel.deleteMany({}), orderModel.deleteMany({})]);
  });

  afterAll(async () => {
    await testApp?.close();
  });

  describe('POST /users', () => {
    it('crea un usuario y normaliza los datos', async () => {
      const res = await api()
        .post('/users')
        .send({ name: '  Ana ', email: ' ANA@Example.com ' })
        .expect(201);

      expect(res.body).toMatchObject(ana);
      expect(res.body).toHaveProperty('_id');
      expect(res.body).toHaveProperty('createdAt');
    });

    it.each([
      ['falta el nombre', { email: ana.email }],
      ['el nombre está en blanco', { ...ana, name: '   ' }],
      ['el email no es válido', { ...ana, email: 'no-es-un-email' }],
      ['sobra un campo', { ...ana, admin: true }],
    ])('responde 400 si %s', async (_caso, body) => {
      await api().post('/users').send(body).expect(400);
      expect(await userModel.countDocuments()).toBe(0);
    });

    it('responde 409 si el email ya existe, aunque cambien las mayúsculas', async () => {
      await createUser();
      await api()
        .post('/users')
        .send({ name: 'Otra', email: 'ANA@example.com' })
        .expect(409);
    });
  });

  describe('GET /users', () => {
    it('devuelve todos los usuarios', async () => {
      await createUser();
      await createUser({ name: 'Luis', email: 'luis@example.com' });

      const res = await api().get('/users').expect(200);
      expect(res.body).toHaveLength(2);
    });

    it('devuelve un usuario por su id', async () => {
      const id = await createUser();
      const res = await api().get(`/users/${id}`).expect(200);
      expect(res.body).toMatchObject({ _id: id, ...ana });
    });

    it('responde 404 si no existe y 400 si el id no es válido', async () => {
      await api().get(`/users/${unknownId}`).expect(404);
      await api().get('/users/abc').expect(400);
    });
  });

  describe('PATCH /users/:id', () => {
    it('cambia solo los campos enviados', async () => {
      const id = await createUser();
      const res = await api()
        .patch(`/users/${id}`)
        .send({ name: 'Ana María' })
        .expect(200);
      expect(res.body).toMatchObject({ name: 'Ana María', email: ana.email });
    });

    it('responde 400 si un campo es null', async () => {
      const id = await createUser();
      await api().patch(`/users/${id}`).send({ name: null }).expect(400);
    });

    it('responde 409 si el email nuevo es de otro usuario', async () => {
      await createUser();
      const id = await createUser({ name: 'Luis', email: 'luis@example.com' });
      await api()
        .patch(`/users/${id}`)
        .send({ email: 'ANA@example.com' })
        .expect(409);
    });

    it('responde 404 si no existe', async () => {
      await api().patch(`/users/${unknownId}`).send({ name: 'X' }).expect(404);
    });
  });

  describe('DELETE /users/:id', () => {
    it('borra el usuario', async () => {
      const id = await createUser();
      await api().delete(`/users/${id}`).expect(204);
      await api().get(`/users/${id}`).expect(404);
    });

    it('responde 404 si no existe', async () => {
      await api().delete(`/users/${unknownId}`).expect(404);
    });

    it('responde 409 si tiene pedidos, aunque estén cancelados', async () => {
      const id = await createUser();
      const items = [{ product: 'Teclado', quantity: 1, unitPriceCents: 1999 }];
      const order = await api()
        .post('/orders')
        .send({ userId: id, items })
        .expect(201);
      const orderId = (order.body as { _id: string })._id;

      await api().delete(`/users/${id}`).expect(409);
      await api()
        .patch(`/orders/${orderId}`)
        .send({ status: 'cancelled' })
        .expect(200);
      await api().delete(`/users/${id}`).expect(409);
      await api().get(`/users/${id}`).expect(200); // sigue existiendo

      // Sin pedidos ya se puede borrar.
      await api().delete(`/orders/${orderId}`).expect(204);
      await api().delete(`/users/${id}`).expect(204);
    });

    it('no le afectan los pedidos de otros usuarios', async () => {
      const id = await createUser();
      const otherId = await createUser({
        name: 'Luis',
        email: 'luis@example.com',
      });
      const items = [{ product: 'Teclado', quantity: 1, unitPriceCents: 1999 }];
      await api().post('/orders').send({ userId: otherId, items }).expect(201);

      await api().delete(`/users/${id}`).expect(204);
    });
  });
});
