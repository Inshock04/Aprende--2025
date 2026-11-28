import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class RespostaDiagnosticoItemDto {
  @IsString({ message: 'questaoId deve ser uma string.' })
  @IsNotEmpty({ message: 'questaoId é obrigatório.' })
  @MaxLength(120)
  questaoId!: string;

  @IsString({ message: 'alternativaEscolhida deve ser uma string.' })
  @IsNotEmpty({ message: 'alternativaEscolhida é obrigatória.' })
  @MaxLength(40)
  alternativaEscolhida!: string;
}

export class SubmeterDiagnosticoDto {
  @IsString({ message: 'alunoId deve ser uma string.' })
  @IsNotEmpty({ message: 'alunoId é obrigatório.' })
  @MaxLength(120)
  alunoId!: string;

  @IsString({ message: 'atividadeId deve ser uma string.' })
  @IsNotEmpty({ message: 'atividadeId é obrigatório.' })
  @MaxLength(120)
  atividadeId!: string;

  @IsArray({ message: 'respostas deve ser um array.' })
  @ArrayMinSize(1, { message: 'Envie ao menos 1 resposta.' })
  @ArrayMaxSize(100, { message: 'Máximo de 100 respostas por submissão.' })
  @ValidateNested({ each: true })
  @Type(() => RespostaDiagnosticoItemDto)
  respostas!: RespostaDiagnosticoItemDto[];

  /**
   * Quando true, salva o plano diretamente como 'DISPONIVEL' (modo demonstração MVP).
   * Quando false/omitido em produção, salva como 'PENDENTE_APROVACAO' para revisão do professor.
   */
  @IsOptional()
  @IsBoolean({ message: 'modoDemonstracaoMvp deve ser booleano.' })
  modoDemonstracaoMvp?: boolean;
}
