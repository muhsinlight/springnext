// Depth sorting hides the far side of each crossing in the trefoil.
export function drawSpring(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, 1000, 840);
  const curve = (t: number) => [
    Math.sin(t) + 2 * Math.sin(2 * t),
    Math.cos(t) - 2 * Math.cos(2 * t),
    -Math.sin(3 * t),
  ];
  const rings = Array.from({ length: 178 }, (_, i) => {
    const t = 2 * Math.PI * i / 178;
    const [x, y, z] = curve(t);
    const [nx, ny, nz] = curve(t + 0.001);
    const dx = nx - x;
    const dy = ny - y;
    const dz = nz - z;
    const xy = Math.hypot(dx, dy);
    const len = Math.hypot(dx, dy, dz);
    const points = Array.from({ length: 64 }, (_, j) => {
      const a = j * Math.PI / 32;
      const u = 0.49 * Math.cos(a);
      const v = 0.49 * Math.sin(a);
      const px = x - dy / xy * u - dx * dz / (xy * len) * v;
      const py = y + dx / xy * u - dy * dz / (xy * len) * v;
      return [500 + 132 * (px * 0.94 - py * 0.34), 412 + 125 * (py * 0.94 + px * 0.34)];
    });
    return { z, points };
  }).sort((a, b) => a.z - b.z);
  for (const { z, points } of rings) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = '#241c21';
    ctx.fill();
    ctx.strokeStyle = 'hsl(18 94% ' + (59 + 15 * z) + '%)';
    ctx.lineWidth = 2.7;
    ctx.stroke();
  }
}
