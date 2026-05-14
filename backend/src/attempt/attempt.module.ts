import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Attempt } from './entities/attempt.entity';
import { Quiz } from 'src/quiz/entities/quiz.entity';
import { ScoringService } from './scoring.service';
import { AttemptService } from './attempt.service';
import { AttemptResolver } from './attempt.resolver';
import { ReportController } from './report.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Attempt, Quiz])],
  controllers: [ReportController],
  providers: [AttemptResolver, AttemptService, ScoringService],
})
export class AttemptModule {}
