import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type SessionDocument = SessionEntity & Document;

@Schema({ timestamps: true })
export class SessionEntity {
  @Prop({ required: true, unique: true })
  sessionId: string;

  @Prop({ required: true })
  playerId: string;

  @Prop({ required: true })
  gameCode: string;

  @Prop({ required: true })
  operatorCode: string;

  @Prop({ required: true })
  balance: number;

  @Prop({ required: true })
  currency: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop()
  expiresAt: Date;
}

export const SessionSchema = SchemaFactory.createForClass(SessionEntity);
