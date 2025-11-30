import React from 'react';

interface FuriganaTextProps {
  text: string;
  showFurigana: boolean;
  className?: string;
}

export const FuriganaText: React.FC<FuriganaTextProps> = ({ text, showFurigana, className = '' }) => {
  // Regex to match "Kanji(Reading)" pattern
  // Note: This is a simple parser. Gemini is instructed to output in this format.
  const parts = text.split(/([\u3000-\u9faf\u3005-\u30ff]+\([\u3040-\u3096]+\))/g);

  return (
    <span className={`font-jp text-lg md:text-xl leading-loose ${className}`}>
      {parts.map((part, index) => {
        const match = part.match(/^(.+)\((.+)\)$/);
        if (match) {
          return (
            <ruby key={index} className="mx-0.5">
              {match[1]}
              <rt className={`${showFurigana ? 'opacity-100' : 'opacity-0'} transition-opacity duration-300 select-none`}>
                {match[2]}
              </rt>
            </ruby>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </span>
  );
};
