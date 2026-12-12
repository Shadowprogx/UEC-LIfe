import { memo } from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineBanner = memo(function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-32px)] max-w-[398px] rounded-[12px] px-3.5 py-2 flex items-center gap-2 text-[12px] font-sans font-semibold shadow-lg"
      style={{
        backgroundColor: '#92400E',
        color: '#FEF3C7',
        border: '1px solid rgba(251, 191, 36, 0.45)',
      }}
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Offline Mode — Viewing cached UEC Life content.</span>
    </div>
  );
});
