import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

interface AvatarCropModalProps {
  imageSrc: string | null;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void;
}

const DEFAULT_CROP_SIZE = 248;
const OUTPUT_SIZE = 512;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function AvatarCropModal({
  imageSrc,
  onCancel,
  onConfirm,
}: AvatarCropModalProps) {
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [cropSize, setCropSize] = useState(DEFAULT_CROP_SIZE);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState(false);
  const [saving, setSaving] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStartRef = useRef<{
    x: number;
    y: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const pinchStartRef = useRef<{
    distance: number;
    zoom: number;
  } | null>(null);

  // Lock background page scrolling while cropper is open
  useEffect(() => {
    if (!imageSrc) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [imageSrc]);

  // Dynamically fit circular boundary comfortably inside available stage height/width
  useEffect(() => {
    if (!imageSrc || !stageRef.current) return;
    const el = stageRef.current;

    const updateStageSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nextSize = Math.max(
          168,
          Math.min(264, Math.floor(Math.min(rect.width, rect.height) - 32))
        );
        setCropSize(nextSize);
      }
    };

    updateStageSize();
    const observer = new ResizeObserver(updateStageSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [imageSrc]);

  useEffect(() => {
    if (!imageSrc) {
      setNaturalSize(null);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setIsInteracting(false);
      return;
    }

    let cancelled = false;
    const loader = new Image();
    loader.onload = () => {
      if (cancelled) return;
      setNaturalSize({ w: loader.naturalWidth || 1, h: loader.naturalHeight || 1 });
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    loader.src = imageSrc;

    return () => {
      cancelled = true;
    };
  }, [imageSrc]);

  const baseScale = naturalSize
    ? Math.max(cropSize / naturalSize.w, cropSize / naturalSize.h)
    : 1;
  const displayScale = baseScale * zoom;
  const dispW = naturalSize ? naturalSize.w * displayScale : cropSize;
  const dispH = naturalSize ? naturalSize.h * displayScale : cropSize;

  const getBounds = (targetZoom: number) => {
    if (!naturalSize) return { maxX: 0, maxY: 0 };
    const nextScale = baseScale * targetZoom;
    return {
      maxX: Math.max(0, (naturalSize.w * nextScale - cropSize) / 2),
      maxY: Math.max(0, (naturalSize.h * nextScale - cropSize) / 2),
    };
  };

  const updateZoom = (nextZoomRaw: number) => {
    const nextZoom = clamp(Number(nextZoomRaw.toFixed(3)), MIN_ZOOM, MAX_ZOOM);
    const { maxX, maxY } = getBounds(nextZoom);
    setZoom(nextZoom);
    setOffset((prev) => ({
      x: clamp(prev.x, -maxX, maxX),
      y: clamp(prev.y, -maxY, maxY),
    }));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!naturalSize) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 1) {
      setIsInteracting(true);
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        offsetX: offset.x,
        offsetY: offset.y,
      };
      pinchStartRef.current = null;
    } else if (activePointersRef.current.size === 2) {
      setIsInteracting(true);
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRef.current = {
        distance: Math.max(dist, 1),
        zoom,
      };
      dragStartRef.current = null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const scaleFactor = dist / pinchStartRef.current.distance;
      updateZoom(pinchStartRef.current.zoom * scaleFactor);
      return;
    }

    if (activePointersRef.current.size === 1 && dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      const { maxX, maxY } = getBounds(zoom);
      setOffset({
        x: clamp(dragStartRef.current.offsetX + dx, -maxX, maxX),
        y: clamp(dragStartRef.current.offsetY + dy, -maxY, maxY),
      });
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size === 0) {
      setIsInteracting(false);
      dragStartRef.current = null;
      pinchStartRef.current = null;
    } else if (activePointersRef.current.size === 1) {
      const remaining = Array.from(activePointersRef.current.values())[0];
      dragStartRef.current = {
        x: remaining.x,
        y: remaining.y,
        offsetX: offset.x,
        offsetY: offset.y,
      };
      pinchStartRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.14 : -0.14;
    updateZoom(zoom + step);
  };

  const handleResetFraming = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleSaveCrop = () => {
    if (!imageSrc || !naturalSize || !imgRef.current) return;
    setSaving(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        onConfirm(imageSrc);
        return;
      }

      const sx = ((dispW - cropSize) / 2 - offset.x) / displayScale;
      const sy = ((dispH - cropSize) / 2 - offset.y) / displayScale;
      const sSize = cropSize / displayScale;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        imgRef.current,
        sx,
        sy,
        sSize,
        sSize,
        0,
        0,
        OUTPUT_SIZE,
        OUTPUT_SIZE
      );

      const resultUrl = canvas.toDataURL('image/jpeg', 0.92);
      onConfirm(resultUrl);
    } catch {
      onConfirm(imageSrc);
    } finally {
      setSaving(false);
    }
  };

  const isAdjusted = zoom > 1.01 || Math.abs(offset.x) > 1 || Math.abs(offset.y) > 1;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {imageSrc && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 h-dvh w-full z-[9999] bg-black/95 flex justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Move and scale profile photo"
        >
          <div className="relative w-full max-w-[430px] h-full flex flex-col bg-[#070914] text-white overflow-hidden select-none">
            {/* Compact Top Header */}
            <div className="relative z-20 shrink-0 px-4 pt-3 pb-2 flex items-center justify-between border-b border-white/10">
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center min-w-0">
                <p className="text-[14px] font-sans font-bold text-white leading-tight">
                  Move and Scale
                </p>
              </div>

              {isAdjusted ? (
                <button
                  type="button"
                  onClick={handleResetFraming}
                  aria-label="Reset position"
                  className="h-10 px-2.5 rounded-full bg-white/10 hover:bg-white/15 inline-flex items-center gap-1 text-[11.5px] font-sans font-semibold text-[#F5E2AC] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              ) : (
                <div className="w-10 shrink-0" aria-hidden="true" />
              )}
            </div>

            {/* Flexible Center Interactive Photo Stage */}
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUpOrCancel}
              onPointerCancel={handlePointerUpOrCancel}
              onWheel={handleWheel}
              className={`relative flex-1 min-h-0 w-full overflow-hidden touch-none ${
                isInteracting ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <img
                ref={imgRef}
                src={imageSrc}
                alt="Selected profile photo"
                draggable={false}
                referrerPolicy="no-referrer"
                className="absolute top-1/2 left-1/2 pointer-events-none select-none"
                style={{
                  width: `${dispW}px`,
                  height: `${dispH}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                }}
              />

              {/* Circular Boundary Cutout Overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  width: `${cropSize}px`,
                  height: `${cropSize}px`,
                  boxShadow: '0 0 0 9999px rgba(7, 9, 20, 0.72)',
                  border: '2px solid rgba(255, 255, 255, 0.94)',
                }}
              >
                {/* Alignment Grid inside Circle */}
                <div
                  className="absolute inset-0 rounded-full overflow-hidden transition-opacity duration-150"
                  style={{ opacity: isInteracting ? 0.52 : 0.16 }}
                >
                  <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/85" />
                  <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/85" />
                  <div className="absolute top-1/3 left-0 right-0 h-px bg-white/85" />
                  <div className="absolute top-2/3 left-0 right-0 h-px bg-white/85" />
                </div>
              </div>
            </div>

            {/* Always-Visible Pinned Bottom Controls */}
            <div className="relative z-20 shrink-0 px-4 pt-3 pb-5 bg-[#0D1126] border-t border-white/10 space-y-3">
              {/* Compact Zoom Bar */}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => updateZoom(zoom - 0.2)}
                  disabled={zoom <= MIN_ZOOM}
                  aria-label="Zoom out"
                  className="w-9 h-9 rounded-[10px] bg-white/10 hover:bg-white/15 disabled:opacity-30 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>

                <input
                  type="range"
                  aria-label="Zoom photo"
                  min={MIN_ZOOM}
                  max={MAX_ZOOM}
                  step={0.02}
                  value={zoom}
                  onChange={(e) => updateZoom(parseFloat(e.target.value))}
                  className="flex-1 h-1.5 rounded-full accent-[#F5E2AC] cursor-pointer"
                />

                <button
                  type="button"
                  onClick={() => updateZoom(zoom + 0.2)}
                  disabled={zoom >= MAX_ZOOM}
                  aria-label="Zoom in"
                  className="w-9 h-9 rounded-[10px] bg-white/10 hover:bg-white/15 disabled:opacity-30 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>

                <span className="w-10 text-right text-[11.5px] font-sans font-bold text-white/75 tabular-nums shrink-0">
                  {Math.round(zoom * 100)}%
                </span>
              </div>

              {/* Clear Primary & Secondary Action Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onCancel}
                  className="h-[46px] rounded-[13px] bg-white/10 hover:bg-white/15 border border-white/15 text-[14px] font-sans font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveCrop}
                  disabled={saving || !naturalSize}
                  className="h-[46px] rounded-[13px] bg-[#F5E2AC] hover:brightness-105 active:scale-[0.985] disabled:opacity-45 text-[14px] font-sans font-extrabold text-[#121638] flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-4 h-4" strokeWidth={2.6} />
                  <span>{saving ? 'Saving...' : 'Done'}</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
