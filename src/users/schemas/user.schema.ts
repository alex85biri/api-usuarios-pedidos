import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

// `timestamps` añade createdAt y updatedAt automáticamente.
@Schema({ timestamps: true, versionKey: false })
export class User {
  @Prop({ required: true })
  name: string;

  // `unique` crea un índice en MongoDB que impide repetir el email.
  @Prop({ required: true, unique: true, lowercase: true })
  email: string;
}

export type UserDocument = HydratedDocument<User>;

export const UserSchema = SchemaFactory.createForClass(User);
