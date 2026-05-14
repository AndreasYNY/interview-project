import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Quiz } from './entities/quiz.entity';
import { Repository } from 'typeorm';
import { Question } from './entities/question.entity';
import { CreateQuizInput, UpdateQuizInput } from './dto/quiz.input';
import { User } from 'src/users/entities/user.entity';

@Injectable()
export class QuizService {
  constructor(
    @InjectRepository(Quiz) private quizRepo: Repository<Quiz>,
    @InjectRepository(Question) private questionRepo: Repository<Question>,
  ) {}

  findAll(): Promise<Quiz[]> {
    return this.quizRepo.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Quiz> {
    const quiz = await this.quizRepo.findOne({ where: { id } });
    if (!quiz) throw new NotFoundException('Quiz not found');
    quiz.questions = [...(quiz.questions ?? [])].sort((a, b) => a.order - b.order);
    return quiz;
  }

  async create(input: CreateQuizInput, owner: User): Promise<Quiz> {
    const quiz = this.quizRepo.create({
      title: input.title,
      description: input.description ?? '',
      timeLimitSeconds: input.timeLimitSeconds,
      owner,
      ownerId: owner.id,
      questions: this.toQuestions(input.questions),
    });
    return this.quizRepo.save(quiz);
  }

  async update(id: string, input: UpdateQuizInput): Promise<Quiz> {
    const quiz = await this.findOne(id);
    await this.questionRepo.delete({ quiz: { id } });

    quiz.title = input.title;
    quiz.description = input.description ?? '';
    quiz.timeLimitSeconds = input.timeLimitSeconds;
    quiz.questions = this.toQuestions(input.questions);

    return this.quizRepo.save(quiz);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.quizRepo.delete(id);
    return (result.affected ?? 0) > 0;
  }

  private toQuestions(questions: CreateQuizInput['questions']): Question[] {
    return [...questions]
      .sort((a, b) => a.order - b.order)
      .map((q, index) =>
        this.questionRepo.create({
          text: q.text,
          options: q.options,
          correctOption: q.correctOption,
          points: q.points,
          order: index,
        }),
      );
  }
}
