import React, { useState, useEffect } from 'react';
import { Trash2, Plus, Copy, Check, RefreshCw } from 'lucide-react';
import { createGeminiClient } from '../../services/geminiService';

// --- Types ---
interface SimpleAppProps {
  onClose: () => void;
}

// --- Calculator ---
export const CalculatorApp: React.FC<SimpleAppProps> = () => {
  const [display, setDisplay] = useState('0');
  const [prev, setPrev] = useState<string | null>(null);
  const [op, setOp] = useState<string | null>(null);

  const handleNum = (num: string) => {
    if (display === '0' || op && display === prev) {
      setDisplay(num);
    } else {
      setDisplay(display + num);
    }
  };

  const handleOp = (operator: string) => {
    setPrev(display);
    setOp(operator);
    setDisplay(display); // Keep showing current until next num
  };

  const calculate = () => {
    if (!prev || !op) return;
    const current = parseFloat(display);
    const previous = parseFloat(prev);
    let result = 0;
    if (op === '+') result = previous + current;
    if (op === '-') result = previous - current;
    if (op === '×') result = previous * current;
    if (op === '÷') result = previous / current;
    setDisplay(String(result));
    setOp(null);
    setPrev(null);
  };

  const clear = () => {
    setDisplay('0');
    setPrev(null);
    setOp(null);
  };

  const btnClass = "h-16 w-16 rounded-full flex items-center justify-center text-2xl font-medium transition-opacity active:opacity-70";

  return (
    <div className="h-full flex flex-col bg-black text-white p-6">
      <div className="flex-1 flex items-end justify-end mb-4">
        <span className="text-7xl font-light truncate">{display}</span>
      </div>
      <div className="grid grid-cols-4 gap-4">
        <button onClick={clear} className={`${btnClass} bg-gray-400 text-black`}>AC</button>
        <button className={`${btnClass} bg-gray-400 text-black`}>+/-</button>
        <button className={`${btnClass} bg-gray-400 text-black`}>%</button>
        <button onClick={() => handleOp('÷')} className={`${btnClass} bg-orange-500`}>÷</button>

        {['7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+'].map((btn) => (
          <button
            key={btn}
            onClick={() => ['+', '-', '×'].includes(btn) ? handleOp(btn) : handleNum(btn)}
            className={`${btnClass} ${['+', '-', '×'].includes(btn) ? 'bg-orange-500' : 'bg-gray-800'}`}
          >
            {btn}
          </button>
        ))}
        
        <button onClick={() => handleNum('0')} className={`${btnClass} col-span-2 w-auto bg-gray-800 rounded-full pl-6 justify-start`}>0</button>
        <button onClick={() => handleNum('.')} className={`${btnClass} bg-gray-800`}>.</button>
        <button onClick={calculate} className={`${btnClass} bg-orange-500`}>=</button>
      </div>
    </div>
  );
};

// --- Notes ---
export const NotesApp: React.FC<SimpleAppProps> = () => {
  const [notes, setNotes] = useState<string[]>(() => {
    const saved = localStorage.getItem('aos-notes');
    return saved ? JSON.parse(saved) : ['Welcome to Notes!', 'Buy milk', 'Gemini is cool'];
  });
  const [input, setInput] = useState('');

  useEffect(() => {
    localStorage.setItem('aos-notes', JSON.stringify(notes));
  }, [notes]);

  const addNote = () => {
    if (input.trim()) {
      setNotes([input, ...notes]);
      setInput('');
    }
  };

  return (
    <div className="h-full flex flex-col bg-yellow-50 text-gray-900">
      <div className="p-4 border-b border-yellow-200 bg-yellow-100/50 flex justify-between items-center backdrop-blur-md sticky top-0">
        <h2 className="text-xl font-bold text-yellow-800">Notes</h2>
        <span className="text-xs text-yellow-600">{notes.length} notes</span>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {notes.map((note, i) => (
          <div key={i} className="bg-white p-4 rounded-xl shadow-sm border border-yellow-100 relative group animate-in fade-in slide-in-from-bottom-4 duration-300">
             <p className="whitespace-pre-wrap font-handwriting">{note}</p>
             <button 
                onClick={() => setNotes(notes.filter((_, idx) => idx !== i))}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-opacity"
             >
               <Trash2 size={16} />
             </button>
          </div>
        ))}
      </div>
      <div className="p-4 bg-yellow-100 border-t border-yellow-200">
        <div className="flex gap-2">
          <input 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addNote()}
            placeholder="New note..."
            className="flex-1 p-3 rounded-xl border-none outline-none bg-white shadow-sm"
          />
          <button onClick={addNote} className="bg-yellow-500 text-white p-3 rounded-xl shadow-md active:scale-95 transition-transform">
            <Plus />
          </button>
        </div>
      </div>
    </div>
  );
};

// --- Unit Converter ---
export const ConverterApp: React.FC<SimpleAppProps> = () => {
  const [val, setVal] = useState('');
  const [from, setFrom] = useState('m');
  const [to, setTo] = useState('ft');
  const [res, setRes] = useState<string>('---');

  useEffect(() => {
    const v = parseFloat(val);
    if (isNaN(v)) {
      setRes('---');
      return;
    }
    // Very simple conversion logic for demo
    let meters = v;
    if (from === 'ft') meters = v / 3.28084;
    if (from === 'km') meters = v * 1000;
    if (from === 'mi') meters = v * 1609.34;
    if (from === 'in') meters = v / 39.3701;
    
    let result = meters;
    if (to === 'ft') result = meters * 3.28084;
    if (to === 'km') result = meters / 1000;
    if (to === 'mi') result = meters / 1609.34;
    if (to === 'in') result = meters * 39.3701;
    
    setRes(result.toFixed(2));
  }, [val, from, to]);

  return (
    <div className="h-full bg-gray-100 text-gray-800 p-6 flex flex-col items-center justify-center">
      <h2 className="text-2xl font-bold mb-8 text-gray-400 uppercase tracking-widest">Converter</h2>
      
      <div className="w-full max-w-xs space-y-4">
        <div className="bg-white p-4 rounded-2xl shadow-sm flex items-center gap-2">
          <input 
            type="number" 
            value={val} 
            onChange={e => setVal(e.target.value)} 
            placeholder="0"
            className="flex-1 text-3xl font-bold outline-none w-full" 
          />
          <select value={from} onChange={e => setFrom(e.target.value)} className="bg-gray-100 p-2 rounded-lg font-bold">
            <option value="m">m</option>
            <option value="ft">ft</option>
            <option value="km">km</option>
            <option value="mi">mi</option>
            <option value="in">in</option>
          </select>
        </div>

        <div className="text-center text-gray-400">
          <RefreshCw className="mx-auto" />
        </div>

        <div className="bg-white p-4 rounded-2xl shadow-sm flex items-center gap-2">
          <div className="flex-1 text-3xl font-bold text-gray-500 overflow-hidden">{res}</div>
          <select value={to} onChange={e => setTo(e.target.value)} className="bg-gray-100 p-2 rounded-lg font-bold">
            <option value="m">m</option>
            <option value="ft">ft</option>
            <option value="km">km</option>
            <option value="mi">mi</option>
            <option value="in">in</option>
          </select>
        </div>
      </div>
    </div>
  );
};

// --- Zen/Breathing ---
export const ZenApp: React.FC<SimpleAppProps> = () => {
  const [phase, setPhase] = useState('Inhale');
  
  useEffect(() => {
    const interval = setInterval(() => {
      setPhase(p => p === 'Inhale' ? 'Hold' : p === 'Hold' ? 'Exhale' : 'Inhale');
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-full bg-gradient-to-br from-teal-400 to-blue-600 flex items-center justify-center text-white relative overflow-hidden">
      <div className={`absolute w-64 h-64 bg-white/20 rounded-full blur-3xl transition-all duration-[4000ms] ease-in-out ${phase === 'Inhale' ? 'scale-150 opacity-80' : phase === 'Exhale' ? 'scale-50 opacity-20' : 'scale-100 opacity-50'}`} />
      <div className="z-10 text-center">
        <h1 className="text-5xl font-thin tracking-wider mb-4 transition-all duration-1000">{phase}</h1>
        <p className="text-white/70 font-light">Focus on your breath</p>
      </div>
    </div>
  );
};

// --- AI Quote Generator ---
export const QuoteApp: React.FC<SimpleAppProps> = () => {
  const [quote, setQuote] = useState('Tap for wisdom...');
  const [loading, setLoading] = useState(false);

  const getQuote = async () => {
    setLoading(true);
    try {
      const ai = createGeminiClient();
      const res = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: "Give me a short, profound, and unique philosophical quote.",
      });
      setQuote(res.text || "Silence is golden.");
    } catch (e) {
      setQuote("Could not connect to the cosmos.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full bg-slate-900 text-white p-8 flex flex-col items-center justify-center text-center cursor-pointer" onClick={getQuote}>
       <p className="text-2xl font-serif italic leading-relaxed mb-8">"{quote}"</p>
       <button 
         disabled={loading}
         className="px-6 py-2 rounded-full border border-white/20 hover:bg-white/10 transition-colors text-sm uppercase tracking-widest"
       >
         {loading ? 'Thinking...' : 'New Quote'}
       </button>
    </div>
  );
};

// --- Joke App ---
export const JokeApp: React.FC<SimpleAppProps> = () => {
    const [joke, setJoke] = useState('Tap for a laugh...');
    const [loading, setLoading] = useState(false);
  
    const getJoke = async () => {
      setLoading(true);
      try {
        const ai = createGeminiClient();
        const res = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: "Tell me a short, funny, clean dad joke.",
        });
        setJoke(res.text || "Why did the chicken cross the road?");
      } catch (e) {
        setJoke("The comedian is on break.");
      } finally {
        setLoading(false);
      }
    };
  
    return (
      <div className="h-full bg-gradient-to-tr from-orange-400 to-pink-500 text-white p-8 flex flex-col items-center justify-center text-center cursor-pointer" onClick={getJoke}>
         <span className="text-6xl mb-6">😂</span>
         <p className="text-xl font-bold leading-relaxed mb-8">{joke}</p>
         <button 
           disabled={loading}
           className="px-6 py-2 rounded-full bg-white text-orange-500 font-bold hover:bg-orange-50 transition-colors"
         >
           {loading ? 'Loading...' : 'Tell Another'}
         </button>
      </div>
    );
};
