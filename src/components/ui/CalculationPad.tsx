import { useRef, useState, useEffect, useCallback } from 'react';
import { Pencil, Eraser, RotateCcw, Trash2, Grid, CheckCircle2 } from 'lucide-react';

export interface PadAnswerValue {
  drawingDataUrl?: string;
  finalAnswerText?: string;
}

interface CalculationPadProps {
  value?: PadAnswerValue | string;
  onChange?: (val: PadAnswerValue) => void;
  readOnly?: boolean;
  isDarkMode: boolean;
}

const PEN_COLORS_DARK = ['#f8fafc', '#f97316', '#38bdf8', '#4ade80', '#f43f5e'];
const PEN_COLORS_LIGHT = ['#18181b', '#ea580c', '#0284c7', '#16a34a', '#e11d48'];

export default function CalculationPad({
  value,
  onChange,
  readOnly = false,
  isDarkMode,
}: CalculationPadProps) {
  const parsedValue: PadAnswerValue =
    typeof value === 'string'
      ? value.startsWith('data:image')
        ? { drawingDataUrl: value }
        : { finalAnswerText: value }
      : value || {};

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [strokeWidth, setStrokeWidth] = useState<number>(3);
  const [penColor, setPenColor] = useState<string>(isDarkMode ? '#f8fafc' : '#18181b');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [history, setHistory] = useState<string[]>([]);
  const [finalText, setFinalText] = useState<string>(parsedValue.finalAnswerText || '');
  const [hasDrawing, setHasDrawing] = useState<boolean>(Boolean(parsedValue.drawingDataUrl));

  const colors = isDarkMode ? PEN_COLORS_DARK : PEN_COLORS_LIGHT;

  useEffect(() => {
    setPenColor((prev) => {
      if (prev === '#f8fafc' && !isDarkMode) return '#18181b';
      if (prev === '#18181b' && isDarkMode) return '#f8fafc';
      return prev;
    });
  }, [isDarkMode]);

  useEffect(() => {
    setFinalText(parsedValue.finalAnswerText || '');
    setHasDrawing(Boolean(parsedValue.drawingDataUrl));
  }, [parsedValue.finalAnswerText, parsedValue.drawingDataUrl]);

  const restoreImageToCanvas = useCallback((dataUrl?: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!dataUrl) return;

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = dataUrl;
  }, []);

  useEffect(() => {
    if (!readOnly && parsedValue.drawingDataUrl && history.length === 0) {
      restoreImageToCanvas(parsedValue.drawingDataUrl);
    }
  }, [readOnly, parsedValue.drawingDataUrl, history.length, restoreImageToCanvas]);

  const emitChange = useCallback(
    (nextDataUrl?: string, nextText?: string) => {
      if (!onChange) return;
      onChange({
        drawingDataUrl: nextDataUrl !== undefined ? nextDataUrl : parsedValue.drawingDataUrl,
        finalAnswerText: nextText !== undefined ? nextText : finalText,
      });
    },
    [onChange, parsedValue.drawingDataUrl, finalText],
  );

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (readOnly) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const snapshot = canvas.toDataURL('image/png');
    setHistory((prev) => [...prev.slice(-14), snapshot]);

    isDrawingRef.current = true;
    lastPointRef.current = getPointerPos(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (readOnly || !isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const current = getPointerPos(e);
    const prev = lastPointRef.current || current;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = strokeWidth * 4;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = penColor;
      ctx.lineWidth = strokeWidth;
    }

    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(current.x, current.y);
    ctx.stroke();
    ctx.restore();

    lastPointRef.current = current;
  };

  const finishStroke = () => {
    if (readOnly || !isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    setHasDrawing(true);
    emitChange(dataUrl, finalText);
  };

  const handleUndo = () => {
    if (readOnly || history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    restoreImageToCanvas(previous);
    emitChange(previous, finalText);
  };

  const handleClear = () => {
    if (readOnly) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    setHistory((prev) => [...prev.slice(-14), canvas.toDataURL('image/png')]);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawing(false);
    emitChange('', finalText);
  };

  if (readOnly) {
    return (
      <div className="space-y-3">
        <div
          className={`border rounded-2xl overflow-hidden ${
            isDarkMode ? 'bg-zinc-950/80 border-white/10' : 'bg-slate-50 border-zinc-200'
          }`}
        >
          {parsedValue.drawingDataUrl ? (
            <div className="relative">
              <img
                src={parsedValue.drawingDataUrl}
                alt="Resolução na Lousa de Cálculo (PAD)"
                className="w-full max-h-80 object-contain mx-auto"
              />
              <div className="px-4 py-2 border-t border-[var(--border)] flex items-center justify-between text-xs font-bold text-emerald-500">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={14} />
                  Resolução visual desenhada no PAD anexada
                </span>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-[var(--text-muted)] font-medium">
              Nenhum cálculo desenhado na lousa digital.
            </div>
          )}
        </div>
        {parsedValue.finalAnswerText && (
          <div
            className={`px-4 py-2.5 rounded-xl border text-xs font-bold ${
              isDarkMode ? 'bg-white/5 border-white/10 text-zinc-200' : 'bg-white border-zinc-200 text-zinc-800'
            }`}
          >
            Resposta Final: {parsedValue.finalAnswerText}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Barra de Ferramentas Compacta do PAD */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border ${
          isDarkMode ? 'bg-black/30 border-white/10' : 'bg-slate-50 border-zinc-200'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTool('pen')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              tool === 'pen'
                ? 'bg-orange-500 text-white shadow-sm'
                : isDarkMode
                  ? 'text-zinc-300 hover:bg-white/10'
                  : 'text-zinc-700 hover:bg-zinc-200/70'
            }`}
          >
            <Pencil size={13} />
            Caneta
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              tool === 'eraser'
                ? 'bg-orange-500 text-white shadow-sm'
                : isDarkMode
                  ? 'text-zinc-300 hover:bg-white/10'
                  : 'text-zinc-700 hover:bg-zinc-200/70'
            }`}
          >
            <Eraser size={13} />
            Borracha
          </button>

          <div className="h-4 w-px bg-[var(--border)] mx-1" />

          {/* Cores */}
          <div className="flex items-center gap-1.5 px-1">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setPenColor(c);
                  setTool('pen');
                }}
                className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                  penColor === c && tool === 'pen' ? 'scale-125 ring-2 ring-orange-500' : 'border-zinc-400/50'
                }`}
                style={{ backgroundColor: c }}
                title="Cor do traço"
              />
            ))}
          </div>

          <div className="h-4 w-px bg-[var(--border)] mx-1" />

          {/* Espessura */}
          {[
            { label: 'Fina', size: 2 },
            { label: 'Média', size: 4 },
            { label: 'Grossa', size: 7 },
          ].map((item) => (
            <button
              key={item.size}
              type="button"
              onClick={() => setStrokeWidth(item.size)}
              className={`px-2 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                strokeWidth === item.size
                  ? 'bg-orange-500/20 text-orange-500 border border-orange-500/30'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGrid((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
              showGrid
                ? 'bg-blue-500/15 text-blue-500 border border-blue-500/25'
                : 'text-[var(--text-muted)] hover:bg-white/5'
            }`}
            title="Grade matemática"
          >
            <Grid size={13} />
            Grade
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] disabled:opacity-40 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw size={13} />
            Desfazer
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-500 hover:bg-red-500/10 flex items-center gap-1 cursor-pointer"
          >
            <Trash2 size={13} />
            Limpar
          </button>
        </div>
      </div>

      {/* Área do Canvas Interativo */}
      <div
        className={`relative rounded-2xl border overflow-hidden touch-none ${
          isDarkMode ? 'bg-[var(--c-app)] border-white/10' : 'bg-white border-zinc-300'
        }`}
        style={
          showGrid
            ? {
                backgroundImage: isDarkMode
                  ? 'linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)'
                  : 'linear-gradient(to right, rgba(0,0,0,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.06) 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }
            : undefined
        }
      >
        <canvas
          ref={canvasRef}
          width={920}
          height={360}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className="w-full h-64 sm:h-72 cursor-crosshair block"
        />
        <div className="px-3.5 py-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[var(--text-muted)] font-medium">
            Desenhe os cálculos à mão livre com mouse, dedo ou caneta digital.
          </span>
          {hasDrawing && (
            <span className="text-emerald-500 font-extrabold flex items-center gap-1">
              <CheckCircle2 size={13} />
              Resolução visual anexada automaticamente
            </span>
          )}
        </div>
      </div>

      {/* Campo opcional de resposta final */}
      <input
        type="text"
        value={finalText}
        onChange={(e) => {
          const val = e.target.value;
          setFinalText(val);
          emitChange(undefined, val);
        }}
        placeholder="Resultado final (opcional, ex: x = 5)..."
        className={`w-full h-9 border rounded-xl px-3.5 text-[13px] font-medium focus:outline-none focus:border-orange-500/50 ${
          isDarkMode
            ? 'bg-black/30 border-white/10 text-white placeholder:text-zinc-500'
            : 'bg-slate-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
        }`}
      />
    </div>
  );
}
