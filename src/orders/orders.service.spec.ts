import { ConflictException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';
import { UsersService } from '../users/users.service';
import { OrdersService } from './orders.service';
import { Order, OrderStatus } from './schemas/order.schema';

// Mongoose devuelve consultas que se ejecutan con .exec(); esto las imita.
const query = (result: unknown) => ({
  exec: jest.fn().mockResolvedValue(result),
});

describe('OrdersService', () => {
  const userId = new Types.ObjectId();
  const items = [
    { product: 'Teclado', quantity: 2, unitPriceCents: 1999 },
    { product: 'Ratón', quantity: 1, unitPriceCents: 1050 },
  ];

  // Ni la base de datos ni UsersService son reales en estos tests.
  const orderModel = {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findOneAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn(),
  };
  const usersService = { findOne: jest.fn() };
  let service: OrdersService;

  beforeEach(async () => {
    jest.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: getModelToken(Order.name), useValue: orderModel },
        { provide: UsersService, useValue: usersService },
      ],
    }).compile();
    service = module.get(OrdersService);
  });

  it('calcula el total sumando cantidad por precio de cada línea', async () => {
    await service.create({ userId: userId.toString(), items });

    // 2 x 19,99 € + 1 x 10,50 € = 50,48 €
    expect(orderModel.create).toHaveBeenCalledWith({
      userId,
      items,
      totalCents: 5048,
    });
  });

  it('no guarda el pedido si el usuario no existe', async () => {
    usersService.findOne.mockRejectedValue(new NotFoundException());

    await expect(
      service.create({ userId: userId.toString(), items }),
    ).rejects.toThrow(NotFoundException);
    expect(orderModel.create).not.toHaveBeenCalled();
  });

  it('filtra por usuario solo si se indica', async () => {
    orderModel.find.mockReturnValue(query([]));

    await service.findAll({});
    expect(orderModel.find).toHaveBeenLastCalledWith({});

    await service.findAll({ userId: userId.toString() });
    expect(orderModel.find).toHaveBeenLastCalledWith({ userId });
  });

  it('filtra por estado, solo o junto con el usuario', async () => {
    orderModel.find.mockReturnValue(query([]));

    await service.findAll({ status: OrderStatus.Paid });
    expect(orderModel.find).toHaveBeenLastCalledWith({
      status: OrderStatus.Paid,
    });

    await service.findAll({
      userId: userId.toString(),
      status: OrderStatus.Paid,
    });
    expect(orderModel.find).toHaveBeenLastCalledWith({
      userId,
      status: OrderStatus.Paid,
    });
  });

  it('no modifica el pedido si el cambio de estado no está permitido', async () => {
    orderModel.findById.mockReturnValue(
      query({ status: OrderStatus.Cancelled }),
    );

    await expect(
      service.update(new Types.ObjectId(), { status: OrderStatus.Shipped }),
    ).rejects.toThrow(ConflictException);
    expect(orderModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('lanza ConflictException si otra petición cambia el pedido a la vez', async () => {
    const id = new Types.ObjectId();
    orderModel.findById.mockReturnValue(query({ status: OrderStatus.Paid }));
    orderModel.findOneAndUpdate.mockReturnValue(query(null));

    await expect(
      service.update(id, { status: OrderStatus.Shipped }),
    ).rejects.toThrow(ConflictException);
    expect(orderModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: id, status: OrderStatus.Paid },
      { status: OrderStatus.Shipped },
      expect.anything(),
    );
  });

  it('lanza NotFoundException si el pedido no existe', async () => {
    const id = new Types.ObjectId();
    orderModel.findById.mockReturnValue(query(null));
    orderModel.findByIdAndDelete.mockReturnValue(query(null));

    await expect(service.findOne(id)).rejects.toThrow(NotFoundException);
    await expect(
      service.update(id, { status: OrderStatus.Paid }),
    ).rejects.toThrow(NotFoundException);
    await expect(service.remove(id)).rejects.toThrow(NotFoundException);
  });
});
