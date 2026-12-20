import { useEffect, useRef } from 'react';

interface MinimapProps {
  onCanvasReady: (canvas: HTMLCanvasElement | null) => void;
  biomeName: string;
  layerName?: string;
  depthMeters: number;
}

export function Minimap({ onCanvasReady, biomeName, layerName, depthMeters }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    onCanvasReady(canvasRef.current);
    return () => onCanvasReady(null);
  }, [onCanvasReady]);

  const depthLabel =
    layerName && layerName !== 'Surface'
      ? layerName
      : depthMeters <= 2
        ? 'Surface'
        : `${depthMeters}m deep`;

  return (
    <div className="pointer-events-none hidden flex-col items-end gap-1 sm:flex">
      {/* Warm wood-and-parchment clay map frame inspired by reference image 3 */}
      <div
        className="overflow-hidden rounded-2xl border-[3px] border-[#6e4624] bg-[#d8b88a] p-1.5"
        style={{
          boxShadow:
            'inset 0 3px 0 rgba(255,244,218,0.6), inset 0 -3px 0 rgba(94,58,28,0.4), 0 10px 22px rgba(0,0,0,0.48)',
        }}
      >
        <canvas
          ref={canvasRef}
          width={160}
          height={80}
          className="landscape-minimap-canvas pixelated block h-[76px] w-[152px] rounded-lg border border-[#5c3a1d]/60"
        />
      </div>
      <div className="flex items-center gap-1.5 font-display text-[11px] font-bold text-amber-100 drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]">
        <span>{biomeName}</span>
        <span aria-hidden="true" className="text-amber-300/80">·</span>
        <span className="font-mono-num">{depthLabel}</span>
      </div>
    </div>
  );
}
