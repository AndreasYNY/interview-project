import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Quiz } from './entities/quiz.entity';

@Injectable()
export class QuizSeeder implements OnApplicationBootstrap {
  constructor(@InjectRepository(Quiz) private quizRepo: Repository<Quiz>) {}

  async onApplicationBootstrap() {
    const exists = await this.quizRepo.count();
    if (exists > 0) return; // only seed once

    await this.quizRepo.save({
      title: 'JavaScript Fundamentals',
      description: 'Test your JS knowledge',
      timeLimitSeconds: 3600,
      questions: [
        {
          text: 'What does typeof null return?',
          options: ['null', 'object', 'undefined', 'string'],
          correctOption: 1,
          points: 10,
          order: 0,
        },
        {
          text: 'Which method removes the last element of an array?',
          options: ['pop()', 'push()', 'shift()', 'splice()'],
          correctOption: 0,
          points: 10,
          order: 1,
        },
        {
          text: 'Which keyword declares a block-scoped variable?',
          options: ['var', 'let', 'static', 'global'],
          correctOption: 1,
          points: 10,
          order: 2,
        },
        {
          text: 'What does Array.prototype.map() return?',
          options: ['The original array', 'A new array', 'A number', 'A promise'],
          correctOption: 1,
          points: 10,
          order: 3,
        },
        {
          text: 'Which operator checks value and type equality?',
          options: ['==', '=', '===', '!='],
          correctOption: 2,
          points: 10,
          order: 4,
        },
        {
          text: 'What is a Promise used for?',
          options: ['Styling DOM nodes', 'Handling async work', 'Declaring CSS', 'Creating arrays only'],
          correctOption: 1,
          points: 10,
          order: 5,
        },
      ],
    });
  }
}
