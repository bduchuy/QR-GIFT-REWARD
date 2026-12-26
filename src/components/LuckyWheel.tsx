export type WheelGift = { id: string; name: string; description: string };

export const SPIN_DURATION_MS = 4500;

const C = 150; // tâm
const R = 144; // bán kính
const FILLS = ["var(--color-primary)", "var(--color-primary-soft)", "#fca5a5"];

function point(angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return `${C + R * Math.cos(rad)} ${C + R * Math.sin(rad)}`;
}

/** Kim chỉ nằm trên đỉnh; `rotation` là góc xoay (độ) của đĩa quay. */
export function LuckyWheel({ gifts, rotation, animate }: { gifts: WheelGift[]; rotation: number; animate: boolean }) {
  const step = 360 / Math.max(gifts.length, 1);
  const maxChars = gifts.length > 8 ? 14 : 17;

  return (
    <div className="relative mx-auto aspect-square w-full max-w-xs">
      <div aria-hidden className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 border-x-[14px] border-t-[26px] border-x-transparent border-t-ink drop-shadow" />
      {/* Cắt phần góc của đĩa khi xoay để trang không bị tràn ngang. */}
      <div className="h-full w-full overflow-hidden rounded-full">
      <svg
        viewBox="0 0 300 300"
        role="img"
        aria-label={"Vòng quay quà: " + gifts.map((gift) => gift.name).join(", ")}
        className="h-full w-full"
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: animate ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.15, 0.85, 0.2, 1)` : "none",
        }}
      >
        {gifts.map((gift, i) => {
          // Hai ô cạnh nhau không trùng màu, kể cả khi số ô là lẻ.
          const color = gifts.length % 2 === 1 && i === gifts.length - 1 && i > 0 ? 2 : i % 2;
          const mid = i * step + step / 2;
          const label = gift.name.length > maxChars ? gift.name.slice(0, maxChars - 1) + "…" : gift.name;
          return (
            <g key={gift.id}>
              {gifts.length === 1 ? (
                <circle cx={C} cy={C} r={R} fill={FILLS[0]} />
              ) : (
                <path d={`M ${C} ${C} L ${point(i * step)} A ${R} ${R} 0 0 1 ${point((i + 1) * step)} Z`}
                  fill={FILLS[color]} stroke="#fff" strokeWidth={2} />
              )}
              <text transform={`translate(${C} ${C}) rotate(${mid - 90})`} x={R * 0.6} dy="0.35em"
                textAnchor="middle" fontSize={gifts.length > 8 ? 10 : 12.5} fontWeight={700}
                fill={color === 0 ? "#fff" : "var(--color-ink)"}>
                {label}
              </text>
            </g>
          );
        })}
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--color-primary)" strokeWidth={6} />
        <circle cx={C} cy={C} r={20} fill="#fff" stroke="var(--color-primary)" strokeWidth={5} />
      </svg>
      </div>
    </div>
  );
}
