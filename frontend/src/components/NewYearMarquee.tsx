"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export default function NewYearMarquee() {
  const [active, setActive] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const now = new Date();
    setActive(now.getFullYear() === 2027 && now.getMonth() === 0 && now.getDate() <= 31);
  }, []);

  if (!active || pathname === "/") return null;

  const message = "✨ HAPPY NEW YEAR 2027 • नववर्ष की आपको हार्दिक शुभकामनाएँ • From Ankit Tiwari, CSC Center ✨";

  return (
    <div className="new-year-marquee" role="region" aria-label="New Year 2027 greetings">
      <div className="new-year-marquee-track" aria-hidden="true">
        {[0, 1, 2, 3].map((item) => (
          <span className="new-year-marquee-message" key={item}>✨ HAPPY NEW YEAR <b className="new-year-flash">2027</b> • नववर्ष की आपको हार्दिक शुभकामनाएँ • From Ankit Tiwari, CSC Center ✨</span>
        ))}
      </div>
    </div>
  );
}
