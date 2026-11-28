import { ConfigService } from '@nestjs/config';
import { GeminiService } from '../../integrations/gemini/gemini.service';
import { SupabaseService } from '../../integrations/supabase/supabase.service';
import { ConsultaPlanoEstudoResponse, GapDetectadoCompacto, ResumoDesempenhoDiagnostico } from './diagnostico.types';
import { SubmeterDiagnosticoDto } from './dto/submeter-diagnostico.dto';
export interface ContextoProcessamentoIa {
    readonly atividadeId: string;
    readonly modoDemonstracaoMvp?: boolean;
}
export declare class DiagnosticoService {
    private readonly supabaseService;
    private readonly geminiService;
    private readonly configService;
    private readonly logger;
    private readonly cachePlanos;
    private readonly jobsEmExecucao;
    constructor(supabaseService: SupabaseService, geminiService: GeminiService, configService: ConfigService);
    private montarChave;
    private resolverStatusAprovacao;
    private mapearSeedComoQuestoesBanco;
    private carregarQuestoesDaAtividade;
    private classificarCriticidade;
    private simularSubturmasParaGaps;
    private buscarSubturmasAlocadasNoBanco;
    private persistirEstadoPlano;
    submeterDiagnostico(dto: SubmeterDiagnosticoDto): Promise<ResumoDesempenhoDiagnostico>;
    processarConteudoIaEmBackground(alunoId: string, gapsDetectados: readonly GapDetectadoCompacto[], contexto?: ContextoProcessamentoIa): Promise<void>;
    buscarPlanoPorAlunoEAtividade(alunoId: string, atividadeId: string): Promise<ConsultaPlanoEstudoResponse>;
}
