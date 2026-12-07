import React, { useEffect, useState } from 'react';

const CuteGoldenStar = ({ className = "w-7 h-7" }) => (
  <svg viewBox="0 0 64 64" className={`${className} drop-shadow-[0_2px_8px_rgba(254,240,138,0.6)]`}>
    <defs>
      <radialGradient id="preloaderStarGrad" cx="40%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#FEF9C3" />
        <stop offset="55%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#EAB308" />
      </radialGradient>
    </defs>
    <path
      d="M31.2 5.5c1.1-2.1 4.1-2.1 5.2 0l6.4 12.8c.5.9 1.3 1.5 2.3 1.7l14.1 2.2c2.3.4 3.2 3.2 1.6 4.8l-10.1 10c-.7.7-1 1.7-.9 2.7l2.3 14.1c.4 2.3-2 4.1-4.1 3l-12.7-6.5c-.9-.5-2-.5-2.9 0l-12.7 6.5c-2.1 1.1-4.5-.7-4.1-3l2.3-14.1c.2-1-.2-2-.9-2.7l-10.1-10c-1.6-1.6-.7-4.4 1.6-4.8l14.1-2.2c1-.2 1.8-.8 2.3-1.7l6.4-12.8z"
      fill="url(#preloaderStarGrad)"
      stroke="#FEF08A"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M27 18l-2 6m8-4l-1 5m-8 4l5-1"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
      opacity="0.9"
    />
  </svg>
);

const Preloader = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    // ২.২ সেকেন্ড পর স্মুথলি ফেড-আউট শুরু হবে
    const fadeTimer = setTimeout(() => {
      setFadeOut(true);
    }, 3000);

    // ২.৭ সেকেন্ড পর প্রিলোডার সরে গিয়ে মূল অ্যাপ দেখাবে
    const hideTimer = setTimeout(() => {
      setLoading(false);
    }, 3500);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  const goldenStars = [
    { top: '20%', left: '24%', size: 'w-8 h-8', delay: '0s' },
    { top: '24%', left: '72%', size: 'w-7 h-7', delay: '0.4s' },
    { top: '64%', left: '20%', size: 'w-7 h-7', delay: '0.2s' },
    { top: '68%', left: '76%', size: 'w-8 h-8', delay: '0.5s' },
  ];

  const confetti = [
    { char: '●', top: '34%', left: '16%', color: 'text-amber-200', size: 'text-sm', delay: '0.7s' },
    { char: '▲', top: '54%', left: '84%', color: 'text-rose-200', size: 'text-sm', delay: '0.9s' },
    { char: '●', top: '16%', left: '50%', color: 'text-yellow-100', size: 'text-xs', delay: '0.3s' },
    { char: '✦', top: '76%', left: '48%', color: 'text-white', size: 'text-lg', delay: '0.6s' },
  ];

  return (
    <>
      {/* প্রিলোডার চলার সময় ওভারলে */}
      {loading && (
        <div
          className={`fixed inset-0 z-50 w-screen h-screen flex flex-col items-center justify-center bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500 text-white overflow-hidden select-none transition-opacity duration-500 ${
            fadeOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {/* পেছনের উজ্জ্বল আভা */}
          <div className="absolute w-80 h-80 bg-yellow-300/25 rounded-full blur-3xl animate-pulse" />

          {/* কাস্টম গোল্ডেন তারা */}
          {goldenStars.map((st, index) => (
            <div
              key={`gstar-${index}`}
              className="absolute animate-sparkle"
              style={{ top: st.top, left: st.left, animationDelay: st.delay }}
            >
              <CuteGoldenStar className={st.size} />
            </div>
          ))}

          {/* হালকা কনফেত্তি */}
          {confetti.map((c, index) => (
            <div
              key={`conf-${index}`}
              className={`absolute animate-sparkle ${c.color} ${c.size}`}
              style={{ top: c.top, left: c.left, animationDelay: c.delay }}
            >
              {c.char}
            </div>
          ))}

          {/* মাঝখানের কন্টেন্ট বক্স */}
          <div className="relative z-10 flex flex-col items-center justify-center text-center px-4">
            <div className="flex items-end justify-center gap-3 mb-5 animate-bounce">
              <img src="/kids/baby.png" alt="Baby" className="w-14 h-14 object-contain drop-shadow-md" />
              <img src="/kids/girl.png" alt="Girl" className="w-16 h-16 object-contain drop-shadow-lg" />
              <img src="/kids/boy.png" alt="Boy" className="w-14 h-14 object-contain drop-shadow-md" />
            </div>

            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white drop-shadow-md">
              শিশু বন্ধন
            </h1>
            <p className="text-xs md:text-sm font-bold tracking-[0.28em] text-yellow-100 mt-1.5 uppercase">
              SHISHU BONDHON
            </p>

             {/* গোল লোডিং স্পিনার (Circle Spinner) */}
            <div className="mt-6 flex items-center justify-center">
              <div className="w-9 h-9 rounded-full border-4 border-white/30 border-t-yellow-200 animate-spin shadow-sm" />
            </div>

            <div className="mt-4 space-y-0.5">
              <p className="text-xs md:text-sm text-white font-medium drop-shadow-sm">
                শিশু যত্ন ও নিরাপত্তা ...
              </p>
              <p className="text-[11px] md:text-xs text-yellow-100/90 font-normal">
                Child Care & Safety ...
              </p>
            </div>
          </div>
        </div>
      )}

      {/* আপনার মূল অ্যাপ (<App />) */}
      {children}
    </>
  );
};

export default Preloader;
