import { useRef } from 'react';
import { Move, RotateCcw, ZoomIn } from 'lucide-react';
import type { ImagePosition } from '../types/trip';

export const DEFAULT_IMAGE_POSITION: ImagePosition = { x: 50, y: 50, zoom: 1 };

export function getFramedImageStyle(
  pos?: ImagePosition
): React.CSSProperties {
  const x = pos?.x ?? 50;
  const y = pos?.y ?? 50;
  const zoom = pos?.zoom ?? 1;
  return {
    objectPosition: `${x}% ${y}%`,
    transform: zoom > 1 ? `scale(${zoom})` : undefined,
    transformOrigin: `${x}% ${y}%`,
  };
}

interface ImagePositionEditorProps {
  src: string;
  alt?: string;
  shape: 'circle' | 'banner';
  position: ImagePosition;
  onChange: (next: ImagePosition) => void;
  dragHint?: string;
  zoomLabel?: string;
  resetLabel?: string;
}

export function ImagePositionEditor({
  src,
  alt = '',
  shape,
  position,
  onChange,
  dragHint = 'Drag image to adjust position',
  zoomLabel = 'Zoom',
  resetLabel = 'Reset',
}: ImagePositionEditorProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: position.x,
      origY: position.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const frame = frameRef.current;
    if (!drag || !frame) return;
    const rect = frame.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    // Dragging right moves the focal point left (natural image panning)
    const sensitivity = 100 / Math.max(1, position.zoom * 0.85);
    const dxPct = ((e.clientX - drag.startX) / rect.width) * sensitivity;
    const dyPct = ((e.clientY - drag.startY) / rect.height) * sensitivity;

    const nextX = Math.max(0, Math.min(100, Math.round((drag.origX - dxPct) * 10) / 10));
    const nextY = Math.max(0, Math.min(100, Math.round((drag.origY - dyPct) * 10) / 10));
    onChange({ ...position, x: nextX, y: nextY });
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (dragRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragRef.current = null;
    }
  }

  const isDefault =
    Math.abs(position.x - 50) < 0.5 &&
    Math.abs(position.y - 50) < 0.5 &&
    Math.abs(position.zoom - 1) < 0.02;

  return (
    <div className="space-y-2.5">
      <div className={shape === 'circle' ? 'flex justify-center' : ''}>
        <div
          ref={frameRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative cursor-grab touch-none select-none overflow-hidden border-2 border-sky-400 bg-slate-100 shadow-inner active:cursor-grabbing dark:border-sky-500 dark:bg-slate-800 ${
            shape === 'circle'
              ? 'h-32 w-32 rounded-full'
              : 'h-32 w-full rounded-2xl'
          }`}
        >
          <img
            src={src}
            alt={alt}
            draggable={false}
            style={getFramedImageStyle(position)}
            className="pointer-events-none h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute bottom-1.5 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-slate-900/70 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
            <Move className="h-2.5 w-2.5" />
            {dragHint}
          </div>
        </div>
      </div>

      {/* Zoom slider + reset */}
      <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2 dark:border-slate-700 dark:bg-slate-950/60">
        <ZoomIn className="h-3.5 w-3.5 shrink-0 text-sky-500" />
        <span className="shrink-0 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          {zoomLabel}
        </span>
        <input
          type="range"
          min={1}
          max={2.4}
          step={0.05}
          value={position.zoom}
          onChange={(e) =>
            onChange({ ...position, zoom: parseFloat(e.target.value) })
          }
          className="h-1.5 flex-1 cursor-pointer accent-sky-500"
        />
        <span className="w-8 shrink-0 text-right text-[11px] font-bold text-slate-500 dark:text-slate-400">
          {position.zoom.toFixed(1)}x
        </span>
        {!isDefault && (
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_IMAGE_POSITION })}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-2 py-1 text-[10px] font-bold text-slate-600 shadow-xs hover:text-sky-600 dark:bg-slate-800 dark:text-slate-300"
            title={resetLabel}
          >
            <RotateCcw className="h-2.5 w-2.5" />
            {resetLabel}
          </button>
        )}
      </div>
    </div>
  );
}
