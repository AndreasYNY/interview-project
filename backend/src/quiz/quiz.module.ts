import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Question } from './entities/question.entity';
import { Quiz } from './entities/quiz.entity';
import { QuizResolver } from './quiz.resolver';
import { QuizSeeder } from './quiz.seeder';
import { QuizService } from './quiz.service';

@Module({
  imports: [TypeOrmModule.forFeature([Quiz, Question])],
  providers: [QuizResolver, QuizService, QuizSeeder],
  exports: [QuizService],
})
export class QuizModule {}
