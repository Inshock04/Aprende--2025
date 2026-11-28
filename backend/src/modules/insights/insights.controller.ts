import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { SupabaseAuthGuard } from '../../common/guards/supabase-auth.guard';
import { AnalyzeSubmissionDto } from './dto/analyze-submission.dto';
import { ClassInsightsDto } from './dto/class-insights.dto';
import { GenerateQuestionsDto } from './dto/generate-questions.dto';
import { StudentInsightsDto } from './dto/student-insights.dto';
import { InsightTargetType } from './insights-storage.service';
import { InsightsService } from './insights.service';
import {
  ClassInsightResult,
  StudentInsightResult,
  SubmissionInsightResult,
} from './interfaces/insight-result.interface';

@Controller('insights')
@UseGuards(SupabaseAuthGuard, RolesGuard)
export class InsightsController {
  constructor(private readonly insightsService: InsightsService) {}

  @Post('submission')
  @Roles('teacher', 'admin', 'super_admin', 'student')
  analyzeSubmission(
    @Body() dto: AnalyzeSubmissionDto,
  ): Promise<SubmissionInsightResult> {
    return this.insightsService.analyzeSubmission(dto);
  }

  @Post('student')
  @Roles('student', 'teacher', 'admin', 'super_admin')
  getStudentInsights(
    @Body() dto: StudentInsightsDto,
  ): Promise<StudentInsightResult> {
    return this.insightsService.getStudentInsights(dto);
  }

  @Post('class')
  @Roles('teacher', 'admin', 'super_admin')
  getClassInsights(
    @Body() dto: ClassInsightsDto,
  ): Promise<ClassInsightResult> {
    return this.insightsService.getClassInsights(dto);
  }

  @Post('generate-questions')
  @Roles('teacher', 'admin', 'super_admin')
  generateQuestions(@Body() dto: GenerateQuestionsDto) {
    return this.insightsService.generateQuestions(dto);
  }

  @Get()
  @Roles('student', 'teacher', 'admin', 'super_admin')
  listStoredInsights(
    @Query('targetType') targetType?: InsightTargetType,
    @Query('targetId') targetId?: string,
  ) {
    return this.insightsService.listStoredInsights(targetType, targetId);
  }

  @Get(':id')
  @Roles('student', 'teacher', 'admin', 'super_admin')
  getStoredInsightById(@Param('id') id: string) {
    return this.insightsService.getStoredInsightById(id);
  }

  @Delete(':id')
  @Roles('teacher', 'admin', 'super_admin')
  deleteStoredInsight(@Param('id') id: string) {
    return this.insightsService.deleteStoredInsight(id);
  }
}
