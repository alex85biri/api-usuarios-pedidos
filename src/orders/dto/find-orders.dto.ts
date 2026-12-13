import { IsMongoId, IsOptional } from 'class-validator';

// Filtros de la URL, por ejemplo GET /orders?userId=...
export class FindOrdersDto {
  @IsOptional()
  @IsMongoId()
  userId?: string;
}
