import { memo, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface AppSelectOption {
  value: string;
  label: string;
}

interface AppSelectProps {
  id?: string;
  ariaLabel: string;
  value: string;
  options: AppSelectOption[];
  onChange: (value: string) => void;
  variant?: 'surface' | 'glass';
  compact?: boolean;
}

export const AppSelect = memo(function AppSelect({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  variant = 'surface',
  compact = false,
}: AppSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value) ?? options[0];
  const isGlass = variant === 'glass';

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="w-full">
      <div
        className="w-full rounded-[12px] overflow-hidden transition-all duration-200"
        style={
          isGlass
            ? {
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: open
                  ? '1px solid rgba(250, 238, 190, 0.48)'
                  : '1px solid rgba(255, 255, 255, 0.22)',
                backdropFilter: 'blur(6px)',
              }
            : {
                backgroundColor: 'var(--bg-input)',
                border: open
                  ? '1px solid var(--border-tan)'
                  : '1px solid var(--border-color)',
              }
        }
      >
        <button
          id={id}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={ariaLabel}
          className={`w-full ${
            compact ? 'min-h-[38px] px-3 py-1.5 text-[12px]' : 'min-h-[42px] px-3.5 py-2 text-[12.5px]'
          } flex items-center justify-between gap-2.5 text-left font-sans font-semibold cursor-pointer focus:outline-none`}
          style={{
            color: isGlass ? '#FFFFFF' : 'var(--text-primary)',
          }}
        >
          <span className="truncate">{selectedOption?.label ?? value}</span>
          <ChevronDown
            className="w-4 h-4 shrink-0 transition-transform duration-200"
            style={{
              color: isGlass ? 'rgba(255, 255, 255, 0.85)' : 'var(--text-secondary)',
              transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            }}
          />
        </button>

        <div
          className="grid transition-[grid-template-rows] duration-200 ease-out"
          style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
        >
          <div className="overflow-hidden">
            <div
              role="listbox"
              aria-label={ariaLabel}
              className="max-h-[224px] overflow-y-auto divide-y"
              style={{
                borderTop: isGlass
                  ? '1px solid rgba(255, 255, 255, 0.14)'
                  : '1px solid var(--border-color)',
              }}
            >
              {options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    tabIndex={open ? 0 : -1}
                    onClick={() => {
                      if (opt.value !== value) {
                        onChange(opt.value);
                      }
                      setOpen(false);
                    }}
                    className={`w-full ${
                      compact ? 'min-h-[38px] px-3 py-1.5 text-[12px]' : 'min-h-[42px] px-3.5 py-2 text-[12.5px]'
                    } flex items-center justify-between gap-2.5 text-left font-sans cursor-pointer transition-colors ${
                      isGlass ? 'hover:bg-white/10' : 'hover:opacity-90'
                    }`}
                    style={{
                      borderColor: isGlass
                        ? 'rgba(255, 255, 255, 0.10)'
                        : 'var(--border-color)',
                      backgroundColor: isSelected
                        ? isGlass
                          ? 'rgba(255, 255, 255, 0.10)'
                          : 'var(--bg-subcard)'
                        : 'transparent',
                      color: isSelected
                        ? isGlass
                          ? '#FAEEBE'
                          : 'var(--text-accent)'
                        : isGlass
                          ? '#FFFFFF'
                          : 'var(--text-primary)',
                      fontWeight: isSelected ? 700 : 500,
                    }}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <Check
                        className="w-4 h-4 shrink-0"
                        style={{
                          color: isGlass ? '#FAEEBE' : 'var(--text-accent)',
                        }}
                        strokeWidth={2.2}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
