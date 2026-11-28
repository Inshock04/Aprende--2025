import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class GenerateQuestionsDto {
  @IsOptional()
  @IsIn(['activity', 'exam'])
  kind?: 'activity' | 'exam';

  @IsString()
  subjectName!: string;

  @IsOptional()
  @IsString()
  targetName?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  topics?: string[];

  @IsOptional()
  @IsString()
  difficulty?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(15)
  count?: number;

  @IsOptional()
  @IsBoolean()
  includePad?: boolean;
}
