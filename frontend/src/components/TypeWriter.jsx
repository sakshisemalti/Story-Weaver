import { useState, useEffect, useRef } from 'react';

export default function TypeWriter({ text, speed = 18, onDone }) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);
  const indexRef = useRef(0);
  const timerRef = useRef(null);

  useEffect(() => {
    setDisplayed('');
    setDone(false);
    indexRef.current = 0;

    timerRef.current = setInterval(() => {
      if (indexRef.current < text.length) {
        setDisplayed(text.slice(0, indexRef.current + 1));
        indexRef.current++;
      } else {
        clearInterval(timerRef.current);
        setDone(true);
        onDone?.();
      }
    }, speed);

    return () => clearInterval(timerRef.current);
  }, [text]);

  function skipAnimation() {
    clearInterval(timerRef.current);
    setDisplayed(text);
    setDone(true);
    onDone?.();
  }

  return (
    <div className="relative">
      <p className="font-body text-parchment/90 text-lg leading-relaxed whitespace-pre-wrap">
        {displayed}
        {!done && <span className="animate-pulse text-amber-glow ml-0.5">|</span>}
      </p>
      {!done && (
        <button
          onClick={skipAnimation}
          className="mt-3 text-parchment/30 hover:text-amber-glow font-mono text-xs tracking-wider transition-colors"
        >
          [skip →]
        </button>
      )}
    </div>
  );
}
