export function ScoutingRadarChart({
  lightBg = false,
  ratings = [0.92, 0.86, 0.88, 0.94, 0.82],
}: {
  lightBg?: boolean;
  ratings?: [number, number, number, number, number];
}) {
  const cx = 120;
  const cy = 112;
  const maxR = 72;
  const labels = [
    "ATHLETICISM",
    "DEFENSE",
    "EFFICIENCY IQ",
    "FINISHING",
    "SHOOTING",
  ];
  const point = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / 5 - Math.PI / 2;
    return {
      x: cx + maxR * ratio * Math.cos(angle),
      y: cy + maxR * ratio * Math.sin(angle),
    };
  };
  const polygon = ratings
    .map((value, index) => {
      const { x, y } = point(index, value);
      return `${x},${y}`;
    })
    .join(" ");
  const gridColor = lightBg ? "rgba(9, 10, 12, 0.14)" : "var(--border-subtle)";
  const textColor = lightBg ? "#5d626c" : "var(--text-secondary)";
  const accentColor = lightBg ? "#2574C7" : "var(--accent-strong)";
  const fillColor = lightBg ? "rgba(37, 116, 199, 0.18)" : "var(--accent-soft)";

  return (
    <svg
      viewBox="0 0 240 220"
      role="img"
      aria-label="Five-axis athlete performance radar chart"
      className="mx-auto h-52 w-full max-w-[240px]"
    >
      {[1, 0.72, 0.44].map((scale) => (
        <polygon
          key={scale}
          points={[0, 1, 2, 3, 4]
            .map((index) => {
              const { x, y } = point(index, scale);
              return `${x},${y}`;
            })
            .join(" ")}
          fill="none"
          stroke={gridColor}
          strokeWidth="1"
        />
      ))}
      {[0, 1, 2, 3, 4].map((index) => {
        const { x, y } = point(index, 1);
        return (
          <line
            key={labels[index]}
            x1={cx}
            y1={cy}
            x2={x}
            y2={y}
            stroke={gridColor}
            strokeWidth="1"
          />
        );
      })}
      <polygon
        points={polygon}
        fill={fillColor}
        stroke={accentColor}
        strokeWidth="2"
      />
      {ratings.map((rating, index) => {
        const { x, y } = point(index, rating);
        return (
          <circle
            key={labels[index]}
            cx={x}
            cy={y}
            r="3.5"
            fill={accentColor}
          />
        );
      })}
      {[
        { x: 120, y: 22, anchor: "middle" as const },
        { x: 212, y: 90, anchor: "middle" as const },
        { x: 182, y: 196, anchor: "middle" as const },
        { x: 58, y: 196, anchor: "middle" as const },
        { x: 28, y: 90, anchor: "middle" as const },
      ].map((label, index) => (
        <text
          key={labels[index]}
          x={label.x}
          y={label.y}
          textAnchor={label.anchor}
          fill={textColor}
          fontSize="8.5"
          fontWeight="700"
        >
          {labels[index]}
        </text>
      ))}
    </svg>
  );
}
