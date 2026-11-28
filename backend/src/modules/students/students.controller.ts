import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { SupabaseAuthGuard } from '../../common/guards/supabase-auth.guard';
import { StudentsService } from './students.service';

@Controller('students')
@UseGuards(SupabaseAuthGuard, RolesGuard)
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  @Roles('teacher', 'admin', 'super_admin')
  listStudents(
    @Query('institutionId') institutionId?: string,
    @Query('classId') classId?: string,
    @Query('subjectId') subjectId?: string,
  ) {
    return this.studentsService.listStudents({
      institutionId,
      classId,
      subjectId,
    });
  }

  @Get(':id/overview')
  getStudentOverview(@Param('id') studentId: string) {
    return this.studentsService.getStudentOverview(studentId);
  }

  @Get(':id/submissions')
  getStudentSubmissions(@Param('id') studentId: string) {
    return this.studentsService.getStudentSubmissions(studentId);
  }
}
