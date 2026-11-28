import { IsIn, IsObject, IsOptional, IsString } from 'class-validator';

export class GradeSubmissionDto {
  @IsIn(['activity', 'exam'])
  kind: 'activity' | 'exam';

  @IsOptional()
  @IsObject()
  questionScores?: Record<string, number>;

  @IsOptional()
  @IsObject()
  questionFeedback?: Record<string, string>;

  @IsOptional()
  @IsString()
  teacherFeedback?: string;
}
