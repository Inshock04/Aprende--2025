import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GeminiService } from '../../integrations/gemini/gemini.service';
import { SupabaseService } from '../../integrations/supabase/supabase.service';
import {
  PROVA_NIVELAMENTO_ID,
  PROVA_NIVELAMENTO_MATEMATICA,
} from '../nivelamento/nivelamento.seed';
import {
  DESAFIOS_AVANCADOS_COMPACTOS,
  montarPromptCompactoPorGaps,
  PLANO_ESTUDO_CARDS_SCHEMA,
  sanitizarPlanoParaMobile,
  SYSTEM_INSTRUCTION_DIAGNOSTICO_MOBILE,
  truncarTextoLimpo,
} from './diagnostico.schema';
import {
  ConsultaPlanoEstudoResponse,
  GapDetectadoCompacto,
  NivelCriticidadeBanco,
  PlanoEstudoCardsPayload,
  QuestaoBancoDiagnostico,
  QuestaoErradaCompacta,
  ResumoDesempenhoDiagnostico,
  StatusAprovacaoPlano,
  StatusGeracaoPlano,
  SubturmaAlocadaResumo,
} from './diagnostico.types';
import { SubmeterDiagnosticoDto } from './dto/submeter-diagnostico.dto';

export interface ContextoProcessamentoIa {
  readonly atividadeId: string;
  readonly modoDemonstracaoMvp?: boolean;
}

interface RegistroPlanoEmMemoria {
  readonly alunoId: string;
  readonly atividadeId: string;
  readonly statusGeracao: StatusGeracaoPlano;
  readonly statusAprovacao: StatusAprovacaoPlano;
  readonly modeloIa: string | null;
  readonly erroMensagem: string | null;
  readonly atualizadoEm: string;
  readonly plano: PlanoEstudoCardsPayload | null;
}

interface TurmaSubturmaDbRow {
  readonly id: string;
  readonly nome: string;
  readonly codigo_acesso: string;
  readonly turma_pai_id: string | null;
  readonly topico_gap_vinculado: string | null;
  readonly codigo_habilidade_vinculada: string | null;
}

interface TurmaAlunoJoinDbRow {
  readonly turma_id: string;
  readonly turmas: TurmaSubturmaDbRow | TurmaSubturmaDbRow[] | null;
}

interface PlanoEstudoDbRow {
  readonly aluno_id: string;
  readonly atividade_id: string;
  readonly status_geracao: StatusGeracaoPlano;
  readonly status_aprovacao: StatusAprovacaoPlano;
  readonly modelo_ia: string | null;
  readonly erro_mensagem: string | null;
  readonly atualizado_em: string;
  readonly plano_cards: PlanoEstudoCardsPayload | null;
}

const CODIGO_HABILIDADE_FALLBACK: Readonly<Record<string, string>> = {
  'Frações e Proporção': 'MVP-MAT-FRAC',
  'Equação de 1º Grau': 'MVP-MAT-EQ1G',
  'Porcentagem e Regra de Três': 'MVP-MAT-PORC',
};

@Injectable()
export class DiagnosticoService {
  private readonly logger = new Logger(DiagnosticoService.name);
  private readonly cachePlanos = new Map<string, RegistroPlanoEmMemoria>();
  private readonly jobsEmExecucao = new Map<string, Promise<void>>();

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly geminiService: GeminiService,
    private readonly configService: ConfigService,
  ) {}

  private montarChave(alunoId: string, atividadeId: string): string {
    return `${alunoId}::${atividadeId}`;
  }

  private resolverStatusAprovacao(
    modoDemonstracaoMvp?: boolean,
  ): StatusAprovacaoPlano {
    const mvpEnv =
      this.configService.get<string>('DIAGNOSTICO_MVP_MODE') === 'true' ||
      process.env.DIAGNOSTICO_MVP_MODE === 'true';

    const isMvp =
      typeof modoDemonstracaoMvp === 'boolean' ? modoDemonstracaoMvp : mvpEnv;

    return isMvp ? 'DISPONIVEL' : 'PENDENTE_APROVACAO';
  }

  private mapearSeedComoQuestoesBanco(
    atividadeId: string,
  ): readonly QuestaoBancoDiagnostico[] {
    return PROVA_NIVELAMENTO_MATEMATICA.map((q) => ({
      id: q.id,
      atividade_id: atividadeId,
      enunciado: q.enunciado,
      topico_gap: q.topico_gap,
      codigo_habilidade:
        CODIGO_HABILIDADE_FALLBACK[q.topico_gap] ?? 'MVP-MAT-LOG',
      alternativa_correta: q.alternativa_correta,
      explicacao_base: q.explicacao_base,
    }));
  }

  private async carregarQuestoesDaAtividade(atividadeId: string): Promise<{
    questoes: readonly QuestaoBancoDiagnostico[];
    origemBanco: boolean;
  }> {
    if (this.supabaseService.isConfigured()) {
      const client = this.supabaseService.getClient();
      const { data, error } = await client
        .from('questoes')
        .select(
          'id, atividade_id, enunciado, topico_gap, codigo_habilidade, alternativa_correta, explicacao_base',
        )
        .eq('atividade_id', atividadeId);

      if (!error && Array.isArray(data) && data.length > 0) {
        const questoesValidas = (data as QuestaoBancoDiagnostico[]).filter(
          (q) =>
            typeof q.alternativa_correta === 'string' &&
            q.alternativa_correta.trim().length > 0,
        );

        if (questoesValidas.length === 0) {
          throw new BadRequestException(
            `As questões da atividade "${atividadeId}" não possuem gabarito ("alternativa_correta") configurado no banco.`,
          );
        }

        return { questoes: questoesValidas, origemBanco: true };
      }

      if (atividadeId !== PROVA_NIVELAMENTO_ID) {
        throw new NotFoundException(
          `Atividade diagnóstica "${atividadeId}" não encontrada ou sem questões cadastradas.`,
        );
      }
    }

    return {
      questoes: this.mapearSeedComoQuestoesBanco(atividadeId),
      origemBanco: false,
    };
  }

  private classificarCriticidade(
    totalErros: number,
  ): NivelCriticidadeBanco {
    if (totalErros >= 2) {
      return 'alto';
    }
    return 'medio';
  }

  private simularSubturmasParaGaps(
    gaps: readonly GapDetectadoCompacto[],
  ): SubturmaAlocadaResumo[] {
    return gaps.map((gap) => {
      const slug = gap.topicoGap
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

      return {
        id: `subturma-auto-${slug}`,
        nome: `Reforço: ${gap.topicoGap} (${gap.codigoHabilidade})`,
        codigoAcesso: `REF-${gap.codigoHabilidade.replace(/[^A-Z0-9]/gi, '').slice(-6).toUpperCase()}`,
        topicoGap: gap.topicoGap,
        codigoHabilidade: gap.codigoHabilidade,
        criadaAutomaticamente: true,
      };
    });
  }

  private async buscarSubturmasAlocadasNoBanco(
    alunoId: string,
    habilidadesComGap: readonly string[],
  ): Promise<SubturmaAlocadaResumo[]> {
    if (!this.supabaseService.isConfigured() || habilidadesComGap.length === 0) {
      return [];
    }

    const client = this.supabaseService.getClient();
    const { data, error } = await client
      .from('turma_alunos')
      .select(
        'turma_id, turmas(id, nome, codigo_acesso, turma_pai_id, topico_gap_vinculado, codigo_habilidade_vinculada)',
      )
      .eq('aluno_id', alunoId);

    if (error || !Array.isArray(data)) {
      this.logger.warn(
        `Não foi possível consultar subturmas alocadas para aluno ${alunoId}: ${error?.message ?? 'sem dados'}`,
      );
      return [];
    }

    const habilidadesSet = new Set(habilidadesComGap);
    const alocadas: SubturmaAlocadaResumo[] = [];

    for (const row of data as TurmaAlunoJoinDbRow[]) {
      const turma = Array.isArray(row.turmas) ? row.turmas[0] : row.turmas;
      if (
        !turma ||
        !turma.turma_pai_id ||
        !turma.codigo_habilidade_vinculada ||
        !habilidadesSet.has(turma.codigo_habilidade_vinculada)
      ) {
        continue;
      }

      alocadas.push({
        id: turma.id,
        nome: turma.nome,
        codigoAcesso: turma.codigo_acesso,
        topicoGap: turma.topico_gap_vinculado ?? 'Reforço Direcionado',
        codigoHabilidade: turma.codigo_habilidade_vinculada,
        criadaAutomaticamente: true,
      });
    }

    return alocadas;
  }

  private async persistirEstadoPlano(
    registro: RegistroPlanoEmMemoria,
    gapsProcessados: readonly GapDetectadoCompacto[],
    devePersistirNoBanco: boolean,
  ): Promise<void> {
    const chave = this.montarChave(registro.alunoId, registro.atividadeId);
    this.cachePlanos.set(chave, registro);

    if (!devePersistirNoBanco || !this.supabaseService.isConfigured()) {
      return;
    }

    try {
      const client = this.supabaseService.getClient();
      const { error } = await client.from('planos_estudo_aluno').upsert(
        {
          aluno_id: registro.alunoId,
          atividade_id: registro.atividadeId,
          status_geracao: registro.statusGeracao,
          status_aprovacao: registro.statusAprovacao,
          gaps_processados: gapsProcessados,
          plano_cards: registro.plano,
          modelo_ia: registro.modeloIa,
          erro_mensagem: registro.erroMensagem,
        },
        { onConflict: 'aluno_id,atividade_id' },
      );

      if (error) {
        this.logger.warn(
          `Falha ao persistir planos_estudo_aluno (${chave}): ${error.message}`,
        );
      }
    } catch (error) {
      this.logger.warn(
        `Exceção ao persistir planos_estudo_aluno (${chave}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  /**
   * POST /api/diagnostico/submeter
   * Fluxo síncrono ultrarrápido (< 300ms):
   * 1) Corrige respostas 100% no servidor contra o banco;
   * 2) Persiste em `respostas_alunos` (disparando a Trigger das subturmas automáticas);
   * 3) Agenda geração de conteúdo com Gemini em background (não-bloqueante);
   * 4) Retorna imediatamente o Resumo de Desempenho + statusPlanoIa.
   */
  async submeterDiagnostico(
    dto: SubmeterDiagnosticoDto,
  ): Promise<ResumoDesempenhoDiagnostico> {
    const inicioMs = Date.now();
    const { questoes, origemBanco } = await this.carregarQuestoesDaAtividade(
      dto.atividadeId,
    );

    const respostasPorQuestao = new Map<string, string>();
    for (const item of dto.respostas) {
      respostasPorQuestao.set(
        item.questaoId,
        item.alternativaEscolhida.trim().toLowerCase(),
      );
    }

    const linhasRespostasBanco: Array<{
      aluno_id: string;
      questao_id: string;
      alternativa_escolhida: string;
      acertou: boolean;
    }> = [];

    const gruposPorTopico = new Map<
      string,
      {
        topicoGap: string;
        codigoHabilidade: string;
        totalQuestoes: number;
        questoesErradas: QuestaoErradaCompacta[];
      }
    >();

    let acertos = 0;

    for (const questao of questoes) {
      const escolhida = respostasPorQuestao.get(questao.id) ?? '';
      const correta = questao.alternativa_correta.trim().toLowerCase();
      const acertou = escolhida.length > 0 && escolhida === correta;

      if (acertou) {
        acertos += 1;
      }

      linhasRespostasBanco.push({
        aluno_id: dto.alunoId,
        questao_id: questao.id,
        alternativa_escolhida: escolhida || 'em_branco',
        acertou,
      });

      const chaveGrupo = `${questao.topico_gap}::${questao.codigo_habilidade}`;
      const grupoAtual = gruposPorTopico.get(chaveGrupo) ?? {
        topicoGap: questao.topico_gap,
        codigoHabilidade: questao.codigo_habilidade,
        totalQuestoes: 0,
        questoesErradas: [],
      };

      grupoAtual.totalQuestoes += 1;
      if (!acertou) {
        grupoAtual.questoesErradas.push({
          questaoId: questao.id,
          enunciadoCurto: truncarTextoLimpo(questao.enunciado, 160),
          alternativaEscolhida: escolhida || 'em_branco',
          alternativaCorreta: correta,
        });
      }

      gruposPorTopico.set(chaveGrupo, grupoAtual);
    }

    const total = questoes.length;
    const percentualAcerto =
      total > 0 ? Math.round((acertos / total) * 1000) / 10 : 0;

    const gapsDetectados: GapDetectadoCompacto[] = Array.from(
      gruposPorTopico.values(),
    )
      .filter((grupo) => grupo.questoesErradas.length > 0)
      .map((grupo) => ({
        topicoGap: grupo.topicoGap,
        codigoHabilidade: grupo.codigoHabilidade,
        totalErros: grupo.questoesErradas.length,
        totalQuestoes: grupo.totalQuestoes,
        nivelCriticidade: this.classificarCriticidade(
          grupo.questoesErradas.length,
        ),
        questoesErradas: grupo.questoesErradas,
      }))
      .sort((a, b) => b.totalErros - a.totalErros);

    // Persiste respostas em lote (ativa a Trigger `trg_apos_resposta_aluno` no PostgreSQL)
    let persistidoNoBanco = false;
    if (origemBanco && this.supabaseService.isConfigured()) {
      const client = this.supabaseService.getClient();
      const { error: insertError } = await client
        .from('respostas_alunos')
        .insert(linhasRespostasBanco);

      if (insertError) {
        this.logger.error(
          `Erro ao inserir respostas_alunos (aluno=${dto.alunoId}): ${insertError.message}`,
        );
        throw new BadRequestException(
          `Não foi possível registrar as respostas no banco: ${insertError.message}`,
        );
      }
      persistidoNoBanco = true;
    }

    const subturmasAlocadas = persistidoNoBanco
      ? await this.buscarSubturmasAlocadasNoBanco(
          dto.alunoId,
          gapsDetectados.map((g) => g.codigoHabilidade),
        )
      : this.simularSubturmasParaGaps(gapsDetectados);

    const statusAprovacaoEsperado = this.resolverStatusAprovacao(
      dto.modoDemonstracaoMvp,
    );
    const agora = new Date().toISOString();

    // Caso 100% de acerto: não há gaps -> conclui plano imediatamente sem chamar Gemini
    if (gapsDetectados.length === 0) {
      const planoAvancado: PlanoEstudoCardsPayload = {
        resumoCurto: `Excelente desempenho: ${acertos}/${total} acertos (100%). Todos os tópicos avaliados foram dominados e desafios avançados foram liberados.`,
        cards: [],
        modoAvancado: true,
        desafiosAvancados: DESAFIOS_AVANCADOS_COMPACTOS,
      };

      await this.persistirEstadoPlano(
        {
          alunoId: dto.alunoId,
          atividadeId: dto.atividadeId,
          statusGeracao: 'PRONTO',
          statusAprovacao: 'DISPONIVEL',
          modeloIa: 'sem-chamada-ia (100% dominado)',
          erroMensagem: null,
          atualizadoEm: agora,
          plano: planoAvancado,
        },
        [],
        persistidoNoBanco,
      );

      return {
        alunoId: dto.alunoId,
        atividadeId: dto.atividadeId,
        acertos,
        total,
        percentualAcerto,
        gapsDetectados: [],
        subturmasAlocadas: [],
        statusPlanoIa: 'CONCLUIDO',
        statusAprovacaoEsperado: 'DISPONIVEL',
        persistidoNoBanco,
        tempoProcessamentoMs: Date.now() - inicioMs,
      };
    }

    // Marca estado inicial como 'GERANDO' e dispara processamento não-bloqueante em background
    await this.persistirEstadoPlano(
      {
        alunoId: dto.alunoId,
        atividadeId: dto.atividadeId,
        statusGeracao: 'GERANDO',
        statusAprovacao: statusAprovacaoEsperado,
        modeloIa: this.geminiService.getModelName(),
        erroMensagem: null,
        atualizadoEm: agora,
        plano: null,
      },
      gapsDetectados,
      persistidoNoBanco,
    );

    setImmediate(() => {
      void this.processarConteudoIaEmBackground(dto.alunoId, gapsDetectados, {
        atividadeId: dto.atividadeId,
        modoDemonstracaoMvp: dto.modoDemonstracaoMvp,
      });
    });

    return {
      alunoId: dto.alunoId,
      atividadeId: dto.atividadeId,
      acertos,
      total,
      percentualAcerto,
      gapsDetectados,
      subturmasAlocadas,
      statusPlanoIa: 'PROCESSANDO',
      statusAprovacaoEsperado,
      persistidoNoBanco,
      tempoProcessamentoMs: Date.now() - inicioMs,
    };
  }

  /**
   * Processamento assíncrono em background com Gemini 2.5 Flash.
   * Envia apenas o JSON compacto dos tópicos errados usando Structured Outputs
   * e persiste o plano em `planos_estudo_aluno` ('PENDENTE_APROVACAO' ou 'DISPONIVEL').
   */
  async processarConteudoIaEmBackground(
    alunoId: string,
    gapsDetectados: readonly GapDetectadoCompacto[],
    contexto: ContextoProcessamentoIa = { atividadeId: PROVA_NIVELAMENTO_ID },
  ): Promise<void> {
    if (gapsDetectados.length === 0) {
      return;
    }

    const chave = this.montarChave(alunoId, contexto.atividadeId);
    const jobAtivo = this.jobsEmExecucao.get(chave);
    if (jobAtivo) {
      return jobAtivo;
    }

    const statusAprovacao = this.resolverStatusAprovacao(
      contexto.modoDemonstracaoMvp,
    );
    const devePersistirBanco =
      this.supabaseService.isConfigured() &&
      contexto.atividadeId !== PROVA_NIVELAMENTO_ID;

    const tarefa = (async () => {
      try {
        const prompt = montarPromptCompactoPorGaps(gapsDetectados);
        const rawResultado =
          await this.geminiService.generateStructuredInsight<unknown>(
            prompt,
            PLANO_ESTUDO_CARDS_SCHEMA,
            SYSTEM_INSTRUCTION_DIAGNOSTICO_MOBILE,
          );

        const planoSanitizado = sanitizarPlanoParaMobile(rawResultado);

        await this.persistirEstadoPlano(
          {
            alunoId,
            atividadeId: contexto.atividadeId,
            statusGeracao: 'PRONTO',
            statusAprovacao,
            modeloIa: this.geminiService.getModelName(),
            erroMensagem: null,
            atualizadoEm: new Date().toISOString(),
            plano: planoSanitizado,
          },
          gapsDetectados,
          devePersistirBanco,
        );

        this.logger.log(
          `Plano de estudo IA concluído em background (${chave}) com status ${statusAprovacao}.`,
        );
      } catch (error) {
        const mensagem =
          error instanceof Error
            ? error.message
            : 'Erro desconhecido ao processar plano com Gemini.';
        this.logger.error(
          `Falha no processamento assíncrono IA (${chave}): ${mensagem}`,
        );

        await this.persistirEstadoPlano(
          {
            alunoId,
            atividadeId: contexto.atividadeId,
            statusGeracao: 'ERRO',
            statusAprovacao,
            modeloIa: this.geminiService.getModelName(),
            erroMensagem: truncarTextoLimpo(mensagem, 240),
            atualizadoEm: new Date().toISOString(),
            plano: null,
          },
          gapsDetectados,
          devePersistirBanco,
        );
      } finally {
        this.jobsEmExecucao.delete(chave);
      }
    })();

    this.jobsEmExecucao.set(chave, tarefa);
    return tarefa;
  }

  /**
   * GET /api/diagnostico/plano/:alunoId/:atividadeId
   * Endpoint leve para polling (ou fallback do Realtime) retornando o status
   * e os cards curtos prontos para renderização mobile.
   */
  async buscarPlanoPorAlunoEAtividade(
    alunoId: string,
    atividadeId: string,
  ): Promise<ConsultaPlanoEstudoResponse> {
    const chave = this.montarChave(alunoId, atividadeId);

    if (
      this.supabaseService.isConfigured() &&
      atividadeId !== PROVA_NIVELAMENTO_ID
    ) {
      const client = this.supabaseService.getClient();
      const { data, error } = await client
        .from('planos_estudo_aluno')
        .select(
          'aluno_id, atividade_id, status_geracao, status_aprovacao, modelo_ia, erro_mensagem, atualizado_em, plano_cards',
        )
        .eq('aluno_id', alunoId)
        .eq('atividade_id', atividadeId)
        .maybeSingle();

      if (!error && data) {
        const row = data as PlanoEstudoDbRow;
        return {
          alunoId: row.aluno_id,
          atividadeId: row.atividade_id,
          statusGeracao: row.status_geracao,
          statusAprovacao: row.status_aprovacao,
          modeloIa: row.modelo_ia,
          erroMensagem: row.erro_mensagem,
          atualizadoEm: row.atualizado_em,
          plano: row.plano_cards,
        };
      }
    }

    const emMemoria = this.cachePlanos.get(chave);
    if (!emMemoria) {
      throw new NotFoundException(
        `Nenhum plano de estudo encontrado para aluno "${alunoId}" na atividade "${atividadeId}".`,
      );
    }

    return {
      alunoId: emMemoria.alunoId,
      atividadeId: emMemoria.atividadeId,
      statusGeracao: emMemoria.statusGeracao,
      statusAprovacao: emMemoria.statusAprovacao,
      modeloIa: emMemoria.modeloIa,
      erroMensagem: emMemoria.erroMensagem,
      atualizadoEm: emMemoria.atualizadoEm,
      plano: emMemoria.plano,
    };
  }
}
