import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { IsArray, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

@InputType()
export class QuestionInput {
  @Field(() => ID, { nullable: true })
  @IsOptional()
  id?: string;

  @Field()
  @IsString()
  @MinLength(1)
  text!: string;

  @Field(() => [String])
  @IsArray()
  options!: string[];

  @Field(() => Int)
  @IsInt()
  correctOption!: number;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  points!: number;

  @Field(() => Int)
  @IsInt()
  order!: number;
}

@InputType()
export class CreateQuizInput {
  @Field()
  @IsString()
  @MinLength(1)
  title!: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  description?: string;

  @Field(() => Int)
  @IsInt()
  @Min(60)
  timeLimitSeconds!: number;

  @Field(() => [QuestionInput])
  questions!: QuestionInput[];
}

@InputType()
export class UpdateQuizInput extends CreateQuizInput {}

@ObjectType()
export class QuestionEditor {
  @Field(() => ID)
  id!: string;

  @Field()
  text!: string;

  @Field(() => [String])
  options!: string[];

  @Field(() => Int)
  correctOption!: number;

  @Field(() => Int)
  points!: number;

  @Field(() => Int)
  order!: number;
}

@ObjectType()
export class QuizEditor {
  @Field(() => ID)
  id!: string;

  @Field()
  title!: string;

  @Field({ nullable: true })
  description!: string;

  @Field(() => Int)
  timeLimitSeconds!: number;

  @Field(() => [QuestionEditor])
  questions!: QuestionEditor[];
}
