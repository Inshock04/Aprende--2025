import { DiagnosticoService } from './diagnostico.service';
import { ConsultaPlanoEstudoResponse, ResumoDesempenhoDiagnostico } from './diagnostico.types';
import { ConsultarPlanoParamsDto } from './dto/consultar-plano-params.dto';
import { SubmeterDiagnosticoDto } from './dto/submeter-diagnostico.dto';
export declare class DiagnosticoController {
    private readonly diagnosticoService;
    constructor(diagnosticoService: DiagnosticoService);
    submeterDiagnostico(dto: SubmeterDiagnosticoDto): Promise<ResumoDesempenhoDiagnostico>;
    buscarPlano(params: ConsultarPlanoParamsDto): Promise<ConsultaPlanoEstudoResponse>;
}
