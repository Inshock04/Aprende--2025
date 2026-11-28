import {
  Aluno,
  Disciplina,
  PeriodoLetivo,
  PlanoAvaliacaoItem,
  PlanoAvaliativoConfig,
  ResumoFrequenciaAluno,
  ResumoNotasAluno,
} from '../types/diarioClasse';
import {
  formatarNota,
  getPeriodoLabel,
  getSituacaoFinalLabel,
} from './diarioClasseCalc';

export interface LinhaExportacaoDiario {
  aluno: Aluno;
  notasPorItem: Map<string, number | null>;
  notaP3: number | null;
  resumoNotas: ResumoNotasAluno;
  resumoFreq: ResumoFrequenciaAluno;
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getRegraCalculoLabel(regra: PlanoAvaliativoConfig['regraCalculo']): string {
  if (regra === 'media_ponderada') return 'Por Peso';
  if (regra === 'media_aritmetica') return 'Média';
  return 'Soma';
}

function getRegraP3Label(regraP3: PlanoAvaliativoConfig['regraP3']): string {
  if (regraP3 === 'sem_p3') return 'Sem P3';
  if (regraP3 === 'substitui_menor_p1_p2') return 'Substitutiva (P1/P2)';
  return 'Exame Final';
}

// ============================================================================
// GERADOR ZIP (STORE) + OOXML (.xlsx) SEM DEPENDÊNCIAS EXTERNAS
// ============================================================================
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function criarZipStore(files: Array<{ name: string; content: string }>): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = encoder.encode(file.content);
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression: STORE (0)
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0x5421, true); // Mod date
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // Compression: STORE
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((acc, part) => acc + part.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLength = offset + centralSize + eocd.length;
  const result = new Uint8Array(totalLength);
  let pos = 0;
  for (const part of localParts) {
    result.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    result.set(part, pos);
    pos += part.length;
  }
  result.set(eocd, pos);
  return result;
}

function colIndexToLetter(colIdxZeroBased: number): string {
  let n = colIdxZeroBased + 1;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

type XlsxCellValue = string | number | null;

function buildSheetXml(
  rows: Array<{ cells: XlsxCellValue[]; style?: number }>,
  colWidths: number[],
): string {
  const colsXml = colWidths
    .map(
      (w, idx) =>
        `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`,
    )
    .join('');

  const rowsXml = rows
    .map((row, rIdx) => {
      const rowNum = rIdx + 1;
      const cellsXml = row.cells
        .map((val, cIdx) => {
          const ref = `${colIndexToLetter(cIdx)}${rowNum}`;
          if (val === null || val === '') {
            return '';
          }
          if (typeof val === 'number' && Number.isFinite(val)) {
            const styleId = row.style ?? 3;
            return `<c r="${ref}" s="${styleId}" t="n"><v>${val}</v></c>`;
          }
          const styleId = row.style ?? 0;
          return `<c r="${ref}" s="${styleId}" t="inlineStr"><is><t>${escapeXml(String(val))}</t></is></c>`;
        })
        .filter(Boolean)
        .join('');
      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml}</sheetData>
</worksheet>`;
}

export function gerarBufferDiarioXLSX(params: {
  disciplina: Disciplina;
  periodo: PeriodoLetivo;
  config: PlanoAvaliativoConfig;
  itensPlano: PlanoAvaliacaoItem[];
  linhas: LinhaExportacaoDiario[];
}): Uint8Array {
  const { disciplina, config, itensPlano, linhas } = params;
  const temP3 = config.regraP3 !== 'sem_p3';

  const headerRow: string[] = [
    'Nº',
    'Nome do Aluno',
    ...itensPlano.map((i) => i.sigla),
    'MP',
    ...(temP3 ? ['P3'] : []),
    'MF',
    'Freq. (%)',
    'Faltas',
    'Situação Final',
  ];

  const rows: Array<{ cells: XlsxCellValue[]; style?: number }> = [
    {
      cells: [
        `Diário de Classe — ${disciplina.labelCompleto}`,
        `Cálculo: ${getRegraCalculoLabel(config.regraCalculo)}`,
        `P3: ${getRegraP3Label(config.regraP3)}`,
      ],
      style: 1,
    },
    { cells: [] },
    { cells: headerRow, style: 2 },
    ...linhas.map(({ aluno, notasPorItem, notaP3, resumoNotas, resumoFreq }) => ({
      cells: [
        String(aluno.numeroChamada).padStart(2, '0'),
        aluno.nomeCompleto,
        ...itensPlano.map((i) => {
          const n = notasPorItem.get(i.id) ?? null;
          return n !== null ? Number(n.toFixed(1)) : '—';
        }),
        resumoNotas.mediaParcial !== null ? Number(resumoNotas.mediaParcial.toFixed(1)) : '—',
        ...(temP3 ? [notaP3 !== null ? Number(notaP3.toFixed(1)) : '—'] : []),
        resumoNotas.mediaFinal !== null ? Number(resumoNotas.mediaFinal.toFixed(1)) : '—',
        `${resumoFreq.percentualFrequencia.toFixed(1).replace('.', ',')}%`,
        resumoFreq.totalFaltas,
        getSituacaoFinalLabel(resumoNotas.situacaoFinal),
      ],
    })),
  ];

  const colWidths = [
    6,
    34,
    ...itensPlano.map(() => 10),
    10,
    ...(temP3 ? [10] : []),
    10,
    12,
    10,
    22,
  ];

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Notas" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="0.0"/>
  </numFmts>
  <fonts count="3">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="12"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF181B20"/></patternFill></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
  </cellXfs>
</styleSheet>`;

  const sheetXml = buildSheetXml(rows, colWidths);

  return criarZipStore([
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: rootRelsXml },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
    { name: 'xl/styles.xml', content: stylesXml },
    { name: 'xl/worksheets/sheet1.xml', content: sheetXml },
  ]);
}

/**
 * Exporta a tabela de notas em formato Excel (.xlsx).
 */
export function exportarDiarioExcel(params: {
  disciplina: Disciplina;
  periodo: PeriodoLetivo;
  config: PlanoAvaliativoConfig;
  itensPlano: PlanoAvaliacaoItem[];
  linhas: LinhaExportacaoDiario[];
}): void {
  const bytes = gerarBufferDiarioXLSX(params);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = params.disciplina.turmaCodigo.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `notas-${slug}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exporta o Diário Consolidado (Notas do Plano Avaliativo + P3 + Frequência LDB + Situação Final) em CSV UTF-8.
 */
export function exportarDiarioCSV(params: {
  disciplina: Disciplina;
  periodo: PeriodoLetivo;
  config: PlanoAvaliativoConfig;
  itensPlano: PlanoAvaliacaoItem[];
  linhas: LinhaExportacaoDiario[];
}): void {
  const { disciplina, periodo, config, itensPlano, linhas } = params;
  const periodoLabel = getPeriodoLabel(periodo);
  const temP3 = config.regraP3 !== 'sem_p3';

  const cabecalhoMeta = [
    [`Diário de Classe - ${disciplina.labelCompleto}`, `${disciplina.anoSemestre}`, periodoLabel],
    [
      `Professor: ${disciplina.professorNome}`,
      `Cálculo: ${getRegraCalculoLabel(config.regraCalculo)}`,
      `Regra P3: ${getRegraP3Label(config.regraP3)}`,
    ],
    [],
  ];

  const colunas = [
    'Nº',
    'Matrícula',
    'Nome do Aluno',
    ...itensPlano.map((i) => `${i.sigla} (${i.nomeDescricao})`),
    'Média Parcial (MP)',
    ...(temP3 ? ['P3'] : []),
    'Média Final (MF)',
    'Total Faltas',
    'Faltas Justificadas',
    'Frequência (%)',
    'Situação Final',
  ];

  const rows = linhas.map(({ aluno, notasPorItem, notaP3, resumoNotas, resumoFreq }) => [
    String(aluno.numeroChamada).padStart(2, '0'),
    aluno.matricula,
    aluno.nomeCompleto,
    ...itensPlano.map((i) => formatarNota(notasPorItem.get(i.id) ?? null)),
    formatarNota(resumoNotas.mediaParcial),
    ...(temP3 ? [formatarNota(notaP3)] : []),
    formatarNota(resumoNotas.mediaFinal),
    String(resumoFreq.totalFaltas),
    String(resumoFreq.totalFaltasJustificadas),
    `${resumoFreq.percentualFrequencia.toFixed(1).replace('.', ',')}%`,
    getSituacaoFinalLabel(resumoNotas.situacaoFinal),
  ]);

  const csvLines = [
    ...cabecalhoMeta.map((line) => line.map(escapeCsvCell).join(';')),
    colunas.map(escapeCsvCell).join(';'),
    ...rows.map((line) => line.map(escapeCsvCell).join(';')),
  ].join('\r\n');

  const blob = new Blob([`\uFEFF${csvLines}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = disciplina.turmaCodigo.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `diario-${slug}-${periodo.toLowerCase()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
