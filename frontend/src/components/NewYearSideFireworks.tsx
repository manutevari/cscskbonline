"use client";

import { useEffect, useState, type CSSProperties } from "react";

const bursts = [
  { top: "17%", delay: "0s", tone: "gold" },
  { top: "43%", delay: "1.3s", tone: "blue" },
  { top: "69%", delay: "2.6s", tone: "pink" },
  { top: "88%", delay: "3.9s", tone: "gold" },
];

export default function NewYearSideFireworks() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const now = new Date();
    setActive(now.getFullYear() === 2027 && now.getMonth() === 0 && now.getDate() <= 31);
  }, []);

  if (!active) return null;

  return (
    <div className="new-year-side-fireworks" aria-hidden="true">
      {bursts.map((burst, index) => (
        <div
          className={`new-year-side-burst new-year-side-burst--${burst.tone}`}
          key={index}
          style={{ top: burst.top, animationDelay: burst.delay } as CSSProperties}
        >
          {Array.from({ length: 18 }, (_, particle) => (
            <i
              key={particle}
              style={{ "--particle-angle": `${particle * 20}deg`, "--particle-delay": `${(particle % 3) * 35}ms` } as CSSProperties}
            />
          ))}
        </div>
      ))}
      <span className="new-year-side-rocket new-year-side-rocket--one" />
      <span className="new-year-side-rocket new-year-side-rocket--two" />
    </div>
  );
}
