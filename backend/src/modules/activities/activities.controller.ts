import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { SupabaseAuthGuard } from '../../common/guards/supabase-auth.guard';
import { ActivitiesService } from './activities.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { GradeSubmissionDto } from './dto/grade-submission.dto';
import { SubmitActivityDto } from './dto/submit-activity.dto';

@Controller('activities')
@UseGuards(SupabaseAuthGuard, RolesGuard)
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  @Get()
  listActivities(
    @Query('institutionId') institutionId?: string,
    @Query('subjectId') subjectId?: string,
    @Query('role') role?: string,
    @Query('studentId') studentId?: string,
  ) {
    return this.activitiesService.listActivities({
      institutionId,
      subjectId,
      role,
      studentId,
    });
  }

  @Post()
  @Roles('teacher', 'admin', 'super_admin')
  createActivity(@Body() dto: CreateActivityDto) {
    return this.activitiesService.createActivity(dto);
  }

  @Post(':id/submit')
  @Roles('student')
  submitEvaluation(
    @Param('id') activityId: string,
    @Body() dto: SubmitActivityDto,
  ) {
    return this.activitiesService.submitEvaluation(activityId, dto);
  }

  @Patch('submissions/:submissionId/grade')
  @Roles('teacher', 'admin', 'super_admin')
  gradeSubmission(
    @Param('submissionId') submissionId: string,
    @Body() dto: GradeSubmissionDto,
  ) {
    return this.activitiesService.gradeSubmission(submissionId, dto);
  }
}
