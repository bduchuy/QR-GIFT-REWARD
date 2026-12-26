import confetti from "canvas-confetti";

export const FIREWORKS_MS = 3000;

const colors = ["#ed1e24", "#facc15", "#22c55e", "#3b82f6", "#ec4899", "#ffffff"];
const base = { colors, zIndex: 100, disableForReducedMotion: true };

/** Bắn pháo giấy và pháo hoa toàn màn hình. Trả về hàm dừng. */
export function launchFireworks(): () => void {
  // Đợt nổ chính ngay khi vòng quay dừng.
  void confetti({ ...base, particleCount: 140, spread: 90, startVelocity: 45, origin: { y: 0.6 } });

  const end = Date.now() + FIREWORKS_MS - 800;
  const timer = window.setInterval(() => {
    if (Date.now() > end) {
      window.clearInterval(timer);
      return;
    }
    // Pháo hoa nổ ở vị trí ngẫu nhiên nửa trên màn hình.
    void confetti({ ...base, particleCount: 60, spread: 360, startVelocity: 28, ticks: 70, gravity: 0.9,
      shapes: ["star", "circle"], origin: { x: 0.15 + Math.random() * 0.7, y: 0.15 + Math.random() * 0.3 } });
    // Pháo giấy phun từ hai bên.
    void confetti({ ...base, particleCount: 20, angle: 60, spread: 55, origin: { x: 0, y: 0.75 } });
    void confetti({ ...base, particleCount: 20, angle: 120, spread: 55, origin: { x: 1, y: 0.75 } });
  }, 300);

  return () => {
    window.clearInterval(timer);
    confetti.reset();
  };
}
