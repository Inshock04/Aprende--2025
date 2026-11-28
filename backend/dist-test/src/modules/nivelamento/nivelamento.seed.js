"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROVA_NIVELAMENTO_MATEMATICA = exports.TOPICOS_NIVELAMENTO_ORDEM = exports.PROVA_NIVELAMENTO_TITULO = exports.PROVA_NIVELAMENTO_ID = void 0;
exports.obterProvaSemGabarito = obterProvaSemGabarito;
exports.PROVA_NIVELAMENTO_ID = 'diagnostica-matematica-basica-logica-v1';
exports.PROVA_NIVELAMENTO_TITULO = 'Prova Diagnóstica de Nivelamento — Matemática Básica e Lógica';
exports.TOPICOS_NIVELAMENTO_ORDEM = [
    'Frações e Proporção',
    'Equação de 1º Grau',
    'Porcentagem e Regra de Três',
];
exports.PROVA_NIVELAMENTO_MATEMATICA = [
    {
        id: 'niv-q1',
        enunciado: 'Uma receita de bolo leva 3/4 de xícara de açúcar para render 12 porções. Mantendo exatamente a mesma proporção, qual quantidade de açúcar será necessária para preparar 24 porções?',
        alternativas: [
            { id: 'a', texto: '3/8 de xícara' },
            { id: 'b', texto: '6/8 de xícara' },
            { id: 'c', texto: '3/2 de xícara (1 xícara e meia)' },
            { id: 'd', texto: '9/4 de xícara' },
        ],
        alternativa_correta: 'c',
        topico_gap: 'Frações e Proporção',
        explicacao_base: 'Proporcionalidade direta aplicada à multiplicação e simplificação de frações.',
    },
    {
        id: 'niv-q2',
        enunciado: 'Em uma escola, 2/5 dos alunos participam do clube de robótica e 1/4 participa do clube de xadrez, sendo que nenhum aluno participa dos dois ao mesmo tempo. Qual fração do total de alunos participa de um desses dois clubes?',
        alternativas: [
            { id: 'a', texto: '3/9' },
            { id: 'b', texto: '3/20' },
            { id: 'c', texto: '13/20' },
            { id: 'd', texto: '11/20' },
        ],
        alternativa_correta: 'c',
        topico_gap: 'Frações e Proporção',
        explicacao_base: 'Adição de frações com denominadores diferentes utilizando frações equivalentes (MMC).',
    },
    {
        id: 'niv-q3',
        enunciado: 'Resolva a equação de 1º grau: 3x - 7 = 14. Qual é o valor de x que torna a igualdade verdadeira?',
        alternativas: [
            { id: 'a', texto: 'x = 3' },
            { id: 'b', texto: 'x = 7' },
            { id: 'c', texto: 'x = 21' },
            { id: 'd', texto: 'x = 5' },
        ],
        alternativa_correta: 'b',
        topico_gap: 'Equação de 1º Grau',
        explicacao_base: 'Isolamento da incógnita por meio de operações inversas (adição e divisão).',
    },
    {
        id: 'niv-q4',
        enunciado: 'O dobro de um número somado a 15 é igual ao triplo desse mesmo número menos 5. Qual é esse número?',
        alternativas: [
            { id: 'a', texto: '10' },
            { id: 'b', texto: '15' },
            { id: 'c', texto: '20' },
            { id: 'd', texto: '25' },
        ],
        alternativa_correta: 'c',
        topico_gap: 'Equação de 1º Grau',
        explicacao_base: 'Modelagem algébrica de enunciado lógico em equação de 1º grau e agrupamento de termos semelhantes.',
    },
    {
        id: 'niv-q5',
        enunciado: 'Um livro didático que custava R$ 80,00 recebeu um desconto de 15% durante a semana literária. Qual passou a ser o preço final do livro?',
        alternativas: [
            { id: 'a', texto: 'R$ 65,00' },
            { id: 'b', texto: 'R$ 68,00' },
            { id: 'c', texto: 'R$ 72,00' },
            { id: 'd', texto: 'R$ 92,00' },
        ],
        alternativa_correta: 'b',
        topico_gap: 'Porcentagem e Regra de Três',
        explicacao_base: 'Cálculo de percentual sobre um valor base e aplicação de desconto.',
    },
    {
        id: 'niv-q6',
        enunciado: 'Quatro impressoras iguais imprimem 600 apostilas em 3 horas de funcionamento contínuo. Mantendo o mesmo ritmo, quantas apostilas essas mesmas quatro impressoras imprimirão em 5 horas?',
        alternativas: [
            { id: 'a', texto: '800 apostilas' },
            { id: 'b', texto: '900 apostilas' },
            { id: 'c', texto: '1.000 apostilas' },
            { id: 'd', texto: '1.200 apostilas' },
        ],
        alternativa_correta: 'c',
        topico_gap: 'Porcentagem e Regra de Três',
        explicacao_base: 'Regra de três simples envolvendo grandezas diretamente proporcionais.',
    },
];
function obterProvaSemGabarito() {
    return exports.PROVA_NIVELAMENTO_MATEMATICA.map(({ alternativa_correta: _oculta, ...questaoPublica }) => questaoPublica);
}
//# sourceMappingURL=nivelamento.seed.js.map