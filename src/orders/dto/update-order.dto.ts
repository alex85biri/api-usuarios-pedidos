import { IsEnum } from 'class-validator';
import { OrderStatus } from '../schemas/order.schema';

// De un pedido ya hecho solo se puede cambiar el estado.
export class UpdateOrderDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;
}
