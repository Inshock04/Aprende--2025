import {
  Aluno,
  AulaChamada,
  DiarioClasseState,
  Disciplina,
  FrequenciaRegistro,
  GradeHoraria,
  NotaAluno,
  NotaSubstitutivaAluno,
  PeriodoAula,
  PeriodoLetivo,
  PlanoAvaliacaoItem,
  PlanoAvaliativoConfig,
  StatusFrequencia,
} from '../types/diarioClasse';
import { gerarAulasDaGrade } from '../utils/diarioClasseCalc';

export const DATA_REFERENCIA_DEMO = '2026-05-14';

// Turma com 12 alunos em ordem alfabética (Nº 01 a 12)
const NOMES_TURMA_ES = [
  'Ana Clara Oliveira Santos',
  'Bruno Henrique Costa Lima',
  'Camila Vitória Ferreira Souza',
  'Daniel Augusto Pereira Alves',
  'Eduarda Beatriz Rodrigues Silva',
  'Felipe Gabriel Martins Rocha',
  'Gabriela Cristina Almeida Dias',
  'Henrique Lucas Barbosa Moura',
  'Isabela Fernanda Ribeiro Gomes',
  'João Pedro Carvalho Nogueira',
  'Larissa Manuela Teixeira Cardoso',
  'Lucas Matheus Nascimento Freitas',
];

const NOMES_TURMA_MAT = [
  'Alice Helena Duarte Pires',
  'Arthur Miguel Rezende Lopes',
  'Beatriz Carolina Fonseca Cunha',
  'Caio Alexandre Moreira Prado',
  'Davi Lucas Batista Vieira',
  'Emanuelly Vitória Campos Borges',
  'Enzo Gabriel Guimarães Ramos',
  'Giovanna Letícia Azevedo Cruz',
  'Gustavo Henrique Santana Brito',
  'Helena Beatriz Macedo Andrade',
  'Igor Matheus Farias Teixeira',
  'Júlia Fernanda Nobre Pinto',
];

const NOMES_TURMA_BD = [
  'Amanda Cristina Silveira Neves',
  'Bernardo Augusto Lacerda Maia',
  'Clarice Fernanda Assis Peixoto',
  'Diego Rafael Marques Borges',
  'Estela Mariana Coelho Moraes',
  'Fábio Júnior Dantas Pacheco',
  'Heloísa Helena Vargas Coutinho',
  'Ian Guilherme Ferraz Porto',
  'Joana Vitória Mesquita Ramos',
  'Leonardo César Antunes Braga',
  'Lívia Maria Mendonça Xavier',
  'Marcelo Henrique Gusmão Sales',
];

const CONTEUDOS_ENG_SOFT = [
  'Ciclo de vida de software, processos ágeis e introdução ao Scrum',
  'Engenharia de Requisitos: requisitos funcionais, não funcionais e histórias de usuário',
  'Modelagem UML: Diagramas de Casos de Uso e especificação de cenários',
  'Modelagem de Dados e Diagramas de Classes — associações, agregação e composição',
  'Arquitetura em Camadas, MVC e Clean Architecture aplicada a sistemas web',
  'Padrões de Projeto Criacionais (Factory Method, Builder e Singleton)',
  'Padrões Estruturais e Comportamentais (Adapter, Strategy e Observer)',
  'Qualidade de Software: testes unitários, integração contínua e cobertura',
  'Apresentação parcial das equipes — Avaliação em Grupo 1 (Modelagem)',
  'Revisão integrada de Arquitetura e Padrões para Prova P2',
];

const CONTEUDOS_MATEMATICA = [
  'Matrizes, operações matriciais e aplicações em sistemas lineares',
  'Determinantes de ordem 2 e 3 — Regra de Sarrus e propriedades',
  'Escalonamento de sistemas lineares e classificação SPD, SPI e SI',
  'Análise Combinatória: Princípio Fundamental da Contagem e Fatorial',
  'Arranjos, Permutações e Combinações simples aplicadas a problemas',
  'Probabilidade condicional e eventos independentes',
  'Geometria Analítica: distância entre dois pontos e ponto médio',
  'Equação geral e reduzida da reta no plano cartesiano',
];

const CONTEUDOS_BANCO = [
  'Modelo Entidade-Relacionamento estendido e normalização (1FN, 2FN, 3FN)',
  'Consultas SQL avançadas: junções internas, externas e subconsultas',
  'Índices B-Tree, planos de execução (EXPLAIN ANALYZE) e tuning',
  'Transações ACID, níveis de isolamento e controle de concorrência',
  'Triggers, Functions e Stored Procedures em PostgreSQL',
];

function criarAlunos(disciplinaId: string, nomes: string[], baseMat: number): Aluno[] {
  return nomes.map((nomeCompleto, idx) => ({
    id: `alu-${disciplinaId}-${String(idx + 1).padStart(2, '0')}`,
    disciplinaId,
    numeroChamada: idx + 1,
    nomeCompleto,
    matricula: `${2026}${baseMat + idx * 13}`,
    ativo: true,
  }));
}

export function criarEstadoInicialDiario(): DiarioClasseState {
  const disciplinas: Disciplina[] = [
    {
      id: 'disc-es-a',
      anoSemestre: '2026 / 1º Semestre',
      nome: 'Matemática',
      turmaCodigo: '1º A',
      labelCompleto: '1º A — Matemática',
      turno: 'Manhã',
      professorNome: 'Profa. Ana Lima',
      cargaHoraria: 80,
    },
    {
      id: 'disc-mat-3b',
      anoSemestre: '2026 / 1º Semestre',
      nome: 'Português',
      turmaCodigo: '1º B',
      labelCompleto: '1º B — Português',
      turno: 'Manhã',
      professorNome: 'Profa. Ana Lima',
      cargaHoraria: 80,
    },
    {
      id: 'disc-bd-b',
      anoSemestre: '2026 / 1º Semestre',
      nome: 'História',
      turmaCodigo: '2º A',
      labelCompleto: '2º A — História',
      turno: 'Tarde',
      professorNome: 'Profa. Ana Lima',
      cargaHoraria: 60,
    },
    {
      id: 'disc-es-2026-2',
      anoSemestre: '2026 / 2º Semestre',
      nome: 'Matemática',
      turmaCodigo: '1º A',
      labelCompleto: '1º A — Matemática',
      turno: 'Manhã',
      professorNome: 'Profa. Ana Lima',
      cargaHoraria: 80,
    },
  ];

  const alunos: Aluno[] = [
    ...criarAlunos('disc-es-a', NOMES_TURMA_ES, 10410),
    ...criarAlunos('disc-mat-3b', NOMES_TURMA_MAT, 20820),
    ...criarAlunos('disc-bd-b', NOMES_TURMA_BD, 30510),
    ...criarAlunos('disc-es-2026-2', NOMES_TURMA_ES, 40910),
  ];

  const gradeHoraria: GradeHoraria[] = [
    // Engenharia de Software - Turma A: Terças (1ª e 2ª geminadas) e Quintas (3ª e 4ª geminadas)
    { id: 'gr-es-1', disciplinaId: 'disc-es-a', diaSemana: 2, numeroAula: 1, horarioInicio: '19:00', horarioFim: '19:50' },
    { id: 'gr-es-2', disciplinaId: 'disc-es-a', diaSemana: 2, numeroAula: 2, horarioInicio: '19:50', horarioFim: '20:40' },
    { id: 'gr-es-3', disciplinaId: 'disc-es-a', diaSemana: 4, numeroAula: 3, horarioInicio: '20:50', horarioFim: '21:40' },
    { id: 'gr-es-4', disciplinaId: 'disc-es-a', diaSemana: 4, numeroAula: 4, horarioInicio: '21:40', horarioFim: '22:30' },

    // Matemática Aplicada - 3º Ano B: Segundas (1ª e 2ª geminadas) e Quartas (3ª)
    { id: 'gr-mat-1', disciplinaId: 'disc-mat-3b', diaSemana: 1, numeroAula: 1, horarioInicio: '07:30', horarioFim: '08:20' },
    { id: 'gr-mat-2', disciplinaId: 'disc-mat-3b', diaSemana: 1, numeroAula: 2, horarioInicio: '08:20', horarioFim: '09:10' },
    { id: 'gr-mat-3', disciplinaId: 'disc-mat-3b', diaSemana: 3, numeroAula: 3, horarioInicio: '09:30', horarioFim: '10:20' },

    // Banco de Dados II - Turma B: Quartas (1ª e 2ª) e Sextas (1ª)
    { id: 'gr-bd-1', disciplinaId: 'disc-bd-b', diaSemana: 3, numeroAula: 1, horarioInicio: '19:00', horarioFim: '19:50' },
    { id: 'gr-bd-2', disciplinaId: 'disc-bd-b', diaSemana: 3, numeroAula: 2, horarioInicio: '19:50', horarioFim: '20:40' },
    { id: 'gr-bd-3', disciplinaId: 'disc-bd-b', diaSemana: 5, numeroAula: 1, horarioInicio: '19:00', horarioFim: '19:50' },

    // 2026/2
    { id: 'gr-arq-1', disciplinaId: 'disc-es-2026-2', diaSemana: 2, numeroAula: 1, horarioInicio: '19:00', horarioFim: '19:50' },
    { id: 'gr-arq-2', disciplinaId: 'disc-es-2026-2', diaSemana: 2, numeroAula: 2, horarioInicio: '19:50', horarioFim: '20:40' },
  ];

  const aulasChamada: AulaChamada[] = [];
  const frequenciaRegistros: FrequenciaRegistro[] = [];
  const planosConfig: PlanoAvaliativoConfig[] = [];
  const planoItens: PlanoAvaliacaoItem[] = [];
  const notasAluno: NotaAluno[] = [];
  const notasSubstitutiva: NotaSubstitutivaAluno[] = [];

  for (const disc of disciplinas) {
    const alunosDisc = alunos.filter((a) => a.disciplinaId === disc.id);
    const conteudos =
      disc.id === 'disc-mat-3b'
        ? CONTEUDOS_MATEMATICA
        : disc.id === 'disc-bd-b'
          ? CONTEUDOS_BANCO
          : CONTEUDOS_ENG_SOFT;

    const periodosAula: PeriodoAula[] = ['1B', '2B'];

    for (const per of periodosAula) {
      const geradas = gerarAulasDaGrade(
        disc.id,
        disc.anoSemestre,
        per,
        gradeHoraria,
        DATA_REFERENCIA_DEMO,
      );

      geradas.forEach((aula, idxAula) => {
        const isLancada =
          disc.anoSemestre === '2026 / 1º Semestre' && aula.data <= '2026-05-07';

        if (isLancada) {
          aula.status = 'LANCADA';
          aula.conteudoMinistrado = conteudos[idxAula % conteudos.length];
          aula.lancadoEm = `${aula.data}T22:15:00Z`;

          alunosDisc.forEach((aluno, idxAluno) => {
            let status: StatusFrequencia = 'P';
            let observacaoJustificativa: string | undefined;

            // Alunos 02 (Bruno, idx 1) e 11 (Larissa, idx 10): < 75% (Reprovado por Falta)
            if (idxAluno === 1 && idxAula % 3 !== 0) {
              status = 'F';
            } else if (idxAluno === 10 && (idxAula % 3 === 1 || idxAula % 5 === 0)) {
              status = 'F';
            }
            // Aluno 04 (Daniel, idx 3): aulas geminadas divergentes (P na 1ª/3ª, F na 2ª/4ª)
            else if (idxAluno === 3 && (aula.numeroAula === 2 || aula.numeroAula === 4) && idxAula < 8) {
              status = 'F';
            }
            // Aluno 07 (Gabriela, idx 6): Faltas Justificadas (FJ) que NÃO penalizam cálculo LDB
            else if (idxAluno === 6 && (idxAula === 3 || idxAula === 7 || idxAula === 11)) {
              status = 'FJ';
              observacaoJustificativa = 'Atestado médico entregue à coordenação';
            }
            // Aluno 12 (Lucas, idx 11): alerta preventivo (~79%)
            else if (idxAluno === 11 && idxAula % 5 === 1) {
              status = 'F';
            }

            frequenciaRegistros.push({
              id: `freq-${aula.id}-${aluno.id}`,
              aulaChamadaId: aula.id,
              alunoId: aluno.id,
              status,
              observacaoJustificativa,
            });
          });
        }

        aulasChamada.push(aula);
      });
    }

    const periodosPlano: PeriodoLetivo[] = ['SEMESTRE', '1B', '2B'];
    for (const per of periodosPlano) {
      const configId = `plano-${disc.id}-${per}`;
      const isMat = disc.id === 'disc-mat-3b';
      const isBd = disc.id === 'disc-bd-b';

      planosConfig.push({
        id: configId,
        disciplinaId: disc.id,
        periodo: per,
        regraCalculo: isMat
          ? 'soma_pontos'
          : isBd
            ? 'media_aritmetica'
            : 'media_ponderada',
        criterioTextoLivre: isMat
          ? 'Critério: P1 (até 4,0 pts) + P2 (até 4,0 pts) + SEM1 (até 2,0 pts) = Total 10,0 pts. P3 como Exame Final para quem ficar abaixo de 6,0.'
          : isBd
            ? 'Critério: Média Aritmética Simples entre LAB1, P1 e P2.'
            : 'Critério: Média = (P1*0.35 + AG1*0.15 + SEM2*0.15 + P2*0.35). P3 substitutiva para menor nota entre P1 e P2 (trava de não-prejuízo).',
        regraP3: isMat ? 'exame_final' : isBd ? 'sem_p3' : 'substitui_menor_p1_p2',
        permitirP3Aprovados: false,
        limitarPosExameMediaCorte: false,
        notaMinimaAprovacao: 6.0,
        ultimaAlteracaoEm: '2026-05-11T21:10:00Z',
      });

      const itensBase: Omit<PlanoAvaliacaoItem, 'id' | 'disciplinaId' | 'periodo'>[] = isMat
        ? [
            {
              sigla: 'P1',
              nomeDescricao: 'Prova Escrita P1 - Matrizes, Determinantes e Sistemas',
              dataPrevista: '2026-03-25',
              peso: 1,
              valorMaximo: 4.0,
              tagProvaBase: 'P1',
              ordem: 1,
            },
            {
              sigla: 'P2',
              nomeDescricao: 'Prova Escrita P2 - Combinatória e Geometria Analítica',
              dataPrevista: '2026-05-27',
              peso: 1,
              valorMaximo: 4.0,
              tagProvaBase: 'P2',
              ordem: 2,
            },
            {
              sigla: 'SEM1',
              nomeDescricao: 'Seminário Aplicado - Modelagem Matemática',
              dataPrevista: '2026-06-10',
              peso: 1,
              valorMaximo: 2.0,
              tagProvaBase: null,
              ordem: 3,
            },
          ]
        : isBd
          ? [
              {
                sigla: 'LAB1',
                nomeDescricao: 'Laboratório Prático - Normalização e Índices SQL',
                dataPrevista: '2026-03-20',
                peso: 1,
                valorMaximo: 10.0,
                tagProvaBase: null,
                ordem: 1,
              },
              {
                sigla: 'P1',
                nomeDescricao: 'Prova 1 - Consultas Avançadas e Tuning',
                dataPrevista: '2026-04-17',
                peso: 1,
                valorMaximo: 10.0,
                tagProvaBase: 'P1',
                ordem: 2,
              },
              {
                sigla: 'P2',
                nomeDescricao: 'Prova 2 - Transações ACID, Triggers e Segurança',
                dataPrevista: '2026-06-12',
                peso: 1,
                valorMaximo: 10.0,
                tagProvaBase: 'P2',
                ordem: 3,
              },
            ]
          : [
              {
                sigla: 'P1',
                nomeDescricao: 'Prova Escrita P1 - Engenharia de Requisitos e UML',
                dataPrevista: '2026-03-31',
                peso: 0.35,
                valorMaximo: 10.0,
                tagProvaBase: 'P1',
                ordem: 1,
              },
              {
                sigla: 'AG1',
                nomeDescricao: 'Avaliação em Grupo 1 - Modelagem de Dados e Casos de Uso',
                dataPrevista: '2026-04-16',
                peso: 0.15,
                valorMaximo: 10.0,
                tagProvaBase: null,
                ordem: 2,
              },
              {
                sigla: 'SEM2',
                nomeDescricao: 'Seminário 2 - Apresentação de Arquitetura de Software',
                dataPrevista: '2026-05-07',
                peso: 0.15,
                valorMaximo: 10.0,
                tagProvaBase: null,
                ordem: 3,
              },
              {
                sigla: 'P2',
                nomeDescricao: 'Prova Escrita P2 - Padrões de Projeto e Testes',
                dataPrevista: '2026-06-16',
                peso: 0.35,
                valorMaximo: 10.0,
                tagProvaBase: 'P2',
                ordem: 4,
              },
            ];

      const itensCriados: PlanoAvaliacaoItem[] = itensBase.map((item) => ({
        ...item,
        id: `item-${disc.id}-${per}-${item.sigla.toLowerCase()}`,
        disciplinaId: disc.id,
        periodo: per,
      }));
      planoItens.push(...itensCriados);

      // Cenários específicos para Engenharia de Software (12 alunos) demonstrando todas as regras de P3
      const cenariosEngSoft: Record<
        number,
        { notas: [number, number, number, number]; p3: number | null; obs?: Record<string, string> }
      > = {
        0: { notas: [8.5, 9.0, 8.8, 8.2], p3: null }, // Ana Clara - Aprovada direta
        1: { notas: [7.0, 6.5, 7.2, 6.8], p3: null }, // Bruno - Nota ok, mas Reprovado por Falta (<75%)
        2: {
          notas: [7.5, 6.0, 8.0, 7.0],
          p3: null,
          obs: { AG1: 'Entregou com atraso (-0,5 pt conforme combinado)' },
        }, // Camila - Aprovada com obs
        3: { notas: [6.8, 7.5, 7.0, 6.5], p3: null }, // Daniel - Aprovado
        4: { notas: [4.5, 5.5, 6.0, 4.8], p3: null }, // Eduarda - MP < 6.0, P3 em branco -> Em Exame / P3
        5: { notas: [2.0, 7.0, 7.5, 6.5], p3: 8.0 }, // Felipe - P1=2.0 substituída por P3=8.0 (Regra A) ou Exame (Regra B)
        6: { notas: [8.0, 8.5, 9.0, 7.8], p3: null }, // Gabriela - Aprovada (com FJ abonadas)
        7: { notas: [5.0, 5.5, 5.0, 4.5], p3: 3.0 }, // Henrique - P3=3.0 menor que P1/P2 -> descartada (não-prejuízo)
        8: { notas: [5.2, 5.8, 6.0, 4.0], p3: null }, // Isabela - MP < 6.0, P3 em branco -> Em Exame / P3
        9: { notas: [7.0, 6.5, 7.0, 2.5], p3: 7.5 }, // João Pedro - P2=2.5 substituída por P3=7.5 (Regra A)
        10: { notas: [3.5, 5.0, 4.5, 4.0], p3: null }, // Larissa - Reprovado por Falta (<75%, P3 bloqueada no Exame)
        11: { notas: [7.8, 8.0, 7.5, 7.4], p3: null }, // Lucas - Aprovado
      };

      alunosDisc.forEach((aluno, idxAluno) => {
        if (!isMat && !isBd && cenariosEngSoft[idxAluno]) {
          const cen = cenariosEngSoft[idxAluno];
          itensCriados.forEach((item, idxItem) => {
            notasAluno.push({
              id: `nota-${item.id}-${aluno.id}`,
              avaliacaoItemId: item.id,
              alunoId: aluno.id,
              nota: cen.notas[idxItem] ?? 7.0,
              observacao: cen.obs?.[item.sigla],
            });
          });
          if (cen.p3 !== null) {
            notasSubstitutiva.push({
              id: `sub-${disc.id}-${per}-${aluno.id}`,
              disciplinaId: disc.id,
              periodo: per,
              alunoId: aluno.id,
              nota: cen.p3,
            });
          }
          return;
        }

        const perfilBaixo = idxAluno === 4 || idxAluno === 5 || idxAluno === 7 || idxAluno === 10;
        itensCriados.forEach((item, idxItem) => {
          const fator = item.valorMaximo / 10;
          const base10 = perfilBaixo
            ? 4.4 + (idxAluno % 3) * 0.4
            : 6.8 + ((idxAluno * 5 + idxItem) % 25) / 10;
          const variacao = ((idxAluno + idxItem * 2) % 5) * 0.25 - 0.4;
          const nota = Math.max(
            0.5,
            Math.min(item.valorMaximo, Math.round((base10 + variacao) * fator * 10) / 10),
          );

          notasAluno.push({
            id: `nota-${item.id}-${aluno.id}`,
            avaliacaoItemId: item.id,
            alunoId: aluno.id,
            nota,
          });
        });

        if (!isBd && idxAluno === 5) {
          notasSubstitutiva.push({
            id: `sub-${disc.id}-${per}-${aluno.id}`,
            disciplinaId: disc.id,
            periodo: per,
            alunoId: aluno.id,
            nota: 8.0,
          });
        }
      });
    }
  }

  return {
    disciplinas,
    alunos,
    gradeHoraria,
    aulasChamada,
    frequenciaRegistros,
    planosConfig,
    planoItens,
    notasAluno,
    notasSubstitutiva,
  };
}
