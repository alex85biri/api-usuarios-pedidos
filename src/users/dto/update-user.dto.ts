import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto';

// Los mismos campos y reglas que CreateUserDto, pero todos opcionales.
// Con `skipNullProperties: false` un campo puede faltar, pero no valer null.
export class UpdateUserDto extends PartialType(CreateUserDto, {
  skipNullProperties: false,
}) {}
