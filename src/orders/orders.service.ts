import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UsersService } from '../users/users.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { FindOrdersDto } from './dto/find-orders.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { Order, OrderDocument } from './schemas/order.schema';

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<Order>,
    private readonly usersService: UsersService,
  ) {}

  async create(dto: CreateOrderDto): Promise<OrderDocument> {
    const userId = new Types.ObjectId(dto.userId);
    await this.usersService.findOne(userId); // lanza un 404 si no existe

    const totalCents = dto.items.reduce(
      (total, item) => total + item.quantity * item.unitPriceCents,
      0,
    );
    return this.orderModel.create({ userId, items: dto.items, totalCents });
  }

  async findAll({ userId }: FindOrdersDto): Promise<OrderDocument[]> {
    const filter = userId ? { userId: new Types.ObjectId(userId) } : {};
    return this.orderModel.find(filter).exec();
  }

  async findOne(id: Types.ObjectId): Promise<OrderDocument> {
    return this.ensureFound(await this.orderModel.findById(id).exec(), id);
  }

  async update(
    id: Types.ObjectId,
    dto: UpdateOrderDto,
  ): Promise<OrderDocument> {
    const order = await this.orderModel
      .findByIdAndUpdate(id, dto, {
        returnDocument: 'after',
        runValidators: true,
      })
      .exec();
    return this.ensureFound(order, id);
  }

  async remove(id: Types.ObjectId): Promise<void> {
    this.ensureFound(await this.orderModel.findByIdAndDelete(id).exec(), id);
  }

  private ensureFound(
    order: OrderDocument | null,
    id: Types.ObjectId,
  ): OrderDocument {
    if (!order) {
      throw new NotFoundException(`No existe el pedido ${id.toString()}`);
    }
    return order;
  }
}
