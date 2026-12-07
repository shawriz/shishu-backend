import React from 'react';

const FloatingLetters = () => {
  const letters = [
    // বাম পাশের ফাঁকা জায়গায় (Left Margin)
    { char: 'অ', top: '18%', pos: { left: '2.5%' }, color: 'text-orange-500/25', size: 'text-4xl md:text-5xl', duration: '6s', delay: '0s' },
    { char: 'A', top: '38%', pos: { left: '4%' }, color: 'text-amber-600/25', size: 'text-3xl md:text-4xl', duration: '6.5s', delay: '1.2s' },
    { char: 'আ', top: '60%', pos: { left: '2%' }, color: 'text-rose-500/25', size: 'text-4xl md:text-5xl', duration: '7s', delay: '2s' },
    { char: 'C', top: '80%', pos: { left: '4.5%' }, color: 'text-orange-600/25', size: 'text-3xl md:text-4xl', duration: '5.8s', delay: '0.8s' },

    // ডান পাশের ফাঁকা জায়গায় (Right Margin)
    { char: 'B', top: '20%', pos: { right: '3.5%' }, color: 'text-amber-600/25', size: 'text-3xl md:text-4xl', duration: '6.2s', delay: '0.5s' },
    { char: 'ক', top: '42%', pos: { right: '2.5%' }, color: 'text-orange-500/25', size: 'text-4xl md:text-5xl', duration: '7.2s', delay: '1.5s' },
    { char: 'D', top: '64%', pos: { right: '4%' }, color: 'text-rose-500/25', size: 'text-3xl md:text-4xl', duration: '6.4s', delay: '2.2s' },
    { char: 'খ', top: '82%', pos: { right: '2.5%' }, color: 'text-amber-600/25', size: 'text-4xl md:text-5xl', duration: '7.5s', delay: '1s' },
  ];

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 select-none">
      {letters.map((item, index) => (
        <div
          key={index}
          className={`absolute font-extrabold animate-letter-float ${item.color} ${item.size}`}
          style={{ top: item.top, ...item.pos, animationDuration: item.duration, animationDelay: item.delay }}
        >
          {item.char}
        </div>
      ))}
    </div>
  );
};

export default FloatingLetters;
