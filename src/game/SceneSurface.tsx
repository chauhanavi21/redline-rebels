import { useEffect, useRef } from 'react';
import { drawScene, Fill, Painter } from './scene';
import type { SceneSurfaceProps } from './useRace';

function canvasPainter(ctx: CanvasRenderingContext2D): Painter {
  function fillStyle(fill: Fill) {
    if (typeof fill === 'string') return fill;
    const brush = ctx.createLinearGradient(...fill.from, ...fill.to);
    for (const [offset, color] of fill.stops) brush.addColorStop(offset, color);
    return brush;
  }

  function path(points: number[]) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  }

  return {
    rect(x, y, width, height, fill) {
      ctx.fillStyle = fillStyle(fill);
      ctx.fillRect(x, y, width, height);
    },
    polygon(points, fill) {
      path(points);
      ctx.closePath();
      ctx.fillStyle = fillStyle(fill);
      ctx.fill();
    },
    line(points, color, width) {
      path(points);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    },
    ellipse(x, y, rx, ry, fill) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
      ctx.fillStyle = fillStyle(fill);
      ctx.fill();
    },
  };
}

export default function SceneSurface({ raceRef, registerFrame }: SceneSurfaceProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !ctx) return;
    const painter = canvasPainter(ctx);
    let width = 0;
    let height = 0;

    function render(clock: number) {
      if (width > 0 && height > 0) drawScene(painter, raceRef.current, width, height, clock);
    }

    function resize() {
      if (!canvas || !ctx) return;
      const bounds = canvas.getBoundingClientRect();
      if (bounds.width < 1 || bounds.height < 1) return;
      const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      render(performance.now() / 1000);
    }

    const unregister = registerFrame(render);
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener('resize', resize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
      unregister();
    };
  }, [raceRef, registerFrame]);

  return <canvas ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />;
}
