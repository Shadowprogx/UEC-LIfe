import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  QrCode,
  RefreshCw,
  ScanLine,
  SwitchCamera,
  XCircle,
} from 'lucide-react';
import { ScheduleSession } from '../../data/campusData';

export interface QrScannerViewProps {
  studentId: string;
  studentName: string;
  studentGroup: string;
  sessions: ScheduleSession[];
  onMarkAttendance: (sessionId: string) => void;
  onBack: () => void;
}

interface ScannedQrRecord {
  id: string;
  rawValue: string;
  scannedAt: string;
  source: 'camera';
  matchedSession?: ScheduleSession;
}

function findMatchingSession(
  rawText: string,
  sessions: ScheduleSession[]
): ScheduleSession | undefined {
  const normalized = rawText.trim().toUpperCase();
  if (!normalized) return undefined;

  return sessions.find((session) => {
    const code = session.code.toUpperCase();
    return (
      normalized === code ||
      normalized.includes(code) ||
      normalized.includes(session.id.toUpperCase())
    );
  });
}

function isUrl(text: string): boolean {
  return /^https?:\/\//i.test(text);
}

export function QrScannerView({
  sessions,
  onMarkAttendance,
  onBack,
}: QrScannerViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'stopped' | 'error'>(
    'starting'
  );
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isPausedForResult, setIsPausedForResult] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastScan, setLastScan] = useState<ScannedQrRecord | null>(null);
  const [scanHistory, setScanHistory] = useState<ScannedQrRecord[]>([]);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const recordDecodedQr = useCallback(
    (rawValue: string) => {
      const cleaned = rawValue.trim();
      if (!cleaned) return;

      const matchedSession = findMatchingSession(cleaned, sessions);
      if (matchedSession) {
        onMarkAttendance(matchedSession.id);
      }

      const nowLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      const entry: ScannedQrRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        rawValue: cleaned,
        scannedAt: nowLabel,
        source: 'camera',
        matchedSession,
      };

      setLastScan(entry);
      setScanHistory((prev) => [entry, ...prev].slice(0, 6));
      setIsPausedForResult(true);
    },
    [onMarkAttendance, sessions]
  );

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCameraStream();
      setCameraState('starting');
      setCameraError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('error');
        setCameraError('Live camera access is required to scan QR codes on this device.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraState('active');
      } catch (err) {
        const message =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Camera permission is required to scan QR codes. Please allow camera access and retry.'
            : 'Unable to open camera on this device. Please ensure a camera is connected and retry.';
        setCameraState('error');
        setCameraError(message);
      }
    },
    [stopCameraStream]
  );

  useEffect(() => {
    void startCamera(facingMode);
    return () => {
      stopCameraStream();
    };
  }, [facingMode, startCamera, stopCameraStream]);

  // Continuous QR frame decode loop when camera is active and not paused on a result
  useEffect(() => {
    if (cameraState !== 'active' || isPausedForResult) return;

    const intervalId = window.setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || video.videoWidth === 0) return;

      const rawW = video.videoWidth;
      const rawH = video.videoHeight;
      const scale = Math.min(1, 480 / rawW);
      const width = Math.max(1, Math.round(rawW * scale));
      const height = Math.max(1, Math.round(rawH * scale));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const decoded = jsQR(imageData.data, width, height, {
        inversionAttempts: 'dontInvert',
      });

      if (decoded?.data) {
        recordDecodedQr(decoded.data);
      }
    }, 350);

    return () => window.clearInterval(intervalId);
  }, [cameraState, isPausedForResult, recordDecodedQr]);

  const handleCopyValue = (id: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 1800);
  };

  const handleResumeScanning = () => {
    setIsPausedForResult(false);
    if (cameraState === 'stopped') {
      void startCamera(facingMode);
    }
  };

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
              QR Scanner
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))}
          aria-label="Flip camera"
          className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-accent)',
          }}
        >
          <SwitchCamera className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 space-y-4">
        {/* Live Camera Scanner Frame */}
        <div
          className="rounded-[24px] p-4 space-y-3.5"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[var(--text-accent)]">
              <ScanLine className="w-4 h-4" />
              <span className="text-[12px] font-sans font-semibold">
                Scan QR
              </span>
            </div>
            <span
              className="px-2.5 py-0.5 rounded-full text-[10.5px] font-sans font-semibold"
              style={
                cameraState === 'active' && !isPausedForResult
                  ? {
                      backgroundColor: 'var(--status-bg)',
                      border: '1px solid var(--status-border)',
                      color: 'var(--status-text)',
                    }
                  : {
                      backgroundColor: 'var(--bg-subcard)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              {cameraState === 'active'
                ? isPausedForResult
                  ? 'Paused'
                  : 'Camera Live'
                : cameraState === 'starting'
                  ? 'Starting...'
                  : 'Camera Off'}
            </span>
          </div>

          {/* Camera Viewport */}
          <div
            className="relative w-full aspect-square max-h-[290px] rounded-[20px] overflow-hidden bg-[#0A1136] flex items-center justify-center"
            style={{ border: '1px solid var(--border-color)' }}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${
                cameraState === 'active' ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Viewfinder Corner Brackets & GPU CSS Scan Laser */}
            {cameraState === 'active' && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="relative w-[68%] h-[68%]">
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-[3.5px] border-l-[3.5px] border-[#FAEEBE] rounded-tl-xl" />
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-[3.5px] border-r-[3.5px] border-[#FAEEBE] rounded-tr-xl" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3.5px] border-l-[3.5px] border-[#FAEEBE] rounded-bl-xl" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3.5px] border-r-[3.5px] border-[#FAEEBE] rounded-br-xl" />

                  {!isPausedForResult && (
                    <div className="uec-qr-laser absolute inset-x-2 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#FAEEBE] to-transparent shadow-[0_0_12px_#FAEEBE] will-change-transform" />
                  )}
                </div>
              </div>
            )}

            {/* Non-active / Error Overlay */}
            {cameraState !== 'active' && (
              <div className="absolute inset-0 p-5 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-[#FAEEBE]">
                  {cameraState === 'error' ? (
                    <XCircle className="w-7 h-7 text-amber-300" />
                  ) : (
                    <Camera className="w-7 h-7" />
                  )}
                </div>
                <p className="text-[13px] font-sans text-white/85 leading-relaxed max-w-[260px]">
                  {cameraError ||
                    (cameraState === 'starting'
                      ? 'Initializing camera scanner...'
                      : 'Camera scanner is paused.')}
                </p>
                <button
                  type="button"
                  onClick={() => void startCamera(facingMode)}
                  className="h-[40px] px-4 rounded-xl bg-[#FAEEBE] text-[#1A1B38] text-[13px] font-sans font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:brightness-105"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{cameraState === 'error' ? 'Retry Camera' : 'Start Camera'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Camera-Only Control */}
          <button
            type="button"
            onClick={() => {
              if (cameraState === 'active') {
                stopCameraStream();
                setCameraState('stopped');
              } else {
                setIsPausedForResult(false);
                void startCamera(facingMode);
              }
            }}
            className="w-full h-[44px] rounded-[12px] text-[13px] font-sans font-semibold flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-85"
            style={{
              backgroundColor: 'var(--bg-subcard)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <Camera className="w-4 h-4 text-[var(--text-accent)]" />
            <span>{cameraState === 'active' ? 'Stop Camera' : 'Open Camera'}</span>
          </button>
        </div>

        {/* Latest Decoded QR Result */}
        {lastScan && (
          <div
            className="rounded-[20px] p-4 space-y-3"
            style={{
              backgroundColor: lastScan.matchedSession ? 'var(--status-bg)' : 'var(--bg-card)',
              border: lastScan.matchedSession
                ? '1px solid var(--status-border)'
                : '1px solid var(--border-color)',
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {lastScan.matchedSession ? (
                  <CheckCircle2
                    className="w-5 h-5 shrink-0"
                    style={{ color: 'var(--status-text)' }}
                  />
                ) : (
                  <QrCode className="w-5 h-5 text-[var(--text-accent)] shrink-0" />
                )}
                <div>
                  <p className="text-[13px] font-sans font-bold text-[var(--text-primary)]">
                    {lastScan.matchedSession ? 'Attendance Recorded' : 'QR Code Scanned'}
                  </p>
                  <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                    {lastScan.scannedAt} • via {lastScan.source}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResumeScanning}
                className="h-[34px] px-3 rounded-lg text-[11px] font-sans font-semibold cursor-pointer shrink-0"
                style={{
                  backgroundColor: 'var(--pill-inactive-bg)',
                  border: '1px solid var(--pill-inactive-border)',
                  color: 'var(--text-primary)',
                }}
              >
                Scan Next
              </button>
            </div>

            {lastScan.matchedSession ? (
              <div
                className="rounded-[14px] p-3 space-y-1"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <p
                  className="text-[11px] font-sans font-semibold"
                  style={{ color: 'var(--status-text)' }}
                >
                  {lastScan.matchedSession.code} • {lastScan.matchedSession.type}
                </p>
                <p className="text-[13.5px] font-sans font-bold text-[var(--text-primary)]">
                  {lastScan.matchedSession.title}
                </p>
                <p className="text-[11px] font-sans text-[var(--text-secondary)]">
                  {lastScan.matchedSession.instructor} • {lastScan.matchedSession.location}
                </p>
              </div>
            ) : (
              <div
                className="rounded-[14px] p-3 flex items-center justify-between gap-2"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <p className="text-[12px] font-sans text-[var(--text-primary)] break-all">
                  {lastScan.rawValue}
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyValue(lastScan.id, lastScan.rawValue)}
                    aria-label="Copy scanned text"
                    className="w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-accent)',
                    }}
                  >
                    {copiedId === lastScan.id ? (
                      <Check className="w-4 h-4" style={{ color: 'var(--status-text)' }} />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                  {isUrl(lastScan.rawValue) && (
                    <a
                      href={lastScan.rawValue}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open scanned link"
                      className="w-9 h-9 rounded-lg flex items-center justify-center"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Recent Scan History */}
        {scanHistory.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-sans font-semibold uppercase tracking-wider text-[var(--text-accent-muted)]">
              Recent Scans
            </p>
            <div className="space-y-2">
              {scanHistory.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[14px] px-3.5 py-2.5 flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div className="min-w-0">
                    <p className="text-[12px] font-sans font-semibold text-[var(--text-primary)] truncate">
                      {item.matchedSession
                        ? `${item.matchedSession.code} — ${item.matchedSession.title}`
                        : item.rawValue}
                    </p>
                    <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                      {item.matchedSession ? 'Attendance Checked In' : 'Scanned QR'} •{' '}
                      {item.scannedAt}
                    </p>
                  </div>
                  <span
                    className="text-[10.5px] font-sans font-semibold shrink-0"
                    style={{ color: 'var(--status-text)' }}
                  >
                    {item.matchedSession ? 'Present' : 'Decoded'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
