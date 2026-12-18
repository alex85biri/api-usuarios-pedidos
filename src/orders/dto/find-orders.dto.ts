import { IsEnum, IsMongoId, IsOptional } from 'class-validator';
import { OrderStatus } from '../schemas/order.schema';

// Filtros de la URL, por ejemplo GET /orders?userId=...
export class FindOrdersDto {
  @IsOptional()
  @IsMongoId()
  userId?: string;

  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;
}
