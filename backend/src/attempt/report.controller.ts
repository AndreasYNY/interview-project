import { Controller, Get, Param, Res, UseGuards } from '@nestjs/common';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { User } from 'src/users/entities/user.entity';
import { AttemptService } from './attempt.service';

@Controller('report')
@UseGuards(JwtAuthGuard)
export class ReportController {
  constructor(private attemptService: AttemptService) {}

  @Get(':attemptId/pdf')
  async pdf(
    @Param('attemptId') attemptId: string,
    @CurrentUser() user: User,
    @Res() res: any,
  ) {
    const pdf = await this.attemptService.buildReportPdf(attemptId, user.id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="report.pdf"');
    res.send(pdf);
  }
}
