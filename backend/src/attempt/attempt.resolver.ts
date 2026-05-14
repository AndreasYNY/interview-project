import { UseGuards } from '@nestjs/common';
import { Mutation, Args, ID, Resolver, Query } from '@nestjs/graphql';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { User } from 'src/users/entities/user.entity';
import { AnswerInput, SubmitAttemptInput } from './dto/submit-attempt.input';
import { Attempt } from './entities/attempt.entity';
import { AttemptService } from './attempt.service';

@Resolver(() => Attempt)
@UseGuards(JwtAuthGuard)
export class AttemptResolver {
  constructor(private attemptService: AttemptService) {}

  @Mutation(() => Attempt)
  startAttempt(
    @Args('quizId', { type: () => ID }) quizId: string,
    @CurrentUser() user: User,
  ): Promise<Attempt> {
    return this.attemptService.start(user, quizId);
  }

  @Mutation(() => Attempt)
  resumeAttempt(
    @Args('attemptId', { type: () => ID }) attemptId: string,
    @CurrentUser() user: User,
  ): Promise<Attempt> {
    return this.attemptService.resume(user, attemptId);
  }

  @Mutation(() => Attempt)
  saveProgress(
    @Args('attemptId', { type: () => ID }) attemptId: string,
    @Args('answers', { type: () => [AnswerInput] }) answers: AnswerInput[],
    @CurrentUser() user: User,
  ): Promise<Attempt> {
    return this.attemptService.saveProgress(user, attemptId, answers);
  }

  @Mutation(() => Attempt)
  submitAttempt(
    @Args('input') input: SubmitAttemptInput,
    @CurrentUser() user: User,
  ): Promise<Attempt> {
    return this.attemptService.submit(user, input);
  }

  @Query(() => [Attempt])
  myAttempts(@CurrentUser() user: User): Promise<Attempt[]> {
    return this.attemptService.findByUser(user.id);
  }

  @Query(() => Attempt)
  attempt(
    @Args('id', { type: () => ID }) id: string,
    @CurrentUser() user: User,
  ): Promise<Attempt> {
    return this.attemptService.findOne(id, user.id);
  }

  @Query(() => Attempt, { nullable: true })
  activeAttempt(
    @Args('quizId', { type: () => ID }) quizId: string,
    @CurrentUser() user: User,
  ): Promise<Attempt | null> {
    return this.attemptService.activeAttempt(user.id, quizId);
  }
}
