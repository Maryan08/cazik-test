import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type PlayerDocument = Player & Document;

@Schema({ timestamps: true })
export class Player {
  @Prop({ required: true, unique: true })
  username: string;

  @Prop({ required: true })
  password: string;

  @Prop({ required: true, default: 1000 })
  balance: number;

  @Prop({ required: true, default: 'USD' })
  currency: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const PlayerSchema = SchemaFactory.createForClass(Player);