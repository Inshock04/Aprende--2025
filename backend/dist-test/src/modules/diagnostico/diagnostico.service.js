"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var DiagnosticoService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DiagnosticoService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const gemini_service_1 = require("../../integrations/gemini/gemini.service");
const supabase_service_1 = require("../../integrations/supabase/supabase.service");
const nivelamento_seed_1 = require("../nivelamento/nivelamento.seed");
const diagnostico_schema_1 = require("./diagnostico.schema");
const CODIGO_HABILIDADE_FALLBACK = {
    'Frações e Proporção': 'MVP-MAT-FRAC',
    'Equação de 1º Grau': 'MVP-MAT-EQ1G',
    'Porcentagem e Regra de Três': 'MVP-MAT-PORC',
};
let DiagnosticoService = DiagnosticoService_1 = class DiagnosticoService {
    supabaseService;
    geminiService;
    configService;
    logger = new common_1.Logger(DiagnosticoService_1.name);
    cachePlanos = new Map();
    jobsEmExecucao = new Map();
    constructor(supabaseService, geminiService, configService) {
        this.supabaseService = supabaseService;
        this.geminiService = geminiService;
        this.configService = configService;
    }
    montarChave(alunoId, atividadeId) {
        return `${alunoId}::${atividadeId}`;
    }
    resolverStatusAprovacao(modoDemonstracaoMvp) {
        const mvpEnv = this.configService.get('DIAGNOSTICO_MVP_MODE') === 'true' ||
            process.env.DIAGNOSTICO_MVP_MODE === 'true';
        const isMvp = typeof modoDemonstracaoMvp === 'boolean' ? modoDemonstracaoMvp : mvpEnv;
        return isMvp ? 'DISPONIVEL' : 'PENDENTE_APROVACAO';
    }
    mapearSeedComoQuestoesBanco(atividadeId) {
        return nivelamento_seed_1.PROVA_NIVELAMENTO_MATEMATICA.map((q) => ({
            id: q.id,
            atividade_id: atividadeId,
            enunciado: q.enunciado,
            topico_gap: q.topico_gap,
            codigo_habilidade: CODIGO_HABILIDADE_FALLBACK[q.topico_gap] ?? 'MVP-MAT-LOG',
            alternativa_correta: q.alternativa_correta,
            explicacao_base: q.explicacao_base,
        }));
    }
    async carregarQuestoesDaAtividade(atividadeId) {
        if (this.supabaseService.isConfigured()) {
            const client = this.supabaseService.getClient();
            const { data, error } = await client
                .from('questoes')
                .select('id, atividade_id, enunciado, topico_gap, codigo_habilidade, alternativa_correta, explicacao_base')
                .eq('atividade_id', atividadeId);
            if (!error && Array.isArray(data) && data.length > 0) {
                const questoesValidas = data.filter((q) => typeof q.alternativa_correta === 'string' &&
                    q.alternativa_correta.trim().length > 0);
                if (questoesValidas.length === 0) {
                    throw new common_1.BadRequestException(`As questões da atividade "${atividadeId}" não possuem gabarito ("alternativa_correta") configurado no banco.`);
                }
                return { questoes: questoesValidas, origemBanco: true };
            }
            if (atividadeId !== nivelamento_seed_1.PROVA_NIVELAMENTO_ID) {
                throw new common_1.NotFoundException(`Atividade diagnóstica "${atividadeId}" não encontrada ou sem questões cadastradas.`);
            }
        }
        return {
            questoes: this.mapearSeedComoQuestoesBanco(atividadeId),
            origemBanco: false,
        };
    }
    classificarCriticidade(totalErros) {
        if (totalErros >= 2) {
            return 'alto';
        }
        return 'medio';
    }
    simularSubturmasParaGaps(gaps) {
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
    async buscarSubturmasAlocadasNoBanco(alunoId, habilidadesComGap) {
        if (!this.supabaseService.isConfigured() || habilidadesComGap.length === 0) {
            return [];
        }
        const client = this.supabaseService.getClient();
        const { data, error } = await client
            .from('turma_alunos')
            .select('turma_id, turmas(id, nome, codigo_acesso, turma_pai_id, topico_gap_vinculado, codigo_habilidade_vinculada)')
            .eq('aluno_id', alunoId);
        if (error || !Array.isArray(data)) {
            this.logger.warn(`Não foi possível consultar subturmas alocadas para aluno ${alunoId}: ${error?.message ?? 'sem dados'}`);
            return [];
        }
        const habilidadesSet = new Set(habilidadesComGap);
        const alocadas = [];
        for (const row of data) {
            const turma = Array.isArray(row.turmas) ? row.turmas[0] : row.turmas;
            if (!turma ||
                !turma.turma_pai_id ||
                !turma.codigo_habilidade_vinculada ||
                !habilidadesSet.has(turma.codigo_habilidade_vinculada)) {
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
    async persistirEstadoPlano(registro, gapsProcessados, devePersistirNoBanco) {
        const chave = this.montarChave(registro.alunoId, registro.atividadeId);
        this.cachePlanos.set(chave, registro);
        if (!devePersistirNoBanco || !this.supabaseService.isConfigured()) {
            return;
        }
        try {
            const client = this.supabaseService.getClient();
            const { error } = await client.from('planos_estudo_aluno').upsert({
                aluno_id: registro.alunoId,
                atividade_id: registro.atividadeId,
                status_geracao: registro.statusGeracao,
                status_aprovacao: registro.statusAprovacao,
                gaps_processados: gapsProcessados,
                plano_cards: registro.plano,
                modelo_ia: registro.modeloIa,
                erro_mensagem: registro.erroMensagem,
            }, { onConflict: 'aluno_id,atividade_id' });
            if (error) {
                this.logger.warn(`Falha ao persistir planos_estudo_aluno (${chave}): ${error.message}`);
            }
        }
        catch (error) {
            this.logger.warn(`Exceção ao persistir planos_estudo_aluno (${chave}): ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    async submeterDiagnostico(dto) {
        const inicioMs = Date.now();
        const { questoes, origemBanco } = await this.carregarQuestoesDaAtividade(dto.atividadeId);
        const respostasPorQuestao = new Map();
        for (const item of dto.respostas) {
            respostasPorQuestao.set(item.questaoId, item.alternativaEscolhida.trim().toLowerCase());
        }
        const linhasRespostasBanco = [];
        const gruposPorTopico = new Map();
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
                    enunciadoCurto: (0, diagnostico_schema_1.truncarTextoLimpo)(questao.enunciado, 160),
                    alternativaEscolhida: escolhida || 'em_branco',
                    alternativaCorreta: correta,
                });
            }
            gruposPorTopico.set(chaveGrupo, grupoAtual);
        }
        const total = questoes.length;
        const percentualAcerto = total > 0 ? Math.round((acertos / total) * 1000) / 10 : 0;
        const gapsDetectados = Array.from(gruposPorTopico.values())
            .filter((grupo) => grupo.questoesErradas.length > 0)
            .map((grupo) => ({
            topicoGap: grupo.topicoGap,
            codigoHabilidade: grupo.codigoHabilidade,
            totalErros: grupo.questoesErradas.length,
            totalQuestoes: grupo.totalQuestoes,
            nivelCriticidade: this.classificarCriticidade(grupo.questoesErradas.length),
            questoesErradas: grupo.questoesErradas,
        }))
            .sort((a, b) => b.totalErros - a.totalErros);
        let persistidoNoBanco = false;
        if (origemBanco && this.supabaseService.isConfigured()) {
            const client = this.supabaseService.getClient();
            const { error: insertError } = await client
                .from('respostas_alunos')
                .insert(linhasRespostasBanco);
            if (insertError) {
                this.logger.error(`Erro ao inserir respostas_alunos (aluno=${dto.alunoId}): ${insertError.message}`);
                throw new common_1.BadRequestException(`Não foi possível registrar as respostas no banco: ${insertError.message}`);
            }
            persistidoNoBanco = true;
        }
        const subturmasAlocadas = persistidoNoBanco
            ? await this.buscarSubturmasAlocadasNoBanco(dto.alunoId, gapsDetectados.map((g) => g.codigoHabilidade))
            : this.simularSubturmasParaGaps(gapsDetectados);
        const statusAprovacaoEsperado = this.resolverStatusAprovacao(dto.modoDemonstracaoMvp);
        const agora = new Date().toISOString();
        if (gapsDetectados.length === 0) {
            const planoAvancado = {
                resumoCurto: `Excelente desempenho: ${acertos}/${total} acertos (100%). Todos os tópicos avaliados foram dominados e desafios avançados foram liberados.`,
                cards: [],
                modoAvancado: true,
                desafiosAvancados: diagnostico_schema_1.DESAFIOS_AVANCADOS_COMPACTOS,
            };
            await this.persistirEstadoPlano({
                alunoId: dto.alunoId,
                atividadeId: dto.atividadeId,
                statusGeracao: 'PRONTO',
                statusAprovacao: 'DISPONIVEL',
                modeloIa: 'sem-chamada-ia (100% dominado)',
                erroMensagem: null,
                atualizadoEm: agora,
                plano: planoAvancado,
            }, [], persistidoNoBanco);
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
        await this.persistirEstadoPlano({
            alunoId: dto.alunoId,
            atividadeId: dto.atividadeId,
            statusGeracao: 'GERANDO',
            statusAprovacao: statusAprovacaoEsperado,
            modeloIa: this.geminiService.getModelName(),
            erroMensagem: null,
            atualizadoEm: agora,
            plano: null,
        }, gapsDetectados, persistidoNoBanco);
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
    async processarConteudoIaEmBackground(alunoId, gapsDetectados, contexto = { atividadeId: nivelamento_seed_1.PROVA_NIVELAMENTO_ID }) {
        if (gapsDetectados.length === 0) {
            return;
        }
        const chave = this.montarChave(alunoId, contexto.atividadeId);
        const jobAtivo = this.jobsEmExecucao.get(chave);
        if (jobAtivo) {
            return jobAtivo;
        }
        const statusAprovacao = this.resolverStatusAprovacao(contexto.modoDemonstracaoMvp);
        const devePersistirBanco = this.supabaseService.isConfigured() &&
            contexto.atividadeId !== nivelamento_seed_1.PROVA_NIVELAMENTO_ID;
        const tarefa = (async () => {
            try {
                const prompt = (0, diagnostico_schema_1.montarPromptCompactoPorGaps)(gapsDetectados);
                const rawResultado = await this.geminiService.generateStructuredInsight(prompt, diagnostico_schema_1.PLANO_ESTUDO_CARDS_SCHEMA, diagnostico_schema_1.SYSTEM_INSTRUCTION_DIAGNOSTICO_MOBILE);
                const planoSanitizado = (0, diagnostico_schema_1.sanitizarPlanoParaMobile)(rawResultado);
                await this.persistirEstadoPlano({
                    alunoId,
                    atividadeId: contexto.atividadeId,
                    statusGeracao: 'PRONTO',
                    statusAprovacao,
                    modeloIa: this.geminiService.getModelName(),
                    erroMensagem: null,
                    atualizadoEm: new Date().toISOString(),
                    plano: planoSanitizado,
                }, gapsDetectados, devePersistirBanco);
                this.logger.log(`Plano de estudo IA concluído em background (${chave}) com status ${statusAprovacao}.`);
            }
            catch (error) {
                const mensagem = error instanceof Error
                    ? error.message
                    : 'Erro desconhecido ao processar plano com Gemini.';
                this.logger.error(`Falha no processamento assíncrono IA (${chave}): ${mensagem}`);
                await this.persistirEstadoPlano({
                    alunoId,
                    atividadeId: contexto.atividadeId,
                    statusGeracao: 'ERRO',
                    statusAprovacao,
                    modeloIa: this.geminiService.getModelName(),
                    erroMensagem: (0, diagnostico_schema_1.truncarTextoLimpo)(mensagem, 240),
                    atualizadoEm: new Date().toISOString(),
                    plano: null,
                }, gapsDetectados, devePersistirBanco);
            }
            finally {
                this.jobsEmExecucao.delete(chave);
            }
        })();
        this.jobsEmExecucao.set(chave, tarefa);
        return tarefa;
    }
    async buscarPlanoPorAlunoEAtividade(alunoId, atividadeId) {
        const chave = this.montarChave(alunoId, atividadeId);
        if (this.supabaseService.isConfigured() &&
            atividadeId !== nivelamento_seed_1.PROVA_NIVELAMENTO_ID) {
            const client = this.supabaseService.getClient();
            const { data, error } = await client
                .from('planos_estudo_aluno')
                .select('aluno_id, atividade_id, status_geracao, status_aprovacao, modelo_ia, erro_mensagem, atualizado_em, plano_cards')
                .eq('aluno_id', alunoId)
                .eq('atividade_id', atividadeId)
                .maybeSingle();
            if (!error && data) {
                const row = data;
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
            throw new common_1.NotFoundException(`Nenhum plano de estudo encontrado para aluno "${alunoId}" na atividade "${atividadeId}".`);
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
};
exports.DiagnosticoService = DiagnosticoService;
exports.DiagnosticoService = DiagnosticoService = DiagnosticoService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_1.SupabaseService,
        gemini_service_1.GeminiService,
        config_1.ConfigService])
], DiagnosticoService);
//# sourceMappingURL=diagnostico.service.js.map