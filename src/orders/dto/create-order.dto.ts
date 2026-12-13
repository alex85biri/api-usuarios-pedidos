import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Trim } from '../../common/trim.decorator';

export class CreateOrderItemDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  product: string;

  @IsInt()
  @Min(1)
  @Max(1000)
  quantity: number;

  // En céntimos: 1999 son 19,99 €.
  @IsInt()
  @Min(0)
  @Max(100_000_000)
  unitPriceCents: number;
}

// No incluye el total ni el estado: los decide la API, no quien hace el pedido.
export class CreateOrderDto {
  @IsMongoId()
  userId: string;

  // @Type y @ValidateNested hacen que se valide también cada línea.
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[];
}
