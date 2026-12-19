import { useEffect, useRef } from 'react';
import type { CharacterAppearance } from '../data/classes';
import { drawCustomCharacter } from '../render/characterDraw';

interface CharacterPreviewCanvasProps {
  appearance: CharacterAppearance;
  width?: number;
  height?: number;
  scale?: number;
  showGround?: boolean;
  className?: string;
}

export function CharacterPreviewCanvas({
  appearance,
  width = 128,
  height = 128,
  scale = 3.2,
  showGround = true,
  className = '',
}: CharacterPreviewCanvasProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;

    const frame = (now: number) => {
      const t = now / 1000;
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;

      if (showGround) {
        const gy = Math.round(height * 0.84);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, gy, width, height - gy);
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, gy, width, 2);
      }

      const bob = Math.sin(t * 3.2) * 0.8;
      ctx.save();
      ctx.translate(Math.round(width * 0.5), Math.round(height * (showGround ? 0.82 : 0.88)));
      ctx.scale(scale, scale);
      drawCustomCharacter(ctx, {
        appearance,
        elapsedSec: t,
        bob,
        facing: 1,
        grounded: showGround,
        showWisp: appearance.classId === 'warden',
      });
      ctx.restore();
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [appearance, width, height, scale, showGround]);

  return <canvas ref={ref} width={width} height={height} className={`pixelated ${className}`} />;
}
