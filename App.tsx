import React, { useState, useEffect } from 'react';
import { Wifi, Battery, Signal, Search, Mic, Home as HomeIcon, Brain, Calculator, FileText, CheckSquare, Clock, ArrowLeftRight, Paintbrush, Smile, MessageCircle, ChevronLeft, Home, Gamepad2, HeartPulse, Folder } from 'lucide-react';
import { AppDefinition, InstalledApp } from './types';

// Apps
import AppStore from './components/Apps/AppStore';
import GeminiChat from './components/Apps/GeminiChat';
import GeminiLive from './components/Apps/GeminiLive';
import FileManager from './components/Apps/FileManager';
import TetrisGame from './components/Apps/TetrisGame';
import { CalculatorApp, NotesApp, ConverterApp, ZenApp, QuoteApp, JokeApp } from './components/Apps/UtilityApps';

// --- Configuration ---
const ALL_APPS: AppDefinition[] = [
  // Pre-installed (The "10 useful apps at first")
  { id: 'store', name: 'App Store', icon: 'A', color: 'bg-blue-600', description: 'Get new apps', category: 'Utilities', price: 'Free', isPreInstalled: true },
  { id: 'chat', name: 'AI Chat', icon: '🤖', color: 'bg-gradient-to-tr from-indigo-500 to-purple-500', description: 'Ask anything', category: 'AI', price: 'Free', isPreInstalled: true },
  { id: 'live', name: 'Gemini Live', icon: '🎙️', color: 'bg-black', description: 'Talk to AI naturally', category: 'AI', price: 'Pro', isPreInstalled: true },
  { id: 'files', name: 'Files', icon: '📁', color: 'bg-blue-500', description: 'Manage files', category: 'Productivity', price: 'Free', isPreInstalled: true },
  { id: 'calc', name: 'Calculator', icon: '🧮', color: 'bg-gray-800', description: 'Simple math', category: 'Utilities', price: 'Free', isPreInstalled: true },
  { id: 'notes', name: 'Notes', icon: '📝', color: 'bg-yellow-400', description: 'Write it down', category: 'Productivity', price: 'Free', isPreInstalled: true },
  { id: 'converter', name: 'Converter', icon: '🔄', color: 'bg-green-500', description: 'Units & Measures', category: 'Utilities', price: 'Free', isPreInstalled: true },
  { id: 'zen', name: 'Zen', icon: '🧘', color: 'bg-teal-400', description: 'Breathe & Focus', category: 'Productivity', price: 'Free', isPreInstalled: true },
  { id: 'quotes', name: 'Daily Quote', icon: '📜', color: 'bg-slate-700', description: 'Daily Wisdom', category: 'Entertainment', price: 'Free', isPreInstalled: true },
  { id: 'jokes', name: 'Jokes', icon: '😂', color: 'bg-orange-400', description: 'Have a laugh', category: 'Entertainment', price: 'Free', isPreInstalled: true },
  { id: 'todo', name: 'Reminders', icon: '✅', color: 'bg-white text-gray-800 border', description: 'Stay organized', category: 'Productivity', price: 'Free', isPreInstalled: true },
  
  // Purchasable Apps
  { id: 'game', name: 'Retro Game', icon: '👾', color: 'bg-purple-600', description: 'Classic fun', category: 'Entertainment', price: '$0.99', isPreInstalled: false },
  { id: 'health', name: 'Health', icon: '❤️', color: 'bg-red-500', description: 'Track vitals', category: 'Productivity', price: 'Free', isPreInstalled: false },
];

const PRE_INSTALLED_IDS = ALL_APPS.filter(a => a.isPreInstalled).map(a => a.id);

function App() {
  const [installedIds, setInstalledIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('aos-installed');
    return saved ? JSON.parse(saved) : PRE_INSTALLED_IDS;
  });

  const [activeAppId, setActiveAppId] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    localStorage.setItem('aos-installed', JSON.stringify(installedIds));
  }, [installedIds]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const installApp = (id: string) => {
    if (!installedIds.includes(id)) {
      setInstalledIds([...installedIds, id]);
    }
  };

  const openApp = (id: string) => {
    setActiveAppId(id);
    setIsClosing(false);
  };

  const closeApp = () => {
    setIsClosing(true);
    setTimeout(() => {
      setActiveAppId(null);
      setIsClosing(false);
    }, 300); // Match transition duration
  };

  const renderAppContent = (id: string) => {
    switch (id) {
      case 'store': return <AppStore availableApps={ALL_APPS} installedAppIds={installedIds} onInstall={installApp} onClose={closeApp} />;
      case 'chat': return <GeminiChat onClose={closeApp} />;
      case 'live': return <GeminiLive onClose={closeApp} />;
      case 'files': return <FileManager onClose={closeApp} />;
      case 'game': return <TetrisGame onClose={closeApp} />;
      case 'calc': return <CalculatorApp onClose={closeApp} />;
      case 'notes': return <NotesApp onClose={closeApp} />;
      case 'converter': return <ConverterApp onClose={closeApp} />;
      case 'zen': return <ZenApp onClose={closeApp} />;
      case 'quotes': return <QuoteApp onClose={closeApp} />;
      case 'jokes': return <JokeApp onClose={closeApp} />;
      default: return (
        <div className="h-full flex items-center justify-center bg-gray-50 text-gray-400 flex-col">
          <div className="text-6xl mb-4">🚧</div>
          <p>Under Construction</p>
        </div>
      );
    }
  };

  const installedApps = ALL_APPS.filter(app => installedIds.includes(app.id));

  // --- UI Components ---
  
  return (
    <div className="w-full h-screen bg-black flex items-center justify-center">
      {/* Phone Frame (Only visible on large screens) */}
      <div className="relative w-full h-full md:w-[390px] md:h-[844px] md:rounded-[3rem] bg-black overflow-hidden shadow-2xl md:border-[8px] md:border-gray-900 ring-1 ring-gray-800">
        
        {/* Dynamic Island / Notch */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[120px] h-[35px] bg-black rounded-b-3xl z-50 md:block hidden"></div>

        {/* Status Bar */}
        <div className="absolute top-0 w-full px-6 pt-3 pb-2 flex justify-between items-center text-white text-sm font-medium z-40 select-none pointer-events-none">
          <span>{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          <div className="flex items-center gap-2">
            <Signal size={16} />
            <Wifi size={16} />
            <Battery size={20} />
          </div>
        </div>

        {/* Wallpaper */}
        <div 
          className="absolute inset-0 bg-cover bg-center z-0 transition-transform duration-500"
          style={{ 
            backgroundImage: 'url("https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop")',
            transform: activeAppId ? 'scale(0.95) brightness(0.5)' : 'scale(1)'
          }} 
        />

        {/* Home Screen */}
        <div className={`relative z-10 h-full w-full flex flex-col pt-16 pb-8 transition-opacity duration-300 ${activeAppId ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
          
          {/* App Grid */}
          <div className="flex-1 grid grid-cols-4 gap-x-4 gap-y-8 content-start px-6">
            {installedApps.map(app => (
              <div key={app.id} className="flex flex-col items-center gap-2 group cursor-pointer" onClick={() => openApp(app.id)}>
                <div className={`w-[60px] h-[60px] rounded-[18px] ${app.color} flex items-center justify-center text-3xl text-white shadow-lg ios-icon-shadow group-active:scale-90 transition-transform duration-200`}>
                  {app.icon.length < 3 ? app.icon : (app.id === 'store' ? 'A' : app.name[0])}
                </div>
                <span className="text-[11px] text-white font-medium tracking-tight drop-shadow-md text-center leading-3">{app.name}</span>
              </div>
            ))}
          </div>

          {/* Dock */}
          <div className="mx-4 mb-2 p-4 bg-white/20 backdrop-blur-2xl rounded-[2.5rem] flex justify-around items-center">
             <div className="w-[55px] h-[55px] bg-green-500 rounded-[16px] flex items-center justify-center text-white shadow-lg cursor-pointer active:scale-90 transition-transform" onClick={() => openApp('chat')}>
               <MessageCircle fill="white" size={28} />
             </div>
             <div className="w-[55px] h-[55px] bg-blue-500 rounded-[16px] flex items-center justify-center text-white shadow-lg cursor-pointer active:scale-90 transition-transform" onClick={() => window.open('https://google.com', '_blank')}>
               <div className="text-2xl">🌐</div>
             </div>
             <div className="w-[55px] h-[55px] bg-gray-500 rounded-[16px] flex items-center justify-center text-white shadow-lg cursor-pointer active:scale-90 transition-transform" onClick={() => openApp('files')}>
               <Folder fill="white" size={28} />
             </div>
             <div className="w-[55px] h-[55px] bg-red-500 rounded-[16px] flex items-center justify-center text-white shadow-lg cursor-pointer active:scale-90 transition-transform" onClick={() => openApp('live')}>
               <Mic fill="white" size={28} />
             </div>
          </div>
        </div>

        {/* Active App Window */}
        {activeAppId && (
          <div 
             className={`absolute inset-0 z-30 bg-white transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${isClosing ? 'scale-90 opacity-0 rounded-[3rem]' : 'scale-100 opacity-100 rounded-none'}`}
          >
             {/* Navigation Overlay (Back & Home Buttons) */}
             <div className="absolute top-12 left-5 z-50 flex gap-2">
                <button onClick={closeApp} className="w-10 h-10 bg-white/60 backdrop-blur-lg rounded-full shadow-md border border-white/20 flex items-center justify-center hover:bg-white/80 active:scale-95 transition-all group">
                   <ChevronLeft size={22} className="text-gray-900 group-hover:text-black" />
                </button>
             </div>
             <div className="absolute top-12 right-5 z-50 flex gap-2">
                <button onClick={closeApp} className="w-10 h-10 bg-white/60 backdrop-blur-lg rounded-full shadow-md border border-white/20 flex items-center justify-center hover:bg-white/80 active:scale-95 transition-all group">
                   <Home size={20} className="text-gray-900 group-hover:text-black" />
                </button>
             </div>

             {/* Simple Swipe Indicator at bottom */}
             <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-32 h-1.5 bg-black/20 rounded-full z-50 cursor-pointer hover:bg-black/40 transition-colors" onClick={closeApp}></div>
             
             {/* App Content */}
             <div className="h-full w-full pt-[0px]">
               {renderAppContent(activeAppId)}
             </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default App;
