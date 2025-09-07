import { useEffect, useLayoutEffect, useRef, useState } from "react";

type Option = { id: string; label: string };

type Props = {
  options: Option[];
  value: string;
  onChange(value: string): void;
  ariaLabel?: string;
};

export default function SegmentedControl({ options, value, onChange, ariaLabel }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [highlightStyle, setHighlightStyle] = useState<React.CSSProperties>({});

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const idx = options.findIndex((o) => o.id === value);
    const btn = el.querySelectorAll("button")[idx] as HTMLButtonElement | undefined;
    if (!btn) return;
    const rect = el.getBoundingClientRect();
    const brect = btn.getBoundingClientRect();
    setHighlightStyle({ width: `${brect.width}px`, transform: `translateX(${brect.left - rect.left}px)` });
  }, [value, options]);

  return (
    <div ref={ref} className="seg" role="toolbar" aria-label={ariaLabel}>
      <div className="seg-highlight" style={highlightStyle} />
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

