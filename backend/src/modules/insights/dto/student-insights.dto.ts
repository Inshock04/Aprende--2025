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

export class EvaluationItemDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionDto)
  questions: QuestionDto[];

  @IsObject()
  answers: Record<string, any>;
}

export class StudentInsightsDto {
  // Modo Banco (opcional): busca o histórico do aluno no Supabase
  @IsOptional()
  @IsString()
  studentId?: string;

  @IsOptional()
  @IsString()
  subjectId?: string;

  // Modo Payload Direto (opcional): envia as avaliações diretamente
  @IsOptional()
  @IsString()
  studentName?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EvaluationItemDto)
  evaluations?: EvaluationItemDto[];

  @IsOptional()
  @IsBoolean()
  forceRefresh?: boolean;
}
