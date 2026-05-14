import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Quiz } from 'src/quiz/entities/quiz.entity';
import { User } from 'src/users/entities/user.entity';
import { Repository } from 'typeorm';
import { SubmitAttemptInput } from './dto/submit-attempt.input';
import { Attempt } from './entities/attempt.entity';
import { ScoringService } from './scoring.service';
import { AnswerInput } from './dto/submit-attempt.input';
import { AttemptStatus } from './dto/attempt-status.enum';
import { ChartJSNodeCanvas } from 'chartjs-node-canvas';
import puppeteer from 'puppeteer';

@Injectable()
export class AttemptService {
  private chartCanvas = new ChartJSNodeCanvas({ width: 900, height: 360, backgroundColour: 'white' });

  constructor(
    @InjectRepository(Attempt) private attemptRepo: Repository<Attempt>,
    @InjectRepository(Quiz) private quizRepo: Repository<Quiz>,
    private scoringService: ScoringService,
  ) {}

  async start(user: User, quizId: string): Promise<Attempt> {
    const quiz = await this.quizRepo.findOne({ where: { id: quizId } });
    if (!quiz) throw new NotFoundException('Quiz not found');

    const startedAt = new Date();
    const deadlineAt = new Date(startedAt.getTime() + quiz.timeLimitSeconds * 1000);
    const attempt = this.attemptRepo.create({
      user,
      userId: user.id,
      quiz,
      quizId: quiz.id,
      startedAt,
      deadlineAt,
      partialAnswers: [],
      breakdown: [],
      status: AttemptStatus.IN_PROGRESS,
    });
    return this.attemptRepo.save(attempt);
  }

  async resume(user: User, attemptId: string): Promise<Attempt> {
    const attempt = await this.findOne(attemptId, user.id);
    if (attempt.status !== AttemptStatus.IN_PROGRESS || new Date() > attempt.deadlineAt) {
      attempt.status = AttemptStatus.EXPIRED;
      await this.attemptRepo.save(attempt);
      throw new NotFoundException('Active attempt not found');
    }
    attempt.disconnects += 1;
    return this.attemptRepo.save(attempt);
  }

  async saveProgress(user: User, attemptId: string, answers: AnswerInput[]): Promise<Attempt> {
    const attempt = await this.findOne(attemptId, user.id);
    if (attempt.status !== AttemptStatus.IN_PROGRESS) return attempt;
    attempt.partialAnswers = answers;
    return this.attemptRepo.save(attempt);
  }

  async submit(user: User, input: SubmitAttemptInput): Promise<Attempt> {
    const attempt = await this.findOne(input.attemptId, user.id);
    if (attempt.quizId !== input.quizId) throw new ForbiddenException('Attempt does not match quiz');
    const quiz = attempt.quiz;

    const result = this.scoringService.score(quiz, input.answers);

    attempt.partialAnswers = input.answers;
    attempt.breakdown = result.breakdown;
    attempt.score = result.score;
    attempt.maxScore = result.maxScore;
    attempt.percentage = result.percentage;
    attempt.category = result.category;
    attempt.submittedAt = new Date();
    attempt.status =
      attempt.submittedAt.getTime() > attempt.deadlineAt.getTime()
        ? AttemptStatus.EXPIRED
        : AttemptStatus.SUBMITTED;
    return this.attemptRepo.save(attempt);
  }

  findByUser(userId: string): Promise<Attempt[]> {
    return this.attemptRepo.find({
      where: { user: { id: userId } },
      relations: ['user', 'quiz', 'quiz.questions'],
      order: { startedAt: 'DESC' },
    });
  }

  async activeAttempt(userId: string, quizId: string): Promise<Attempt | null> {
    const attempt = await this.attemptRepo.findOne({
      where: { userId, quizId, status: AttemptStatus.IN_PROGRESS },
      relations: ['user', 'quiz', 'quiz.questions'],
      order: { startedAt: 'DESC' },
    });
    if (!attempt) return null;
    if (new Date() > attempt.deadlineAt) {
      attempt.status = AttemptStatus.EXPIRED;
      await this.attemptRepo.save(attempt);
      return null;
    }
    return attempt;
  }

  async findOne(id: string, userId: string): Promise<Attempt> {
    const attempt = await this.attemptRepo.findOne({
      where: { id },
      relations: ['user', 'quiz', 'quiz.questions'],
    });
    if (!attempt || attempt.userId !== userId)
      throw new NotFoundException('Attempt not found');
    attempt.quiz.questions = [...(attempt.quiz.questions ?? [])].sort((a, b) => a.order - b.order);
    return attempt;
  }

  async buildReportPdf(attemptId: string, userId: string): Promise<Buffer> {
    const attempt = await this.findOne(attemptId, userId);
    const labels = attempt.breakdown.map((_, index) => `Q${index + 1}`);
    const chart = await this.chartCanvas.renderToBuffer({
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Earned',
            data: attempt.breakdown.map((row) => row.earnedPoints),
            backgroundColor: '#2563eb',
          },
          {
            label: 'Possible',
            data: attempt.breakdown.map((row) => row.points),
            backgroundColor: '#94a3b8',
          },
        ],
      },
      options: {
        responsive: false,
        plugins: { legend: { position: 'bottom' } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      },
    });

    const html = this.reportHtml(attempt, chart.toString('base64'));
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'load' });
      return Buffer.from(
        await page.pdf({
          format: 'A4',
          printBackground: true,
          margin: { top: '32px', right: '32px', bottom: '32px', left: '32px' },
        }),
      );
    } finally {
      await browser.close();
    }
  }

  private reportHtml(attempt: Attempt, chartBase64: string): string {
    const rows = attempt.breakdown
      .map((row, index) => {
        const selected = row.selectedOption >= 0 ? row.options[row.selectedOption] : 'No answer';
        const correct = row.options[row.correctOption] ?? '';
        return `<tr>
          <td>${index + 1}</td>
          <td>${this.escape(row.questionText)}</td>
          <td>${this.escape(selected)}</td>
          <td>${this.escape(correct)}</td>
          <td>${row.isCorrect ? 'Correct' : 'Incorrect'}</td>
          <td>${row.earnedPoints}/${row.points}</td>
        </tr>`;
      })
      .join('');

    return `<!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            body { font-family: Arial, sans-serif; color: #111827; }
            h1 { margin: 0 0 8px; font-size: 28px; }
            .muted { color: #64748b; }
            .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 24px 0; }
            .stat { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
            .stat strong { display: block; font-size: 20px; margin-top: 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 12px; }
            th, td { border: 1px solid #e2e8f0; padding: 8px; text-align: left; vertical-align: top; }
            th { background: #f8fafc; }
            img { width: 100%; margin-top: 8px; }
          </style>
        </head>
        <body>
          <h1>${this.escape(attempt.quiz.title)} Report</h1>
          <div class="muted">${this.escape(attempt.user.name)} • ${new Date(
            attempt.submittedAt ?? attempt.startedAt,
          ).toLocaleString()}</div>
          <div class="summary">
            <div class="stat">Score<strong>${attempt.score}/${attempt.maxScore}</strong></div>
            <div class="stat">Percentage<strong>${attempt.percentage}%</strong></div>
            <div class="stat">Category<strong>${attempt.category}</strong></div>
            <div class="stat">Disconnects<strong>${attempt.disconnects}</strong></div>
          </div>
          <h2>Points by Question</h2>
          <img src="data:image/png;base64,${chartBase64}" alt="Earned vs possible points chart" />
          <table>
            <thead>
              <tr><th>#</th><th>Question</th><th>Your answer</th><th>Correct answer</th><th>Result</th><th>Points</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </body>
      </html>`;
  }

  private escape(value: string): string {
    return value.replace(/[&<>"']/g, (char) => {
      const map: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
      };
      return map[char];
    });
  }
}
