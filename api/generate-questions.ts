/**
 * Vercel Serverless Function: POST /api/generate-questions
 * Chama a API oficial do Google Gemini no servidor (mantendo GEMINI_API_KEY protegida).
 */
export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      message: 'GEMINI_API_KEY não configurada nas variáveis de ambiente do servidor.',
    });
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};

  const {
    kind = 'activity',
    subjectName = 'Matemática',
    targetName = 'Sala Toda',
    topics = [],
    difficulty = 'Médio',
    count = 4,
    includePad = true,
  } = body;

  const safeCount = Math.min(Math.max(Number(count) || 4, 1), 15);
  const topicsText = Array.isArray(topics) && topics.length > 0
    ? topics.join(', ')
    : subjectName;

  const prompt = [
    `Crie exatamente ${safeCount} questões pedagógicas inéditas em português do Brasil para uma ${kind === 'exam' ? 'prova formal' : 'atividade escolar'}.`,
    `Disciplina: ${subjectName}`,
    `Público-alvo / Turma: ${targetName}`,
    `Tópicos / Palavras-chave obrigatórios: ${topicsText}`,
    `Nível de dificuldade: ${difficulty}`,
    '',
    'Regras de formato:',
    '- Varie os tipos entre: "multiple_choice" (4 alternativas claras e exatamente 1 correta em correctAnswer array), "true_false" (correctAnswer deve ser "true" ou "false"), "essay" (dissertativa reflexiva)' +
      (includePad ? ' e "pad" (questão prática para o aluno resolver/desenhar na Lousa Digital Paint/PAD).' : '.'),
    '- Em "multiple_choice", preencha "options" com exatamente 4 textos de alternativas e "correctAnswer" com um array contendo exatamente 1 dessas alternativas.',
    '- Em "true_false", "correctAnswer" deve ser ["true"] ou ["false"].',
    '- Em "essay" e "pad", omita "options" e "correctAnswer".',
    '- Escreva enunciados objetivos, contextualizados e alinhados à BNCC.',
  ].join('\n');

  const responseSchema = {
    type: 'OBJECT',
    properties: {
      questions: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            type: {
              type: 'STRING',
              enum: includePad
                ? ['multiple_choice', 'true_false', 'essay', 'pad']
                : ['multiple_choice', 'true_false', 'essay'],
            },
            text: { type: 'STRING' },
            options: {
              type: 'ARRAY',
              items: { type: 'STRING' },
            },
            correctAnswer: {
              type: 'ARRAY',
              items: { type: 'STRING' },
            },
          },
          required: ['type', 'text'],
        },
      },
    },
    required: ['questions'],
  };

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model,
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: 'Você é um especialista pedagógico sênior da plataforma Aprende+. Gere questões claras, corretas e adequadas ao nível solicitado.',
            },
          ],
        },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 4096,
          responseMimeType: 'application/json',
          responseSchema,
        },
      }),
    });

    const payload = await geminiRes.json().catch(() => null);
    if (!geminiRes.ok) {
      return res.status(geminiRes.status).json({
        message: payload?.error?.message || `Erro ${geminiRes.status} na API do Gemini.`,
      });
    }

    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return res.status(502).json({ message: 'Resposta vazia retornada pelo Gemini.' });
    }

    const parsed = JSON.parse(rawText);
    return res.status(200).json({ data: { questions: parsed.questions || [], model } });
  } catch (err: any) {
    return res.status(500).json({
      message: err?.message || 'Erro interno ao gerar questões com Gemini.',
    });
  }
}
