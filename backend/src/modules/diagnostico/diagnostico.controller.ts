import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { DiagnosticoService } from './diagnostico.service';
import {
  ConsultaPlanoEstudoResponse,
  ResumoDesempenhoDiagnostico,
} from './diagnostico.types';
import { ConsultarPlanoParamsDto } from './dto/consultar-plano-params.dto';
import { SubmeterDiagnosticoDto } from './dto/submeter-diagnostico.dto';

/**
 * Endpoints de alta performance para submissão de diagnóstico e consulta
 * assíncrona do plano de estudo personalizado em cards mobile-first.
 *
 * Rotas expostas (com prefixo global /api):
 * - POST /api/diagnostico/submeter
 * - GET  /api/diagnostico/plano/:alunoId/:atividadeId
 */
@Controller('diagnostico')
export class DiagnosticoController {
  constructor(private readonly diagnosticoService: DiagnosticoService) {}

  @Post('submeter')
  @HttpCode(HttpStatus.ACCEPTED)
  submeterDiagnostico(
    @Body() dto: SubmeterDiagnosticoDto,
  ): Promise<ResumoDesempenhoDiagnostico> {
    return this.diagnosticoService.submeterDiagnostico(dto);
  }

  @Get('plano/:alunoId/:atividadeId')
  buscarPlano(
    @Param() params: ConsultarPlanoParamsDto,
  ): Promise<ConsultaPlanoEstudoResponse> {
    return this.diagnosticoService.buscarPlanoPorAlunoEAtividade(
      params.alunoId,
      params.atividadeId,
    );
  }
}
