import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Quiz } from './quiz.entity';

@Entity()
@ObjectType()
export class Question {
  @PrimaryGeneratedColumn('uuid')
  @Field(() => ID)
  id!: string;

  @Column()
  @Field()
  text!: string;

  @Column('jsonb')
  @Field(() => [String])
  options!: string[];

  @Column()
  correctOption!: number;

  @Column()
  @Field(() => Int)
  points!: number;

  @Column({ default: 0 })
  @Field(() => Int)
  order!: number;

  @ManyToOne(() => Quiz, (q) => q.questions, { onDelete: 'CASCADE' })
  quiz!: Quiz;
}
