import { ObjectType, Field, ID } from '@nestjs/graphql';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Question } from './question.entity';
import { User } from 'src/users/entities/user.entity';

@Entity()
@ObjectType()
export class Quiz {
  @PrimaryGeneratedColumn('uuid')
  @Field(() => ID)
  id!: string;

  @Column()
  @Field()
  title!: string;

  @Column({ nullable: true })
  @Field({ nullable: true })
  description!: string;

  @Column({ default: 3600 })
  @Field()
  timeLimitSeconds!: number;

  @Column({ type: 'uuid', nullable: true })
  @Field(() => ID, { nullable: true })
  ownerId!: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'ownerId' })
  owner?: User | null;

  @OneToMany(() => Question, (q) => q.quiz, { cascade: true, eager: true })
  @Field(() => [Question])
  questions!: Question[];

  @CreateDateColumn()
  @Field()
  createdAt!: Date;
}
