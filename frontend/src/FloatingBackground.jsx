import React from 'react';

// ১. কাস্টম গোল্ডেন তারা
const CuteGoldenStar = ({ className = "w-7 h-7" }) => (
  <svg viewBox="0 0 64 64" className={`${className} drop-shadow-[0_2px_6px_rgba(251,191,36,0.5)]`}>
    <defs>
      <radialGradient id="cuteStarGrad" cx="40%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="55%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#EAB308" />
      </radialGradient>
    </defs>
    <path
      d="M31.2 5.5c1.1-2.1 4.1-2.1 5.2 0l6.4 12.8c.5.9 1.3 1.5 2.3 1.7l14.1 2.2c2.3.4 3.2 3.2 1.6 4.8l-10.1 10c-.7.7-1 1.7-.9 2.7l2.3 14.1c.4 2.3-2 4.1-4.1 3l-12.7-6.5c-.9-.5-2-.5-2.9 0l-12.7 6.5c-2.1 1.1-4.5-.7-4.1-3l2.3-14.1c.2-1-.2-2-.9-2.7l-10.1-10c-1.6-1.6-.7-4.4 1.6-4.8l14.1-2.2c1-.2 1.8-.8 2.3-1.7l6.4-12.8z"
      fill="url(#cuteStarGrad)"
      stroke="#F59E0B"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M27 18l-2 6m8-4l-1 5m-8 4l5-1"
      stroke="#FEF9C3"
      strokeWidth="2.2"
      strokeLinecap="round"
      opacity="0.85"
    />
  </svg>
);

// ২. বেগুনি ক্রেয়ন মেঘ (প্রথম ছবির মতো)
const CrayonPurpleCloud = ({ className = "w-36 h-24" }) => (
  <svg viewBox="0 0 140 85" className={`${className} drop-shadow-sm`}>
    <path
      d="M28 66c-12 0-20-9-18-20 1-9 9-15 18-15 2-12 13-20 26-19 7 0 13 4 17 9 6-6 16-8 24-3 9 5 13 15 10 24 11 1 19 10 17 21-2 10-11 16-21 15-8 5-19 5-27-1-8 6-19 6-27 0-6 4-14 4-19-1z"
      fill="#7C4DFF"
      opacity="0.85"
    />
    {/* ক্রেয়ন টেক্সচারের সাদা আঁচড় */}
    <path
      d="M35 45l18-12m-8 18l25-16m-10 20l22-14m12 8l14-9"
      stroke="#EDE9FE"
      strokeWidth="2"
      strokeLinecap="round"
      strokeDasharray="2 5"
      opacity="0.7"
    />
  </svg>
);

// ৩. লাল-কমলা ক্রেয়ন ফুল (দ্বিতীয় ছবির মতো)
const CrayonRedFlower = ({ className = "w-10 h-10" }) => (
  <svg viewBox="0 0 80 80" className={`${className} drop-shadow-sm`}>
    <g fill="#F44336" opacity="0.9">
      {/* ৫টি গোলগাল পাপড়ি */}
      <ellipse cx="40" cy="18" rx="11" ry="15" />
      <ellipse cx="61" cy="33" rx="15" ry="11" transform="rotate(-18 61 33)" />
      <ellipse cx="53" cy="58" rx="11" ry="15" transform="rotate(-35 53 58)" />
      <ellipse cx="27" cy="58" rx="11" ry="15" transform="rotate(35 27 58)" />
      <ellipse cx="19" cy="33" rx="15" ry="11" transform="rotate(18 19 33)" />
    </g>
    {/* পাপড়িতে হালকা টেক্সচার */}
    <path
      d="M38 14v8m18 10l-6 3m-3 18l-4-6m-20 6l4-6m-12-12l6 3"
      stroke="#FFCDD2"
      strokeWidth="2"
      strokeLinecap="round"
      strokeDasharray="1 4"
    />
    {/* মাঝখানের হলুদ কেন্দ্র */}
    <circle cx="40" cy="40" r="9" fill="#FFC107" />
  </svg>
);

// ৪. সোনালি স্পাইরাল সূর্য (তৃতীয় ছবির মতো)
const CrayonSpiralSun = ({ className = "w-14 h-14" }) => (
  <svg viewBox="0 0 100 100" className={`${className} drop-shadow-sm`}>
    {/* পেঁচানো স্পাইরাল কেন্দ্র */}
    <path
      d="M50 50c0-3 3-5 6-4 5 1 7 7 5 12-3 7-12 10-19 6-10-5-13-17-7-26 7-12 23-15 35-7 14 9 17 29 7 42"
      fill="none"
      stroke="#F59E0B"
      strokeWidth="5.5"
      strokeLinecap="round"
    />
    {/* চারপাশের সূর্যরশ্মি */}
    <g stroke="#FBBF24" strokeWidth="5" strokeLinecap="round">
      <line x1="50" y1="8" x2="50" y2="18" />
      <line x1="72" y1="14" x2="66" y2="23" />
      <line x1="88" y1="30" x2="79" y2="35" />
      <line x1="92" y1="52" x2="82" y2="52" />
      <line x1="85" y1="74" x2="76" y2="68" />
      <line x1="68" y1="89" x2="63" y2="80" />
      <line x1="46" y1="92" x2="47" y2="82" />
      <line x1="25" y1="84" x2="31" y2="76" />
      <line x1="11" y1="66" x2="20" y2="61" />
      <line x1="9" y1="44" x2="19" y2="45" />
      <line x1="18" y1="23" x2="26" y2="29" />
      <line x1="33" y1="11" x2="38" y2="20" />
    </g>
  </svg>
);

const FloatingBackground = () => {
  // ১. ভাসমান বেগুনি ক্রেয়ন মেঘ
  const clouds = [
    { top: '10%', size: 'w-36 h-24', duration: '36s', delay: '0s' },
    { top: '42%', size: 'w-28 h-20', duration: '46s', delay: '7s' },
    { top: '72%', size: 'w-40 h-24', duration: '40s', delay: '14s' },
  ];

  // ২. মিডিয়াম ব্লু বাবল
  const bubbles = [
    { size: 'w-16 h-16', left: '12%', duration: '14s', delay: '0s' },
    { size: 'w-24 h-24', left: '28%', duration: '18s', delay: '2s' },
    { size: 'w-14 h-14', left: '50%', duration: '13s', delay: '1s' },
    { size: 'w-20 h-20', left: '72%', duration: '16s', delay: '3s' },
    { size: 'w-16 h-16', left: '88%', duration: '15s', delay: '0.5s' },
  ];

  // ৩. বাংলা ও ইংরেজি বর্ণমালা
  const alphabets = [
    { char: 'অ', top: '16%', left: '6%', color: 'text-orange-500/40', size: 'text-5xl', duration: '6s', delay: '0s' },
    { char: 'A', top: '34%', left: '13%', color: 'text-rose-500/40', size: 'text-4xl', duration: '6.5s', delay: '1.2s' },
    { char: 'আ', top: '54%', left: '6%', color: 'text-pink-500/40', size: 'text-5xl', duration: '7s', delay: '2s' },
    { char: 'C', top: '74%', left: '12%', color: 'text-indigo-500/40', size: 'text-4xl', duration: '5.8s', delay: '0.8s' },
    { char: 'B', top: '18%', left: '89%', color: 'text-amber-600/40', size: 'text-4xl', duration: '6.2s', delay: '0.5s' },
    { char: 'ক', top: '36%', left: '83%', color: 'text-sky-600/40', size: 'text-5xl', duration: '7.2s', delay: '1.5s' },
    { char: 'D', top: '56%', left: '89%', color: 'text-teal-600/40', size: 'text-4xl', duration: '6.4s', delay: '2.2s' },
    { char: 'খ', top: '76%', left: '84%', color: 'text-emerald-600/40', size: 'text-5xl', duration: '7.5s', delay: '1s' },
  ];

  // ৪. কাস্টম গোল্ডেন তারা
  const stars = [
    { top: '22%', left: '23%', size: 'w-7 h-7', duration: '3s', delay: '0s' },
    { top: '26%', left: '75%', size: 'w-6 h-6', duration: '3.5s', delay: '1s' },
    { top: '64%', left: '22%', size: 'w-7 h-7', duration: '3.8s', delay: '2s' },
    { top: '78%', left: '74%', size: 'w-8 h-8', duration: '3.4s', delay: '1.2s' },
  ];

  // ৫. লাল ক্রেয়ন ফুল
  const flowers = [
    { top: '28%', left: '18%', size: 'w-10 h-10', duration: '6.5s', delay: '0.4s' },
    { top: '48%', left: '81%', size: 'w-11 h-11', duration: '7s', delay: '1.5s' },
    { top: '70%', left: '17%', size: 'w-9 h-9', duration: '6s', delay: '2.3s' },
  ];

  // ৬. স্পাইরাল সূর্য
  const suns = [
    { top: '12%', left: '78%', size: 'w-14 h-14', duration: '8s', delay: '0s' },
    { top: '46%', left: '16%', size: 'w-12 h-12', duration: '9s', delay: '1.8s' },
  ];

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 select-none">
      {/* ভাসমান বেগুনি ক্রেয়ন মেঘ */}
      {clouds.map((c, index) => (
        <div
          key={`cloud-${index}`}
          className="absolute left-0 animate-cloud opacity-90"
          style={{ top: c.top, animationDuration: c.duration, animationDelay: c.delay }}
        >
          <CrayonPurpleCloud className={c.size} />
        </div>
      ))}

      {/* স্পাইরাল সূর্য */}
      {suns.map((sun, index) => (
        <div
          key={`sun-${index}`}
          className="absolute animate-letter-float opacity-90"
          style={{ top: sun.top, left: sun.left, animationDuration: sun.duration, animationDelay: sun.delay }}
        >
          <CrayonSpiralSun className={sun.size} />
        </div>
      ))}

      {/* লাল-কমলা ক্রেয়ন ফুল */}
      {flowers.map((fl, index) => (
        <div
          key={`flower-${index}`}
          className="absolute animate-letter-float opacity-90"
          style={{ top: fl.top, left: fl.left, animationDuration: fl.duration, animationDelay: fl.delay }}
        >
          <CrayonRedFlower className={fl.size} />
        </div>
      ))}

      {/* মিডিয়াম ব্লু বাবল */}
      {bubbles.map((b, index) => (
        <div
          key={`bubble-${index}`}
          className={`absolute bottom-0 rounded-full bg-gradient-to-tr from-blue-500/35 to-sky-400/35 border-2 border-blue-500/50 shadow-sm backdrop-blur-[1px] animate-bubble-rise ${b.size}`}
          style={{ left: b.left, animationDuration: b.duration, animationDelay: b.delay }}
        />
      ))}

      {/* কাস্টম গোল্ডেন তারা */}
      {stars.map((s, index) => (
        <div
          key={`star-${index}`}
          className="absolute animate-star"
          style={{ top: s.top, left: s.left, animationDuration: s.duration, animationDelay: s.delay }}
        >
          <CuteGoldenStar className={s.size} />
        </div>
      ))}

      {/* বাংলা ও ইংরেজি বর্ণমালা */}
      {alphabets.map((item, index) => (
        <div
          key={`alpha-${index}`}
          className={`absolute font-extrabold animate-letter-float ${item.color} ${item.size}`}
          style={{ top: item.top, left: item.left, animationDuration: item.duration, animationDelay: item.delay }}
        >
          {item.char}
        </div>
      ))}
    </div>
  );
};

export default FloatingBackground;
