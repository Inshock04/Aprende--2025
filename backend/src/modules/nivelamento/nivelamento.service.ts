import {
  Injectable,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GeminiConfig } from '../../config/gemini.config';
import { AvaliarNivelamentoDto } from './dto/avaliar-nivelamento.dto';
import { avaliarProvaNivelamento } from './nivelamento.engine';
import {
  GEMINI_MODEL_NIVELAMENTO,
  gerarTrilhaPersonalizadaPorGaps,
} from './nivelamento.gemini';
import {
  obterProvaSemGabarito,
  PROVA_NIVELAMENTO_ID,
  PROVA_NIVELAMENTO_MATEMATICA,
  PROVA_NIVELAMENTO_TITULO,
} from './nivelamento.seed';
import {
  DiagnosticoNivelamento,
  QuestaoNivelamento,
  QuestaoNivelamentoPublica,
  ResultadoCompletoNivelamento,
} from './nivelamento.types';

export interface ProvaNivelamentoResponse {
  readonly prova_id: string;
  readonly titulo: string;
  readonly total_questoes: number;
  readonly questoes: readonly (QuestaoNivelamento | QuestaoNivelamentoPublica)[];
}

@Injectable()
export class NivelamentoService {
  constructor(private readonly configService: ConfigService) {}

  obterProva(incluirGabarito = false): ProvaNivelamentoResponse {
    const questoes = incluirGabarito
      ? PROVA_NIVELAMENTO_MATEMATICA
      : obterProvaSemGabarito();

    return {
      prova_id: PROVA_NIVELAMENTO_ID,
      titulo: PROVA_NIVELAMENTO_TITULO,
      total_questoes: questoes.length,
      questoes,
    };
  }

  avaliarRespostas(dto: AvaliarNivelamentoDto): DiagnosticoNivelamento {
    return avaliarProvaNivelamento(dto.respostas);
  }

  async avaliarEGerarTrilha(
    dto: AvaliarNivelamentoDto,
  ): Promise<ResultadoCompletoNivelamento> {
    const diagnostico = avaliarProvaNivelamento(dto.respostas);
    const geminiConfig = this.configService.get<GeminiConfig>('gemini');
    const apiKey = geminiConfig?.apiKey || process.env.GEMINI_API_KEY || '';
    const model =
      geminiConfig?.model ||
      process.env.GEMINI_MODEL ||
      GEMINI_MODEL_NIVELAMENTO;

    if (!diagnostico.gabaritou && !apiKey) {
      throw new ServiceUnavailableException(
        'GEMINI_API_KEY não configurada. Adicione sua chave no arquivo backend/.env.',
      );
    }

    try {
      const trilha = await gerarTrilhaPersonalizadaPorGaps(diagnostico, {
        apiKey,
        model,
        nomeAluno: dto.nomeAluno,
      });

      return {
        diagnostico,
        trilha,
      };
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }

      throw new InternalServerErrorException(
        error instanceof Error
          ? error.message
          : 'Erro interno ao gerar trilha personalizada com Gemini.',
      );
    }
  }
}
