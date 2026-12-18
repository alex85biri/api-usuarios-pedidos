import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UsersService } from '../users/users.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { FindOrdersDto } from './dto/find-orders.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { ALLOWED_TRANSITIONS } from './order-transitions';
import { Order, OrderDocument, OrderStatus } from './schemas/order.schema';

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

  async findAll({ userId, status }: FindOrdersDto): Promise<OrderDocument[]> {
    const filter: { userId?: Types.ObjectId; status?: OrderStatus } = {};
    if (userId) filter.userId = new Types.ObjectId(userId);
    if (status) filter.status = status;
    return this.orderModel.find(filter).exec();
  }

  async findOne(id: Types.ObjectId): Promise<OrderDocument> {
    return this.ensureFound(await this.orderModel.findById(id).exec(), id);
  }

  async update(
    id: Types.ObjectId,
    dto: UpdateOrderDto,
  ): Promise<OrderDocument> {
    const { status } = await this.findOne(id); // lanza un 404 si no existe

    if (!ALLOWED_TRANSITIONS[status].includes(dto.status)) {
      throw new ConflictException(
        `Un pedido "${status}" no puede pasar a "${dto.status}"`,
      );
    }

    // Busca también por el estado que acabamos de leer: si otra petición lo
    // ha cambiado mientras tanto, no encuentra el pedido y no lo modifica.
    const updated = await this.orderModel
      .findOneAndUpdate({ _id: id, status }, dto, {
        returnDocument: 'after',
        runValidators: true,
      })
      .exec();
    if (!updated) {
      throw new ConflictException(
        'El pedido ha cambiado mientras se actualizaba, vuelve a intentarlo',
      );
    }
    return updated;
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
