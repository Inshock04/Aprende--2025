export declare class RespostaDiagnosticoItemDto {
    questaoId: string;
    alternativaEscolhida: string;
}
export declare class SubmeterDiagnosticoDto {
    alunoId: string;
    atividadeId: string;
    respostas: RespostaDiagnosticoItemDto[];
    modoDemonstracaoMvp?: boolean;
}
