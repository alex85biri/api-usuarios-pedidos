import { IsEnum, IsMongoId, IsOptional } from 'class-validator';
import { OrderStatus } from '../schemas/order.schema';

export class FindOrdersDto {
  @IsOptional()
  @IsMongoId()
  userId?: string;

  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;
}
