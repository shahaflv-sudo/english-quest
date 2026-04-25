export function Clock({ hours, minutes, size = 180 }: { hours: number; minutes: number; size?: number }) {
  const cx = 100, cy = 100, r = 95;
  const minuteAngle = (minutes / 60) * 360 - 90;
  const hourAngle = (((hours % 12) + minutes / 60) / 12) * 360 - 90;

  const handCoord = (angleDeg: number, len: number) => {
    const a = (angleDeg * Math.PI) / 180;
    return { x: cx + Math.cos(a) * len, y: cy + Math.sin(a) * len };
  };
  const m = handCoord(minuteAngle, 78);
  const h = handCoord(hourAngle, 50);

  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = ((i * 30 - 90) * Math.PI) / 180;
    const x1 = cx + Math.cos(a) * 88, y1 = cy + Math.sin(a) * 88;
    const x2 = cx + Math.cos(a) * 95, y2 = cy + Math.sin(a) * 95;
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#2b2d3a" strokeWidth={3} />;
  });

  const numbers = Array.from({ length: 12 }, (_, i) => {
    const num = i + 1;
    const a = ((num * 30 - 90) * Math.PI) / 180;
    const x = cx + Math.cos(a) * 75, y = cy + Math.sin(a) * 75;
    return (
      <text key={num} x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={800} fill="#2b2d3a">
        {num}
      </text>
    );
  });

  return (
    <div className="flex justify-center my-4">
      <svg width={size} height={size} viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        <circle cx={cx} cy={cy} r={r} fill="white" stroke="#2b2d3a" strokeWidth={4} />
        {ticks}
        {numbers}
        {/* Hour hand */}
        <line x1={cx} y1={cy} x2={h.x} y2={h.y} stroke="#2b2d3a" strokeWidth={6} strokeLinecap="round" />
        {/* Minute hand */}
        <line x1={cx} y1={cy} x2={m.x} y2={m.y} stroke="#1cb0f6" strokeWidth={4} strokeLinecap="round" />
        {/* Center cap */}
        <circle cx={cx} cy={cy} r={6} fill="#58cc02" stroke="#2b2d3a" strokeWidth={2} />
      </svg>
    </div>
  );
}
