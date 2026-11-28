import { ValidationArguments, ValidatorConstraintInterface } from 'class-validator';
import { RespostasUsuarioNivelamento } from '../nivelamento.types';
export declare class RespostasNivelamentoConstraint implements ValidatorConstraintInterface {
    validate(value: unknown): boolean;
    defaultMessage(_args: ValidationArguments): string;
}
export declare class AvaliarNivelamentoDto {
    respostas: RespostasUsuarioNivelamento;
    nomeAluno?: string;
}
