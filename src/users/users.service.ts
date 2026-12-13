import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, mongo, Types } from 'mongoose';
import { Order } from '../orders/schemas/order.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User, UserDocument } from './schemas/user.schema';

// Código con el que MongoDB avisa de que se ha repetido un valor único.
const DUPLICATE_KEY = 11000;

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Order.name) private readonly orderModel: Model<Order>,
  ) {}

  async create(dto: CreateUserDto): Promise<UserDocument> {
    try {
      return await this.userModel.create(dto);
    } catch (error) {
      throw this.translateError(error);
    }
  }

  async findAll(): Promise<UserDocument[]> {
    return this.userModel.find().exec();
  }

  async findOne(id: Types.ObjectId): Promise<UserDocument> {
    return this.ensureFound(await this.userModel.findById(id).exec(), id);
  }

  async update(id: Types.ObjectId, dto: UpdateUserDto): Promise<UserDocument> {
    try {
      const user = await this.userModel
        .findByIdAndUpdate(id, dto, {
          returnDocument: 'after',
          runValidators: true,
        })
        .exec();
      return this.ensureFound(user, id);
    } catch (error) {
      throw this.translateError(error);
    }
  }

  async remove(id: Types.ObjectId): Promise<void> {
    await this.findOne(id); // lanza un 404 si no existe

    // Cuenta cualquier pedido, también los cancelados.
    if (await this.orderModel.exists({ userId: id }).exec()) {
      throw new ConflictException(
        'No se puede borrar un usuario que tiene pedidos',
      );
    }
    await this.userModel.findByIdAndDelete(id).exec();
  }

  private ensureFound(
    user: UserDocument | null,
    id: Types.ObjectId,
  ): UserDocument {
    if (!user) {
      throw new NotFoundException(`No existe el usuario ${id.toString()}`);
    }
    return user;
  }

  // Convierte el error de email repetido en un 409; el resto los deja igual.
  private translateError(error: unknown): unknown {
    if (
      error instanceof mongo.MongoServerError &&
      error.code === DUPLICATE_KEY
    ) {
      return new ConflictException('Ya existe un usuario con ese email');
    }
    return error;
  }
}
