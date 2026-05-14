import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class AnswerResult {
  @Field()
  questionId!: string;

  @Field()
  questionText!: string;

  @Field(() => [String])
  options!: string[];

  @Field(() => Int)
  selectedOption!: number;

  @Field(() => Int)
  correctOption!: number;

  @Field()
  isCorrect!: boolean;

  @Field(() => Int)
  points!: number;

  @Field(() => Int)
  earnedPoints!: number;
}
