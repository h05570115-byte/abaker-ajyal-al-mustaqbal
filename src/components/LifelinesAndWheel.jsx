import React, { useState } from "react";
import { playTone } from "../utils/sound";

const WHEEL_ITEMS = [
  "تلميح السؤال",
  "+15 ثانية",
  "استشارة الجمهور",
  "سؤال إضافي",
  "نقطتان هديتين",
  "حظ أوفر",
];

export default function LifelinesAndWheel({ question, onAddTime }) {
  const [used, setUsed] = useState({
    hint: false,
    addTime: false,
    audience: false,
    wheel: false,
  });

  const [showHint, setShowHint] = useState(false);
  const [showAudience, setShowAudience] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [wheelResult, setWheelResult] = useState("");
  const [rotation, setRotation] = useState(0);

  const handleHint = () => {
    if (used.hint) return;
    playTone("lifeline");
    setShowHint(true);
    setUsed((prev) => ({ ...prev, hint: true }));
  };

  const handleAddTime = () => {
    if (used.addTime) return;
    playTone("lifeline");
    if (onAddTime) onAddTime(15);
    setUsed((prev) => ({ ...prev, addTime: true }));
  };

  const handleAudience = () => {
    if (used.audience) return;
    playTone("lifeline");
    setShowAudience(true);
    setUsed((prev) => ({ ...prev, audience: true }));
  };

  const handleSpinWheel = () => {
    if (spinning || used.wheel) return;
    playTone("lifeline");
    setSpinning(true);
    setWheelResult("");

    const randomIndex = Math.floor(Math.random() * WHEEL_ITEMS.length);
    const segmentAngle = 360 / WHEEL_ITEMS.length;
    const extraSpins = 360 * 5;
    const finalAngle = extraSpins + (360 - randomIndex * segmentAngle - segmentAngle / 2);

    setRotation((prev) => prev + finalAngle);

    setTimeout(() => {
      setSpinning(false);
      setWheelResult(WHEEL_ITEMS[randomIndex]);
      playTone("correct");
      setUsed((prev) => ({ ...prev, wheel: true }));
    }, 3000);
  };

  return (
    <div dir="rtl" className="my-4 space-y-3 rounded-2xl bg-slate-900/70 p-4 border border-slate-700 text-white">
      <h3 className="text-sm font-bold text-amber-300">وسائل المساعدة</h3>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={handleHint}
          disabled={used.hint}
          className="px-3 py-2 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-500 disabled:opacity-40"
        >
          تلميح السؤال
        </button>

        <button
          onClick={handleAddTime}
          disabled={used.addTime}
          className="px-3 py-2 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40"
        >
          إضافة وقت (+15 ث)
        </button>

        <button
          onClick={handleAudience}
          disabled={used.audience}
          className="px-3 py-2 rounded-xl text-sm font-bold bg-purple-600 hover:bg-purple-500 disabled:opacity-40"
        >
          استشارة أحد من الجمهور
        </button>

        <button
          onClick={handleSpinWheel}
          disabled={used.wheel || spinning}
          className="px-3 py-2 rounded-xl text-sm font-bold bg-amber-500 text-slate-900 hover:bg-amber-400 disabled:opacity-40"
        >
          {spinning ? "جاري الدوران..." : "العجلة الدوارة"}
        </button>
      </div>

      {showHint && (
        <div className="rounded-xl bg-blue-950/80 border border-blue-500/40 p-3 text-sm">
          <strong className="text-blue-300">التلميح: </strong>
          {question?.hint?.trim() ? question.hint : "لا يوجد تلميح مضاف لهذا السؤال."}
        </div>
      )}

      {showAudience && (
        <div className="rounded-xl bg-purple-950/80 border border-purple-500/40 p-3 text-sm">
          <strong className="text-purple-300">استشارة الجمهور: </strong>
          يمكنكم الآن اختيار أحد من الجمهور للمساعدة في الإجابة!
        </div>
      )}

      <div className="flex flex-col items-center pt-2 gap-2">
        <div className="relative w-40 h-40">
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[14px] border-t-amber-300" />
          <div
            className="w-40 h-40 rounded-full border-4 border-amber-400 overflow-hidden transition-transform duration-[3000ms] ease-out flex items-center justify-center text-xs font-bold text-center"
            style={{
              transform: `rotate(${rotation}deg)`,
              background:
                "conic-gradient(#2563eb 0deg 60deg, #059669 60deg 120deg, #7c3aed 120deg 180deg, #d97706 180deg 240deg, #db2777 240deg 300deg, #475569 300deg 360deg)",
            }}
          >
            <span className="bg-slate-900/80 px-2 py-1 rounded-full">🎡</span>
          </div>
        </div>

        {wheelResult && (
          <div className="rounded-xl bg-amber-500/20 border border-amber-400/50 px-4 py-2 text-sm font-bold text-amber-200">
            نتيجة العجلة: {wheelResult}
          </div>
        )}
      </div>
    </div>
  );
}
