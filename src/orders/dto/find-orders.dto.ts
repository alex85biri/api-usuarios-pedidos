import { IsMongoId, IsOptional } from 'class-validator';

export class FindOrdersDto {
  @IsOptional()
  @IsMongoId()
  userId?: string;
}
