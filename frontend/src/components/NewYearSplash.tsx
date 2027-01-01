"use client";

import { useEffect, useState } from "react";

export default function NewYearSplash() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const now = new Date();
    const year = now.getFullYear();
    const inNewYearWindow =
      year === 2027 && now.getMonth() === 0 && now.getDate() >= 1 && now.getDate() <= 7;

    if (!inNewYearWindow) return;
    setVisible(true);
    const timeout = window.setTimeout(() => setVisible(false), 30000);
    return () => window.clearTimeout(timeout);
  }, []);

  if (!visible) return null;

  return (
    <div className="new-year-splash" style={{ animationDuration: "30s" }} role="status" aria-label="Happy New Year 2027 from Ankit Tiwari CSC Center">
      <div className="new-year-spark new-year-spark-one">✦</div>
      <div className="new-year-spark new-year-spark-two">✧</div>
      <div className="new-year-spark new-year-spark-three">✦</div>
      <div className="new-year-spark new-year-spark-four">✧</div>
      <div className="new-year-splash-content">
        <div className="new-year-kicker">✨ नववर्ष 2027 ✨</div>
        <div className="new-year-heading">HAPPY NEW YEAR 2027</div>
        <div className="new-year-credit">From Ankit Tiwari, CSC Center</div>
      </div>
    </div>
  );
}
