import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { SupabaseAuthGuard } from '../../common/guards/supabase-auth.guard';
import { TeachersService } from './teachers.service';

@Controller('teachers')
@UseGuards(SupabaseAuthGuard, RolesGuard)
export class TeachersController {
  constructor(private readonly teachersService: TeachersService) {}

  @Get()
  @Roles('admin', 'super_admin')
  listTeachers(@Query('institutionId') institutionId?: string) {
    return this.teachersService.listTeachers(institutionId);
  }

  @Get(':id/dashboard')
  @Roles('teacher', 'admin', 'super_admin')
  getTeacherDashboard(@Param('id') teacherId: string) {
    return this.teachersService.getTeacherDashboard(teacherId);
  }
}
