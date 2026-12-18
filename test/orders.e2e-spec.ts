import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import request from 'supertest';
import { Order, OrderStatus } from './../src/orders/schemas/order.schema';
import { User } from './../src/users/schemas/user.schema';
import { createTestApp, STARTUP_TIMEOUT, TestApp } from './create-test-app';

describe('Orders (e2e)', () => {
  const unknownId = '507f1f77bcf86cd799439011';
  const teclado = { product: 'Teclado', quantity: 2, unitPriceCents: 1999 };
  const raton = { product: 'Ratón', quantity: 1, unitPriceCents: 1050 };
  let testApp: TestApp;
  let orderModel: Model<Order>;
  let userModel: Model<User>;
  let anaId: string;
  let luisId: string;

  const api = () => request(testApp.app.getHttpServer());
  const create = async (path: string, data: object): Promise<string> => {
    const res = await api().post(path).send(data).expect(201);
    return (res.body as { _id: string })._id;
  };

  beforeAll(async () => {
    testApp = await createTestApp();
    orderModel = testApp.app.get<Model<Order>>(getModelToken(Order.name));
    userModel = testApp.app.get<Model<User>>(getModelToken(User.name));
  }, STARTUP_TIMEOUT);

  // Cada test empieza con dos usuarios y ningún pedido.
  beforeEach(async () => {
    await Promise.all([orderModel.deleteMany({}), userModel.deleteMany({})]);
    anaId = await create('/users', { name: 'Ana', email: 'ana@example.com' });
    luisId = await create('/users', {
      name: 'Luis',
      email: 'luis@example.com',
    });
  });

  afterAll(async () => {
    await testApp?.close();
  });

  describe('POST /orders', () => {
    it('crea un pedido pendiente con el total calculado', async () => {
      const res = await api()
        .post('/orders')
        .send({ userId: anaId, items: [teclado, raton] })
        .expect(201);

      expect(res.body).toMatchObject({
        userId: anaId,
        items: [teclado, raton],
        totalCents: 5048,
        status: 'pending',
      });
    });

    it('responde 404 si el usuario no existe', async () => {
      await api()
        .post('/orders')
        .send({ userId: unknownId, items: [teclado] })
        .expect(404);
      expect(await orderModel.countDocuments()).toBe(0);
    });

    it.each([
      ['el id de usuario no es válido', { userId: 'abc' }],
      ['no hay líneas', { items: [] }],
      ['las líneas no son una lista', { items: teclado }],
      ['una línea es null', { items: [null] }],
      ['la cantidad es cero', { items: [{ ...teclado, quantity: 0 }] }],
      [
        'el precio tiene decimales',
        { items: [{ ...teclado, unitPriceCents: 19.99 }] },
      ],
      [
        'el precio es negativo',
        { items: [{ ...teclado, unitPriceCents: -1 }] },
      ],
      ['el cliente intenta fijar el total', { totalCents: 1 }],
    ])('responde 400 si %s', async (_caso, cambios) => {
      await api()
        .post('/orders')
        .send({ userId: anaId, items: [teclado], ...cambios })
        .expect(400);
      expect(await orderModel.countDocuments()).toBe(0);
    });
  });

  describe('GET /orders', () => {
    it('devuelve todos los pedidos o solo los de un usuario', async () => {
      await create('/orders', { userId: anaId, items: [teclado] });
      const id = await create('/orders', { userId: luisId, items: [raton] });

      const all = await api().get('/orders').expect(200);
      expect(all.body).toHaveLength(2);

      const deLuis = await api().get(`/orders?userId=${luisId}`).expect(200);
      expect(deLuis.body).toHaveLength(1);
      expect(deLuis.body).toMatchObject([{ _id: id, userId: luisId }]);
    });

    it('responde 400 si el filtro no es un id válido', async () => {
      await api().get('/orders?userId=abc').expect(400);
      await api().get('/orders?userId=').expect(400);
    });

    it('filtra por estado, solo o junto con el usuario', async () => {
      await create('/orders', { userId: anaId, items: [teclado] });
      const anaPaid = await create('/orders', {
        userId: anaId,
        items: [raton],
      });
      const luisPaid = await create('/orders', {
        userId: luisId,
        items: [raton],
      });
      for (const id of [anaPaid, luisPaid]) {
        await api().patch(`/orders/${id}`).send({ status: 'paid' }).expect(200);
      }

      const paid = await api().get('/orders?status=paid').expect(200);
      expect(paid.body).toHaveLength(2);

      const pending = await api().get('/orders?status=pending').expect(200);
      expect(pending.body).toHaveLength(1);

      const anaSoloPaid = await api()
        .get(`/orders?userId=${anaId}&status=paid`)
        .expect(200);
      expect(anaSoloPaid.body).toMatchObject([{ _id: anaPaid }]);
    });

    it('responde 400 si el estado del filtro no existe', async () => {
      await api().get('/orders?status=enviado').expect(400);
      await api().get('/orders?status=').expect(400);
    });

    it('devuelve un pedido por su id', async () => {
      const id = await create('/orders', { userId: anaId, items: [teclado] });
      const res = await api().get(`/orders/${id}`).expect(200);
      expect(res.body).toMatchObject({ _id: id, totalCents: 3998 });
    });

    it('responde 404 si no existe y 400 si el id no es válido', async () => {
      await api().get(`/orders/${unknownId}`).expect(404);
      await api().get('/orders/abc').expect(400);
    });
  });

  describe('PATCH /orders/:id', () => {
    it('cambia el estado', async () => {
      const id = await create('/orders', { userId: anaId, items: [teclado] });
      const res = await api()
        .patch(`/orders/${id}`)
        .send({ status: 'paid' })
        .expect(200);
      expect(res.body).toMatchObject({ status: 'paid', totalCents: 3998 });
    });

    // Las 16 combinaciones posibles, escritas aparte del código para que el
    // test detecte si alguien cambia la tabla de transiciones sin querer.
    const permitidos = [
      'pending > paid',
      'pending > cancelled',
      'paid > shipped',
      'paid > cancelled',
    ];
    const estados = Object.values(OrderStatus);
    const casos = estados.flatMap((desde) =>
      estados.map((hasta) => ({
        desde,
        hasta,
        codigo: permitidos.includes(`${desde} > ${hasta}`) ? 200 : 409,
      })),
    );

    it.each(casos)(
      'de $desde a $hasta responde $codigo',
      async ({ desde, hasta, codigo }) => {
        const id = await create('/orders', { userId: anaId, items: [teclado] });
        await orderModel.updateOne({ _id: id }, { status: desde });

        await api()
          .patch(`/orders/${id}`)
          .send({ status: hasta })
          .expect(codigo);

        const order = await orderModel.findById(id).orFail();
        expect(order.status).toBe(codigo === 200 ? hasta : desde);
      },
    );

    it('responde 400 si el estado no existe o se cambia otro campo', async () => {
      const id = await create('/orders', { userId: anaId, items: [teclado] });
      await api().patch(`/orders/${id}`).send({ status: 'roto' }).expect(400);
      await api()
        .patch(`/orders/${id}`)
        .send({ status: 'paid', totalCents: 1 })
        .expect(400);
    });

    it('responde 404 si no existe', async () => {
      await api()
        .patch(`/orders/${unknownId}`)
        .send({ status: 'paid' })
        .expect(404);
    });
  });

  describe('DELETE /orders/:id', () => {
    it('borra el pedido', async () => {
      const id = await create('/orders', { userId: anaId, items: [teclado] });
      await api().delete(`/orders/${id}`).expect(204);
      await api().get(`/orders/${id}`).expect(404);
    });

    it('responde 404 si no existe', async () => {
      await api().delete(`/orders/${unknownId}`).expect(404);
    });
  });
});
