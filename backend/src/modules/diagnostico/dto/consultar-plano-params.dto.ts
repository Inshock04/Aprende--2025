import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ConsultarPlanoParamsDto {
  @IsString()
  @IsNotEmpty({ message: 'alunoId é obrigatório.' })
  @MaxLength(120)
  alunoId!: string;

  @IsString()
  @IsNotEmpty({ message: 'atividadeId é obrigatório.' })
  @MaxLength(120)
  atividadeId!: string;
}
