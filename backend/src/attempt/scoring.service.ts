import { Injectable } from '@nestjs/common';
import { Quiz } from 'src/quiz/entities/quiz.entity';
import { AnswerInput } from './dto/submit-attempt.input';

@Injectable()
export class ScoringService {
  score(quiz: Quiz, answers: AnswerInput[]) {
    const answerMap = new Map(
      answers.map((a) => [a.questionId, a.selectedOption]),
    );

    const breakdown = quiz.questions.map((q) => {
      const selected = answerMap.get(q.id) ?? -1;
      const isCorrect = selected === q.correctOption;
      return {
        questionId: q.id,
        questionText: q.text,
        options: q.options,
        selectedOption: selected,
        correctOption: q.correctOption,
        isCorrect,
        points: q.points,
        earnedPoints: isCorrect ? q.points : 0,
      };
    });

    const score = breakdown.reduce((sum, b) => sum + b.earnedPoints, 0);
    const maxScore = breakdown.reduce((sum, b) => sum + b.points, 0);
    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    const category = this.getCategory(percentage);

    return { breakdown, score, maxScore, percentage, category };
  }

  private getCategory(percentage: number): string {
    if (percentage >= 90) return 'Expert';
    if (percentage >= 70) return 'Advanced';
    if (percentage >= 40) return 'Intermediate';
    return 'Beginner';
  }
}
