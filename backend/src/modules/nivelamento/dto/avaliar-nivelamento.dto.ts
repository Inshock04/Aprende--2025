import {
  IsDefined,
  IsOptional,
  IsString,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { RespostasUsuarioNivelamento } from '../nivelamento.types';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

@ValidatorConstraint({ name: 'respostasNivelamento', async: false })
export class RespostasNivelamentoConstraint
  implements ValidatorConstraintInterface
{
  validate(value: unknown): boolean {
    if (Array.isArray(value)) {
      return value.every(
        (item) =>
          isPlainObject(item) &&
          typeof item.questao_id === 'string' &&
          item.questao_id.trim().length > 0 &&
          (item.alternativa_selecionada === null ||
            typeof item.alternativa_selecionada === 'string'),
      );
    }

    if (isPlainObject(value)) {
      return Object.entries(value).every(
        ([chave, resposta]) =>
          chave.trim().length > 0 &&
          (resposta === null ||
            resposta === undefined ||
            typeof resposta === 'string'),
      );
    }

    return false;
  }

  defaultMessage(_args: ValidationArguments): string {
    return 'O campo "respostas" deve ser um mapa { questaoId: "a"|"b"|"c"|"d" } ou um array de { questao_id, alternativa_selecionada }.';
  }
}

export class AvaliarNivelamentoDto {
  @IsDefined({ message: 'Informe as respostas da prova de nivelamento.' })
  @Validate(RespostasNivelamentoConstraint)
  respostas!: RespostasUsuarioNivelamento;

  @IsOptional()
  @IsString()
  nomeAluno?: string;
}
