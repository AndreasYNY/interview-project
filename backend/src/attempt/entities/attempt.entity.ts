import { ObjectType, Field, ID, Int, Float } from '@nestjs/graphql';
import { Quiz } from 'src/quiz/entities/quiz.entity';
import { User } from 'src/users/entities/user.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';
import { AnswerResult } from '../dto/answer-result';
import { AnswerInput } from '../dto/submit-attempt.input';
import { AttemptStatus } from '../dto/attempt-status.enum';

@Entity()
@ObjectType()
export class Attempt {
  @PrimaryGeneratedColumn('uuid')
  @Field(() => ID)
  id!: string;

  @ManyToOne(() => User)
  @Field(() => User)
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'uuid' })
  @Field(() => ID)
  userId!: string;

  @ManyToOne(() => Quiz)
  @Field(() => Quiz)
  @JoinColumn({ name: 'quizId' })
  quiz!: Quiz;

  @Column({ type: 'uuid' })
  @Field(() => ID)
  quizId!: string;

  @CreateDateColumn({ type: 'timestamp' })
  @Field()
  startedAt!: Date;

  @Column({ type: 'timestamp' })
  @Field()
  deadlineAt!: Date;

  @Column({ type: 'timestamp', nullable: true })
  @Field(() => Date, { nullable: true })
  submittedAt!: Date | null;

  @Column({ type: 'jsonb', default: [] })
  @Field(() => [AnswerInput])
  partialAnswers!: AnswerInput[];

  @Column({ type: 'jsonb', default: [] })
  @Field(() => [AnswerResult])
  breakdown!: AnswerResult[];

  @Column({ default: 0 })
  @Field(() => Int)
  score!: number;

  @Column({ default: 0 })
  @Field(() => Int)
  maxScore!: number;

  @Column({ type: 'float', default: 0 })
  @Field(() => Float)
  percentage!: number;

  @Column({ default: 'Beginner' })
  @Field()
  category!: string; // Beginner / Intermediate / Advanced / Expert

  @Column({ default: 0 })
  @Field(() => Int)
  disconnects!: number;

  @Column({ type: 'enum', enum: AttemptStatus, default: AttemptStatus.IN_PROGRESS })
  @Field(() => AttemptStatus)
  status!: AttemptStatus;
}
