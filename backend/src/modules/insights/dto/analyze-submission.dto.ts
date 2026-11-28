import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class QuestionDto {
  @IsString()
  id: string;

  @IsString()
  text: string;

  @IsString()
  type: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  options?: string[];

  @IsOptional()
  correctAnswer?: any;

  @IsNumber()
  @Min(0)
  points: number;
}

export class AnalyzeSubmissionDto {
  // Modo Banco (opcional): informe submissionId + kind para buscar no Supabase
  @IsOptional()
  @IsString()
  submissionId?: string;

  @IsOptional()
  @IsIn(['activity', 'exam'])
  kind?: 'activity' | 'exam';

  // Modo Payload Direto (opcional): envie perguntas e respostas diretamente do front-end
  @IsOptional()
  @IsString()
  activityTitle?: string;

  @IsOptional()
  @IsString()
  subjectName?: string;

  @IsOptional()
  @IsString()
  studentName?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionDto)
  questions?: QuestionDto[];

  @IsOptional()
  @IsObject()
  answers?: Record<string, any>;

  @IsOptional()
  @IsBoolean()
  forceRefresh?: boolean;
}
