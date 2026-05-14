import { InputType, Field, ID, Int, ObjectType } from '@nestjs/graphql';

@InputType()
@ObjectType('Answer')
export class AnswerInput {
  @Field(() => ID)
  questionId!: string;

  @Field(() => Int)
  selectedOption!: number;
}

@InputType()
export class SubmitAttemptInput {
  @Field(() => ID)
  attemptId!: string;

  @Field(() => ID)
  quizId!: string;

  @Field(() => [AnswerInput])
  answers!: AnswerInput[];
}
