import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { QuestionDto } from './analyze-submission.dto';

export class ClassEvaluationItemDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  studentId?: string;

  @IsOptional()
  @IsString()
  studentName?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionDto)
  questions: QuestionDto[];

  @IsObject()
  answers: Record<string, any>;
}

export class ClassInsightsDto {
  // Modo Banco (opcional): consolida as submissões da disciplina no Supabase
  @IsOptional()
  @IsString()
  subjectId?: string;

  // Modo Payload Direto (opcional): envia os dados consolidados pelo front-end
  @IsOptional()
  @IsString()
  subjectName?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClassEvaluationItemDto)
  evaluations?: ClassEvaluationItemDto[];

  @IsOptional()
  @IsBoolean()
  forceRefresh?: boolean;
}
