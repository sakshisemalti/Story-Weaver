import { useState, useEffect, useRef } from 'react';

// Pre-selected voices (replace with actual names available in your browser)
const VOICES_LIST = [
  'karen',     // female
  'Samantha', // female
  'Fiona',    // female
  'kate',
  'David', 
  'Arthur',  //
  'fred',   // female
];

export default function VoiceNarration({ text }) {
  const [allVoices, setAllVoices] = useState([]);
  const [selectedVoice, setSelected] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState(false);
  const [supported, setSupported] = useState(false);
  const dropdownRef = useRef(null);

  // Load voices
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    setSupported(true);

    function load() {
      const v = window.speechSynthesis.getVoices();
      // Filter only pre-selected voices
      const filtered = v.filter(voice => VOICES_LIST.includes(voice.name));
      setAllVoices(filtered);
      if (filtered.length && !selectedVoice) setSelected(filtered[0]);
    }
    load();
    window.speechSynthesis.onvoiceschanged = load;
  }, [selectedVoice]);

  // Stop when text changes
  useEffect(() => {
    stop();
  }, [text]);

  // Close dropdown on outside click
  useEffect(() => {
    function handler(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  function stop() {
    window.speechSynthesis?.cancel();
    setPlaying(false);
  }

  function togglePlay() {
    if (playing) { stop(); return; }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate   = 0.88;
    utterance.pitch  = 1.1;
    utterance.volume = 1;
    if (selectedVoice) utterance.voice = selectedVoice;

    utterance.onstart = () => setPlaying(true);
    utterance.onend   = () => setPlaying(false);
    utterance.onerror = () => setPlaying(false);

    window.speechSynthesis.speak(utterance);
  }

  if (!supported) return null;

  return (
    <div className="relative flex items-center gap-2" ref={dropdownRef}>

      {/* Play / Stop button */}
      <button
        onClick={togglePlay}
        title={playing ? 'Stop narration' : 'Play narration'}
        className={`
          flex items-center gap-2 px-3 py-1.5 rounded border text-sm font-mono
          transition-all duration-300
          ${playing
            ? 'border-amber-500 text-amber-400 bg-amber-500/10 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
            : 'border-white/20 text-white/50 hover:border-amber-500/50 hover:text-white/80'
          }
        `}
      >
        {playing ? <>🔊 Stop</> : <>🔊 Narrate</>}
      </button>

      {/* Voice picker toggle */}
      <button
        onClick={() => setOpen(o => !o)}
        title="Choose voice"
        className={`
          flex items-center gap-1 px-2.5 py-1.5 rounded border text-xs font-mono
          transition-all duration-200
          ${open
            ? 'border-amber-500/60 text-amber-400 bg-amber-500/10'
            : 'border-white/15 text-white/40 hover:border-amber-500/40 hover:text-white/70'
          }
        `}
      >
        Voice: {selectedVoice ? selectedVoice.name : 'Select'}
        <span className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>▾</span>
      </button>

      {/* Dropdown panel */}
      {open && (
        <div className="
          absolute top-full right-0 mt-2 z-50 w-48
          bg-[#1c1710] border border-amber-500/20 rounded shadow-2xl
          animate-[fadeIn_0.15s_ease]
        ">
          {allVoices.length === 0 ? (
            <p className="text-white/30 text-xs font-mono px-4 py-3">No voices available</p>
          ) : (
            allVoices.map(voice => (
              <button
                key={voice.name}
                onClick={() => { setSelected(voice); setOpen(false); }}
                className={`
                  w-full flex items-center justify-between px-4 py-2.5
                  text-left text-sm transition-colors
                  ${selectedVoice?.name === voice.name
                    ? 'bg-amber-500/15 text-amber-300'
                    : 'text-white/60 hover:bg-white/5 hover:text-white/90'
                  }
                `}
              >
                {voice.name}
                {selectedVoice?.name === voice.name && (
                  <span className="ml-2 text-amber-500">✓</span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
