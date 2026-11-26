'use client';

import { useEffect, useRef } from 'react';

import { drawSpring } from '../lib/draw-spring';

export function SpringArt() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawSpring(ref.current);
  }, []);
  return <canvas ref={ref} width={1000} height={840} aria-hidden="true" className="sculpture" />;
}
