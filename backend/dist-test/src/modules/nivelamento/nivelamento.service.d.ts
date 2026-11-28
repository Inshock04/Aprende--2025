import { ConfigService } from '@nestjs/config';
import { AvaliarNivelamentoDto } from './dto/avaliar-nivelamento.dto';
import { DiagnosticoNivelamento, QuestaoNivelamento, QuestaoNivelamentoPublica, ResultadoCompletoNivelamento } from './nivelamento.types';
export interface ProvaNivelamentoResponse {
    readonly prova_id: string;
    readonly titulo: string;
    readonly total_questoes: number;
    readonly questoes: readonly (QuestaoNivelamento | QuestaoNivelamentoPublica)[];
}
export declare class NivelamentoService {
    private readonly configService;
    constructor(configService: ConfigService);
    obterProva(incluirGabarito?: boolean): ProvaNivelamentoResponse;
    avaliarRespostas(dto: AvaliarNivelamentoDto): DiagnosticoNivelamento;
    avaliarEGerarTrilha(dto: AvaliarNivelamentoDto): Promise<ResultadoCompletoNivelamento>;
}
