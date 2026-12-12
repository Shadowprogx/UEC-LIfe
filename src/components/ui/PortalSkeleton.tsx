import { memo } from 'react';

interface PortalSkeletonProps {
  variant?: 'hero' | 'subview';
}

export const PortalSkeleton = memo(function PortalSkeleton({
  variant = 'hero',
}: PortalSkeletonProps) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading view"
      className="min-h-screen min-h-dvh w-full pb-24"
      style={{ background: 'var(--bg-primary)' }}
    >
      {variant === 'hero' ? (
        <div
          className="h-[196px] w-full px-4 pt-4 pb-5 flex flex-col justify-between animate-pulse"
          style={{
            background:
              'linear-gradient(180deg, rgba(21, 33, 84, 0.85) 0%, rgba(29, 31, 96, 0.55) 100%)',
          }}
        >
          <div className="flex items-center justify-between">
            <div className="h-8 w-24 rounded-lg bg-white/15" />
            <div className="flex items-center gap-2">
              <div className="h-9 w-16 rounded-xl bg-white/15" />
              <div className="h-9 w-9 rounded-full bg-white/15" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="h-6 w-44 rounded-lg bg-white/20" />
            <div className="h-3.5 w-60 rounded-md bg-white/12" />
          </div>
        </div>
      ) : (
        <div
          className="h-[56px] px-4 flex items-center justify-between animate-pulse"
          style={{ borderBottom: '1px solid var(--border-color)' }}
        >
          <div className="h-8 w-8 rounded-full bg-[var(--bg-card)]" />
          <div className="h-4 w-36 rounded-md bg-[var(--bg-card)]" />
          <div className="h-8 w-8 rounded-full bg-[var(--bg-card)]" />
        </div>
      )}

      <div className="px-4 pt-5 space-y-4 animate-pulse">
        <div className="grid grid-cols-3 gap-2">
          <div
            className="h-10 rounded-[12px]"
            style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
          />
          <div
            className="h-10 rounded-[12px]"
            style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
          />
          <div
            className="h-10 rounded-[12px]"
            style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
          />
        </div>

        <div
          className="h-[136px] rounded-[20px]"
          style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
        />

        <div className="grid grid-cols-2 gap-3">
          <div
            className="h-[116px] rounded-[18px]"
            style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
          />
          <div
            className="h-[116px] rounded-[18px]"
            style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
          />
        </div>

        <div
          className="h-[88px] rounded-[18px]"
          style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
        />
      </div>
    </div>
  );
});
