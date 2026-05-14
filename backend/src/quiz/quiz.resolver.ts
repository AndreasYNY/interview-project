import { UseGuards } from '@nestjs/common';
import { Args, ID, Resolver, Query, Mutation } from '@nestjs/graphql';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { User } from 'src/users/entities/user.entity';
import { CreateQuizInput, QuizEditor, UpdateQuizInput } from './dto/quiz.input';
import { Quiz } from './entities/quiz.entity';
import { QuizService } from './quiz.service';

@Resolver(() => Quiz)
@UseGuards(JwtAuthGuard) // all quiz queries require auth
export class QuizResolver {
  constructor(private quizService: QuizService) {}

  @Query(() => [Quiz])
  quizzes(): Promise<Quiz[]> {
    return this.quizService.findAll();
  }

  @Query(() => Quiz)
  quiz(@Args('id', { type: () => ID }) id: string): Promise<Quiz> {
    return this.quizService.findOne(id);
  }

  @Query(() => QuizEditor)
  async quizForEdit(@Args('id', { type: () => ID }) id: string): Promise<QuizEditor> {
    const quiz = await this.quizService.findOne(id);
    return quiz as QuizEditor;
  }

  @Mutation(() => Quiz)
  createQuiz(
    @Args('input') input: CreateQuizInput,
    @CurrentUser() user: User,
  ): Promise<Quiz> {
    return this.quizService.create(input, user);
  }

  @Mutation(() => Quiz)
  updateQuiz(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: UpdateQuizInput,
  ): Promise<Quiz> {
    return this.quizService.update(id, input);
  }

  @Mutation(() => Boolean)
  deleteQuiz(@Args('id', { type: () => ID }) id: string): Promise<boolean> {
    return this.quizService.delete(id);
  }
}
