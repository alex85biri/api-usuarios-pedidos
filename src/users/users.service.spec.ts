import { ConflictException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { mongo, Types } from 'mongoose';
import { Order } from '../orders/schemas/order.schema';
import { User } from './schemas/user.schema';
import { UsersService } from './users.service';

// Mongoose devuelve consultas que se ejecutan con .exec(); esto las imita.
const query = (result: unknown) => ({
  exec: jest.fn().mockResolvedValue(result),
});

describe('UsersService', () => {
  const id = new Types.ObjectId();
  const ana = { _id: id, name: 'Ana', email: 'ana@example.com' };

  // Modelo simulado: estos tests no usan ninguna base de datos.
  const userModel = {
    create: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn(),
  };
  const orderModel = { exists: jest.fn() };
  let service: UsersService;

  beforeEach(async () => {
    jest.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: getModelToken(Order.name), useValue: orderModel },
      ],
    }).compile();
    service = module.get(UsersService);
  });

  it('devuelve el usuario si existe', async () => {
    userModel.findById.mockReturnValue(query(ana));

    await expect(service.findOne(id)).resolves.toEqual(ana);
    expect(userModel.findById).toHaveBeenCalledWith(id);
  });

  it('lanza NotFoundException si el usuario no existe', async () => {
    userModel.findById.mockReturnValue(query(null));
    userModel.findByIdAndUpdate.mockReturnValue(query(null));

    await expect(service.findOne(id)).rejects.toThrow(NotFoundException);
    await expect(service.update(id, { name: 'Eva' })).rejects.toThrow(
      NotFoundException,
    );
    await expect(service.remove(id)).rejects.toThrow(NotFoundException);
  });

  it('borra el usuario si no tiene pedidos', async () => {
    userModel.findById.mockReturnValue(query(ana));
    userModel.findByIdAndDelete.mockReturnValue(query(ana));
    orderModel.exists.mockReturnValue(query(null));

    await service.remove(id);
    expect(userModel.findByIdAndDelete).toHaveBeenCalledWith(id);
  });

  it('no borra el usuario si tiene pedidos', async () => {
    userModel.findById.mockReturnValue(query(ana));
    orderModel.exists.mockReturnValue(query({ _id: new Types.ObjectId() }));

    await expect(service.remove(id)).rejects.toThrow(ConflictException);
    expect(orderModel.exists).toHaveBeenCalledWith({ userId: id });
    expect(userModel.findByIdAndDelete).not.toHaveBeenCalled();
  });

  it('convierte el error de email repetido en ConflictException', async () => {
    userModel.create.mockRejectedValue(
      new mongo.MongoServerError({ message: 'duplicate key', code: 11000 }),
    );

    await expect(
      service.create({ name: 'Ana', email: 'ana@example.com' }),
    ).rejects.toThrow(ConflictException);
  });

  it('no oculta los demás errores de la base de datos', async () => {
    const error = new Error('sin conexión');
    userModel.create.mockRejectedValue(error);

    await expect(
      service.create({ name: 'Ana', email: 'ana@example.com' }),
    ).rejects.toBe(error);
  });
});
