import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { AvaliarNivelamentoDto } from './dto/avaliar-nivelamento.dto';
import {
  NivelamentoService,
  ProvaNivelamentoResponse,
} from './nivelamento.service';
import {
  DiagnosticoNivelamento,
  ResultadoCompletoNivelamento,
} from './nivelamento.types';

/**
 * Endpoints públicos de demonstração do MVP de Nivelamento e Geração de Conteúdo por Gaps.
 * Não depende de tabelas externas da BNCC.
 */
@Controller('nivelamento')
export class NivelamentoController {
  constructor(private readonly nivelamentoService: NivelamentoService) {}

  @Get('prova')
  obterProva(
    @Query('incluirGabarito') incluirGabarito?: string,
  ): ProvaNivelamentoResponse {
    return this.nivelamentoService.obterProva(incluirGabarito === 'true');
  }

  @Post('avaliar')
  avaliar(@Body() dto: AvaliarNivelamentoDto): DiagnosticoNivelamento {
    return this.nivelamentoService.avaliarRespostas(dto);
  }

  @Post('trilha')
  gerarTrilha(
    @Body() dto: AvaliarNivelamentoDto,
  ): Promise<ResultadoCompletoNivelamento> {
    return this.nivelamentoService.avaliarEGerarTrilha(dto);
  }
}
