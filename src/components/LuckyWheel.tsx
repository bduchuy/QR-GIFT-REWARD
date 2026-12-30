export type WheelGift = { id: string; name: string; description: string };

export const SPIN_DURATION_MS = 4500;

const C = 150; // tâm
const R = 142; // bán kính đĩa
const FILLS = ["var(--color-primary)", "#fbf0e6", "#f3d2c4"];

function point(angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return `${C + R * Math.cos(rad)} ${C + R * Math.sin(rad)}`;
}

/** Chia tên quà dài thành tối đa 2 dòng cân đối để chữ không chạm vành đĩa. */
function splitLabel(name: string, max: number): string[] {
  const clean = name.trim();
  if (clean.length <= max) return [clean];
  const words = clean.split(/\s+/);
  if (words.length === 1) return [clean.slice(0, max - 1) + "…"];

  let best = 1;
  let diff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const head = words.slice(0, i).join(" ");
    const tail = words.slice(i).join(" ");
    const delta = Math.abs(head.length - tail.length);
    if (delta < diff) {
      diff = delta;
      best = i;
    }
  }
  const clip = (text: string) => (text.length > max ? text.slice(0, max - 1) + "…" : text);
  return [clip(words.slice(0, best).join(" ")), clip(words.slice(best).join(" "))];
}

/** Kim chỉ nằm trên đỉnh; `rotation` là góc xoay (độ) của đĩa quay. */
export function LuckyWheel({ gifts, rotation, animate }: { gifts: WheelGift[]; rotation: number; animate: boolean }) {
  const step = 360 / Math.max(gifts.length, 1);
  const maxChars = gifts.length > 8 ? 11 : 13;
  const fontSize = gifts.length > 8 ? 10.5 : 12.5;
  const labelX = R * 0.57;

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[19rem]">
      {/* Quầng sáng mảnh và kim chỉ tách khỏi mặt đĩa */}
      <div
        aria-hidden
        className="absolute inset-0 scale-[1.045] rounded-full bg-[radial-gradient(circle_at_50%_38%,rgb(255_253_251_/_0.95),rgb(241_207_204_/_0.45)_68%,rgb(216_30_38_/_0.12))]"
      />
      <div
        aria-hidden
        className="absolute -top-[18px] left-1/2 z-10 -translate-x-1/2 drop-shadow-[0_4px_6px_rgb(43_27_29_/_0.28)]"
      >
        <svg width="30" height="34" viewBox="0 0 30 34" aria-hidden>
          <path d="M15 33 L2 7 A14 14 0 0 1 28 7 Z" fill="var(--color-ink)" />
          <path d="M15 27 L6.5 9.5 A11 11 0 0 1 23.5 9.5 Z" fill="#fffdfb" opacity="0.16" />
        </svg>
      </div>
      {/* Cắt phần góc của đĩa khi xoay để trang không bị tràn ngang. */}
      <div className="h-full w-full overflow-hidden rounded-full shadow-[0_18px_40px_-22px_rgb(43_27_29_/_0.55)]">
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
          <circle cx={C} cy={C} r={R + 5} fill="var(--color-primary)" />
          {gifts.map((gift, i) => {
            // Hai ô cạnh nhau không trùng màu, kể cả khi số ô là lẻ.
            const color = gifts.length % 2 === 1 && i === gifts.length - 1 && i > 0 ? 2 : i % 2;
            const mid = i * step + step / 2;
            const lines = splitLabel(gift.name, maxChars);
            return (
              <g key={gift.id}>
                {gifts.length === 1 ? (
                  <circle cx={C} cy={C} r={R} fill={FILLS[0]} />
                ) : (
                  <path
                    d={`M ${C} ${C} L ${point(i * step)} A ${R} ${R} 0 0 1 ${point((i + 1) * step)} Z`}
                    fill={FILLS[color]}
                    stroke="#fffdfb"
                    strokeWidth={2.5}
                  />
                )}
                <text
                  transform={`translate(${C} ${C}) rotate(${mid - 90})`}
                  textAnchor="middle"
                  fontSize={fontSize}
                  fontWeight={700}
                  letterSpacing="0.01em"
                  fill={color === 0 ? "#fff" : "var(--color-ink)"}
                >
                  {lines.length === 1 ? (
                    <tspan x={labelX} dy="0.35em">
                      {lines[0]}
                    </tspan>
                  ) : (
                    <>
                      <tspan x={labelX} dy="-0.25em">
                        {lines[0]}
                      </tspan>
                      <tspan x={labelX} dy="1.2em">
                        {lines[1]}
                      </tspan>
                    </>
                  )}
                </text>
              </g>
            );
          })}
          {/* Vòng chỉ mảnh và trục giữa có logo thương hiệu */}
          <circle cx={C} cy={C} r={R} fill="none" stroke="#fffdfb" strokeWidth={2} opacity={0.85} />
          <circle cx={C} cy={C} r={27} fill="#fffdfb" stroke="var(--color-primary)" strokeWidth={4} />
          <circle cx={C} cy={C} r={21} fill="none" stroke="var(--color-primary-line)" strokeWidth={1} />
          <image href="/logo-mark.png" x={C - 14} y={C - 14} width={28} height={28} preserveAspectRatio="xMidYMid meet" />
        </svg>
      </div>
    </div>
  );
}
