import React, { useState } from 'react';
import { Download, Check, Star, X, Loader2, CreditCard, Search } from 'lucide-react';
import { AppDefinition } from '../../types';

interface AppStoreProps {
  availableApps: AppDefinition[];
  installedAppIds: string[];
  onInstall: (appId: string) => void;
  onClose: () => void;
}

const AppStore: React.FC<AppStoreProps> = ({ availableApps, installedAppIds, onInstall, onClose }) => {
  const featured = availableApps.find(a => a.id === 'live');
  const [selectedApp, setSelectedApp] = useState<AppDefinition | null>(null);
  const [purchaseStep, setPurchaseStep] = useState<'idle' | 'processing' | 'success'>('idle');
  const [searchQuery, setSearchQuery] = useState('');

  // Installation State
  const [installingAppId, setInstallingAppId] = useState<string | null>(null);
  const [installProgress, setInstallProgress] = useState(0);
  const [installStatus, setInstallStatus] = useState<'idle' | 'installing' | 'completed'>('idle');

  const initiateInstall = (app: AppDefinition) => {
      setInstallingAppId(app.id);
      setInstallProgress(0);
      setInstallStatus('installing');
      
      const interval = setInterval(() => {
          setInstallProgress(prev => {
              if (prev >= 100) {
                  clearInterval(interval);
                  setInstallStatus('completed');
                  setTimeout(() => {
                      onInstall(app.id);
                      setInstallingAppId(null);
                      setInstallStatus('idle');
                      setInstallProgress(0);
                  }, 1500); 
                  return 100;
              }
              return prev + 5; // Speed of install
          });
      }, 40);
  };

  const handleAppClick = (e: React.MouseEvent, app: AppDefinition) => {
    e.stopPropagation();
    if (installedAppIds.includes(app.id)) return;
    
    // Prevent multiple installs at once
    if (installingAppId) return;

    if (app.price === 'Free') {
        initiateInstall(app);
    } else {
        setSelectedApp(app);
        setPurchaseStep('idle');
    }
  };

  const confirmPurchase = async () => {
    setPurchaseStep('processing');
    await new Promise(resolve => setTimeout(resolve, 2000));
    setPurchaseStep('success');
    
    setTimeout(() => {
        const appToInstall = selectedApp;
        setSelectedApp(null);
        setPurchaseStep('idle');
        if (appToInstall) {
            initiateInstall(appToInstall);
        }
    }, 1500);
  };

  const closePaymentModal = () => {
      if (purchaseStep === 'processing') return;
      setSelectedApp(null);
      setPurchaseStep('idle');
  };

  const renderActionButton = (app: AppDefinition, variant: 'list' | 'hero' = 'list') => {
      const isInstalled = installedAppIds.includes(app.id);
      const isInstalling = installingAppId === app.id;
      
      if (isInstalling) {
          if (installStatus === 'completed') {
              return (
                 <div className={`${variant === 'hero' ? 'bg-white text-green-600 px-8 py-3' : 'bg-transparent text-green-600 px-2'} rounded-full font-bold text-sm flex items-center justify-center gap-1 transition-all`}>
                     <Check size={18} strokeWidth={3} />
                     {variant === 'hero' && <span>Installed</span>}
                 </div>
              );
          }
          return (
             <div className={`flex items-center justify-center font-bold text-blue-600 ${variant === 'hero' ? 'bg-white/90 w-32 h-12 rounded-full' : 'w-[70px] h-[28px]'}`}>
                 {variant === 'list' ? (
                     <div className="w-5 h-5 relative">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 24 24">
                           <circle className="text-gray-200" strokeWidth="3" stroke="currentColor" fill="transparent" r="10" cx="12" cy="12" />
                           <circle className="text-blue-600 transition-all duration-75 ease-linear" strokeWidth="3" strokeDasharray={62.8} strokeDashoffset={62.8 - (62.8 * installProgress) / 100} strokeLinecap="round" stroke="currentColor" fill="transparent" r="10" cx="12" cy="12" />
                        </svg>
                     </div>
                 ) : (
                     <div className="flex items-center gap-2 text-sm text-gray-800">
                         <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
                         <span>{Math.round(installProgress)}%</span>
                     </div>
                 )}
             </div>
          );
      }

      if (isInstalled) {
          return (
             <button className={`${variant === 'hero' ? 'bg-white text-blue-600 px-8 py-3' : 'bg-gray-100 text-gray-400 px-5 py-1.5'} rounded-full font-bold text-sm cursor-default transition-all uppercase`}>
                 OPEN
             </button>
          );
      }
      
      return (
         <button 
           onClick={(e) => handleAppClick(e, app)}
           className={`${variant === 'hero' ? 'bg-white/20 backdrop-blur-md border border-white/30 text-white hover:bg-white hover:text-black py-3 px-8' : 'bg-gray-100 text-blue-600 hover:bg-blue-100 px-5 py-1.5 min-w-[70px]'} rounded-full font-bold text-sm transition-all uppercase`}
         >
           {app.price === 'Free' ? 'GET' : app.price}
         </button>
      );
  };

  const renderAppRow = (app: AppDefinition) => {
    return (
        <div key={app.id} className="flex items-center gap-4 cursor-pointer group" onClick={(e) => handleAppClick(e, app)}>
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-md text-2xl ${app.color} group-active:scale-95 transition-transform`}>
            {app.icon.length < 3 ? app.icon : app.name[0]}
        </div>
        <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-gray-900 truncate">{app.name}</h4>
            <p className="text-sm text-gray-500 truncate">{app.description}</p>
            <div className="flex items-center gap-1 mt-1">
            {[1,2,3,4,5].map(i => <Star key={i} size={10} className="text-gray-300 fill-gray-300" />)}
            <span className="text-xs text-gray-400 ml-1">99+</span>
            </div>
        </div>
        {renderActionButton(app, 'list')}
        </div>
    );
  };

  // Search logic
  const searchResults = searchQuery 
    ? availableApps.filter(app => 
        app.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        app.description.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  return (
    <div className="h-full bg-white overflow-y-auto pb-20 relative">
      {/* Header */}
      <div className="px-6 pt-24 pb-4 bg-white/90 backdrop-blur-xl sticky top-0 z-20 border-b border-gray-100 shadow-sm">
        <div className="flex justify-between items-end mb-4">
            <h1 className="text-3xl font-bold tracking-tight">{searchQuery ? 'Search' : 'Today'}</h1>
            <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden">
            <img src="https://picsum.photos/100" alt="Profile" className="w-full h-full object-cover" />
            </div>
        </div>
        <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors" size={18} />
            <input 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Games, Apps, Stories"
                className="w-full bg-gray-100 rounded-xl py-2.5 pl-10 pr-8 outline-none text-gray-900 placeholder:text-gray-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
            {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                   <div className="bg-gray-300 rounded-full p-0.5"><X size={12} className="text-white" /></div>
                </button>
            )}
        </div>
      </div>

      <div className="p-5 space-y-8 min-h-[50vh]">
        
        {searchQuery ? (
             <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-200">
                {searchResults.length > 0 ? (
                    searchResults.map(app => renderAppRow(app))
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                        <Search size={48} className="mb-4 opacity-20" />
                        <p>No results for "{searchQuery}"</p>
                    </div>
                )}
             </div>
        ) : (
            <>
                {/* Featured Hero */}
                {featured && (
                <div className="relative h-96 w-full rounded-[2rem] overflow-hidden shadow-2xl group cursor-pointer" onClick={(e) => handleAppClick(e, featured)}>
                    <img src="https://picsum.photos/800/600" className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt="Featured" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-8 flex flex-col justify-end text-white">
                        <span className="uppercase text-xs font-bold tracking-widest text-blue-300 mb-2">Editor's Choice</span>
                        <h2 className="text-4xl font-bold mb-2">{featured.name}</h2>
                        <p className="text-gray-300 mb-6 line-clamp-2">{featured.description}</p>
                        {renderActionButton(featured, 'hero')}
                    </div>
                </div>
                )}

                {/* Categories */}
                {['Productivity', 'Utilities', 'AI', 'Entertainment'].map(category => {
                const categoryApps = availableApps.filter(a => a.category === category && a.id !== featured?.id);
                if (categoryApps.length === 0) return null;
                
                return (
                    <div key={category}>
                    <div className="flex justify-between items-center mb-4 px-1">
                        <h3 className="text-xl font-bold text-gray-900">{category}</h3>
                        <span className="text-blue-500 text-sm font-medium">See All</span>
                    </div>
                    <div className="space-y-6">
                        {categoryApps.map(app => renderAppRow(app))}
                    </div>
                    <div className="h-px bg-gray-100 w-full my-6" />
                    </div>
                );
                })}
            </>
        )}
      </div>

      {/* Payment Sheet / Modal */}
      {selectedApp && (
        <div className="absolute inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center animate-in fade-in duration-200">
           {/* Dismiss Overlay */}
           <div className="absolute inset-0" onClick={closePaymentModal}></div>

           <div className="bg-white w-full max-w-sm m-4 rounded-[2rem] p-6 shadow-2xl animate-in slide-in-from-bottom-10 zoom-in-95 duration-300 relative z-10">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-lg">App Store</h3>
                    <button onClick={closePaymentModal} className="bg-gray-100 p-2 rounded-full hover:bg-gray-200 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="flex gap-4 mb-6">
                     <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-md text-2xl ${selectedApp.color}`}>
                          {selectedApp.icon.length < 3 ? selectedApp.icon : selectedApp.name[0]}
                     </div>
                     <div>
                         <h4 className="font-bold text-xl leading-tight mb-1">{selectedApp.name}</h4>
                         <p className="text-gray-500 text-sm mb-1">{selectedApp.description}</p>
                         <span className="text-xs font-medium px-2 py-0.5 bg-gray-100 rounded text-gray-600">{selectedApp.category}</span>
                     </div>
                </div>
                
                <div className="border-t border-b border-gray-100 py-4 mb-6 space-y-3">
                     <div className="flex justify-between text-sm">
                         <span className="text-gray-500">Price</span>
                         <span className="font-bold text-lg">{selectedApp.price}</span>
                     </div>
                     <div className="flex justify-between text-sm items-center">
                         <span className="text-gray-500">Account</span>
                         <div className="flex items-center gap-2">
                             <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-[10px] text-white font-bold">D</div>
                             <span className="text-gray-900 font-medium">demo@user.com</span>
                         </div>
                     </div>
                </div>

                {purchaseStep === 'idle' && (
                     <button 
                        onClick={confirmPurchase}
                        className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-blue-700 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-200"
                     >
                        Double Click to Pay
                     </button>
                )}

                {purchaseStep === 'processing' && (
                    <button disabled className="w-full bg-gray-100 text-gray-500 py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 cursor-wait">
                        <Loader2 className="animate-spin" />
                        Processing...
                    </button>
                )}

                {purchaseStep === 'success' && (
                    <button disabled className="w-full bg-green-500 text-white py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 animate-in zoom-in duration-300 shadow-lg shadow-green-200">
                        <Check strokeWidth={3} />
                        Done
                    </button>
                )}
                
                {purchaseStep === 'idle' && (
                    <div className="mt-4 flex items-center justify-center gap-2 text-[10px] text-gray-400 uppercase tracking-wider">
                        <CreditCard size={14} />
                        <span>Simulated Payment Gateway</span>
                    </div>
                )}
            </div>
        </div>
      )}
    </div>
  );
};

export default AppStore;