import { AvaliarNivelamentoDto } from './dto/avaliar-nivelamento.dto';
import { NivelamentoService, ProvaNivelamentoResponse } from './nivelamento.service';
import { DiagnosticoNivelamento, ResultadoCompletoNivelamento } from './nivelamento.types';
export declare class NivelamentoController {
    private readonly nivelamentoService;
    constructor(nivelamentoService: NivelamentoService);
    obterProva(incluirGabarito?: string): ProvaNivelamentoResponse;
    avaliar(dto: AvaliarNivelamentoDto): DiagnosticoNivelamento;
    gerarTrilha(dto: AvaliarNivelamentoDto): Promise<ResultadoCompletoNivelamento>;
}
