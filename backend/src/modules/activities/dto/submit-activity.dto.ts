import { IsIn, IsObject, IsOptional, IsString } from 'class-validator';

export class SubmitActivityDto {
  @IsString()
  studentId: string;

  @IsObject()
  answers: Record<string, any>;

  @IsOptional()
  @IsIn(['activity', 'exam'])
  kind?: 'activity' | 'exam';
}
