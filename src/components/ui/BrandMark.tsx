import LogoBrainIcon from './LogoBrainIcon';

interface BrandMarkProps {
  /** Esconde o nome e mostra só o ícone (sidebar recolhida). */
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = {
  sm: { icon: 22, text: 'text-lg' },
  md: { icon: 26, text: 'text-xl' },
  lg: { icon: 30, text: 'text-2xl' },
};

/** Marca do Aprende+: o cérebro do logo em laranja + o nome em texto. */
export default function BrandMark({ compact = false, size = 'md', className = '' }: BrandMarkProps) {
  const s = SIZES[size];
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoBrainIcon size={s.icon} className="text-accent shrink-0" />
      {!compact && (
        <span className={`font-display font-extrabold tracking-tight text-fg ${s.text}`}>
          Aprende<span className="text-accent">+</span>
        </span>
      )}
    </span>
  );
}
