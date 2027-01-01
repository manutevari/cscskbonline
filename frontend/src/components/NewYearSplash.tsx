"use client";

import { useEffect, useState } from "react";

const fireworks = [
  ["8%", "18%", "0s"],
  ["91%", "17%", ".35s"],
  ["13%", "72%", ".7s"],
  ["88%", "73%", "1.05s"],
  ["50%", "12%", "1.4s"],
  ["50%", "83%", "1.75s"],
  ["27%", "42%", ".5s"],
  ["74%", "48%", "1.2s"],
];

export default function NewYearSplash() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const now = new Date();
    const inNewYearWindow =
      now.getFullYear() === 2027 &&
      now.getMonth() === 0 &&
      now.getDate() >= 1 &&
      now.getDate() <= 7;

    if (!inNewYearWindow) return;
    setVisible(true);
    const timeout = window.setTimeout(() => setVisible(false), 30000);
    return () => window.clearTimeout(timeout);
  }, []);

  if (!visible) return null;

  return (
    <div className="new-year-splash" role="status" aria-label="Happy New Year 2027 from Ankit Tiwari CSC Center">
      <style>{`
        .new-year-splash {
          position: fixed; inset: 0; z-index: 99999; overflow: hidden;
          display: grid; place-items: center; pointer-events: none;
          background: radial-gradient(ellipse at center, rgba(4, 10, 30, .72), rgba(4, 10, 30, .28) 58%, rgba(4, 10, 30, .12));
          animation: newYearOverlayOut 30s ease-in forwards;
        }
        .new-year-splash-content {
          position: relative; z-index: 2; width: min(90vw, 900px); text-align: center;
          padding: 28px 20px; border: 1px solid rgba(255,215,90,.5); border-radius: 22px;
          background: rgba(5, 12, 35, .78); box-shadow: 0 0 55px rgba(255,190,40,.25);
          animation: newYearTextGlow 2s ease-in-out infinite alternate;
        }
        .new-year-kicker { color: #ffe28a; font-size: clamp(20px, 3vw, 34px); font-weight: 800; margin-bottom: 12px; }
        .new-year-heading { color: #fff4c2; font-size: clamp(30px, 6vw, 68px); line-height: 1.12; font-weight: 900; letter-spacing: .035em; text-shadow: 0 0 12px #ffbf36, 0 0 34px rgba(255,170,30,.8); }
        .new-year-credit { color: #fff; font-size: clamp(15px, 2.3vw, 25px); font-weight: 700; margin-top: 16px; }
        .new-year-firework { position: absolute; left: var(--x); top: var(--y); width: 7px; height: 7px; border-radius: 50%; background: #fff6bf; opacity: 0; box-shadow: 0 -42px 0 -2px #ffd34f, 30px -30px 0 -2px #ff6b6b, 42px 0 0 -2px #fff, 30px 30px 0 -2px #7ee7ff, 0 42px 0 -2px #ffd34f, -30px 30px 0 -2px #ff8be8, -42px 0 0 -2px #fff, -30px -30px 0 -2px #7ee7ff; animation: newYearBurst 2.4s ease-out infinite; animation-delay: var(--delay); }
        .new-year-firework::before, .new-year-firework::after { content: ""; position: absolute; inset: -3px; border: 2px solid rgba(255,220,110,.85); border-radius: 50%; animation: newYearRing 2.4s ease-out infinite; animation-delay: var(--delay); }
        .new-year-firework::after { border-color: rgba(125,220,255,.8); animation-delay: calc(var(--delay) + .55s); }
        @keyframes newYearBurst { 0%, 100% { opacity: 0; transform: scale(.12); } 12% { opacity: 1; } 55% { opacity: .95; transform: scale(1); } 85% { opacity: 0; transform: scale(1.18); } }
        @keyframes newYearRing { 0%, 100% { transform: scale(.1); opacity: 0; } 18% { opacity: .9; } 75% { transform: scale(5.5); opacity: 0; } }
        @keyframes newYearTextGlow { from { filter: drop-shadow(0 0 4px rgba(255,205,80,.25)); } to { filter: drop-shadow(0 0 18px rgba(255,205,80,.65)); } }
        @keyframes newYearOverlayOut { 0%, 94% { opacity: 1; } 100% { opacity: 0; visibility: hidden; } }
        @media (prefers-reduced-motion: reduce) { .new-year-firework, .new-year-firework::before, .new-year-firework::after, .new-year-splash-content { animation: none; opacity: 1; } }
      `}</style>
      {fireworks.map(([x, y, delay], index) => (
        <span key={index} className="new-year-firework" style={{ "--x": x, "--y": y, "--delay": delay } as React.CSSProperties} />
      ))}
      <div className="new-year-splash-content">
        <div className="new-year-kicker">✨ नववर्ष 2027 ✨</div>
        <div className="new-year-heading">HAPPY NEW YEAR 2027</div>
        <div className="new-year-credit">From Ankit Tiwari, CSC Center</div>
      </div>
    </div>
  );
}
