import React, { useState, useEffect } from 'react';
import { Compass, Calendar, MessageSquare, Award, Shield, ChevronDown, ChevronUp, User } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { dataService } from './services/dataService';
import type { Encounter } from './types/types';
import Home from './pages/Home';
import Encounters from './pages/Encounters';
import Dashboard from './pages/Dashboard';
import Chat from './pages/Chat';

// Inner component to access the AuthContext properly
const AppContent: React.FC = () => {
  const { user, loginAsMock } = useAuth();
  
  // Navigation & Parameter States
  const [currentPage, setCurrentPage] = useState<string>('home');
  const [routeParams, setRouteParams] = useState<any>({});
  const [selectedCountryFilter, setSelectedCountryFilter] = useState<string>('ALL');

  // Global Data
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [loading, setLoading] = useState(true);

  // Simulator bar open state
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(true);

  const fetchGlobalData = async () => {
    try {
      const list = await dataService.getEncounters();
      setEncounters(list);
    } catch (err) {
      console.error('Error fetching global encounters:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGlobalData();
  }, []);

  const handleNavigate = (page: string, params: any = {}) => {
    setCurrentPage(page);
    setRouteParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCountry = (country: string) => {
    setSelectedCountryFilter(country);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between">
      
      {/* 🚀 GLOWING HEADER / NAVIGATION */}
      <header className="sticky top-0 z-[1500] glass-panel border-b border-white border-opacity-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Logo / Title */}
          <button 
            onClick={() => handleNavigate('home')}
            className="flex items-center gap-2.5 focus:outline-none group text-left"
          >
            <div className="p-2 bg-gradient-to-r from-harley-orange to-harley-orange-bright rounded-xl shadow-glow-orange group-hover:scale-105 transition-transform duration-300">
              <Compass className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="font-display font-black text-lg tracking-wider text-white block group-hover:text-harley-orange transition-colors">
                HARLEROS
              </span>
              <span className="text-[9px] font-bold text-harley-orange tracking-widest block -mt-1 uppercase">
                Sudamérica Portal
              </span>
            </div>
          </button>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1.5 bg-black bg-opacity-40 p-1.5 rounded-xl border border-white border-opacity-5">
            {[
              { id: 'home', label: 'Inicio', icon: <Shield className="w-4 h-4" /> },
              { id: 'encounters', label: 'Agenda', icon: <Calendar className="w-4 h-4" /> },
              { id: 'chat', label: 'Mensajes', icon: <MessageSquare className="w-4 h-4" /> },
              { id: 'dashboard', label: 'Mi Garage', icon: <Award className="w-4 h-4" /> }
            ].map(link => {
              const isActive = currentPage === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => handleNavigate(link.id)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-300 ${
                    isActive 
                      ? 'bg-harley-orange text-white shadow-glow-orange' 
                      : 'text-harley-silver hover:text-white hover:bg-white hover:bg-opacity-5'
                  }`}
                >
                  {link.icon} {link.label}
                </button>
              );
            })}
          </nav>

          {/* Mobile Profile indicator */}
          <div className="flex items-center gap-3">
            {user ? (
              <button 
                onClick={() => handleNavigate('dashboard')}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-harley-dark-input hover:bg-harley-gray border border-white border-opacity-5 transition-colors text-left"
              >
                <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-harley-orange">
                  <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" />
                </div>
                <div className="hidden lg:block min-w-0">
                  <p className="text-[10px] font-bold text-white leading-none">@{user.username}</p>
                  <p className="text-[8px] font-semibold text-harley-orange mt-0.5 leading-none truncate max-w-[80px]">
                    {user.motorcycle_model.split(' ')[0]}
                  </p>
                </div>
              </button>
            ) : (
              <button
                onClick={() => handleNavigate('dashboard')}
                className="px-4 py-2 bg-harley-dark-input hover:bg-harley-gray text-chrome font-bold text-xs rounded-xl border border-white border-opacity-5 flex items-center gap-1.5 transition-colors uppercase tracking-wider"
              >
                <User className="w-4 h-4 text-harley-orange" /> Conectar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 🏁 MAIN CONTENT VIEWPORT */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="h-[60vh] flex flex-col items-center justify-center space-y-4">
            <Compass className="w-12 h-12 text-harley-orange animate-spin" />
            <p className="text-sm text-harley-silver font-semibold animate-pulse uppercase tracking-wider">Cargando Motores...</p>
          </div>
        ) : (
          <div className="animate-fade-in">
            {currentPage === 'home' && (
              <Home 
                encounters={encounters} 
                onNavigate={handleNavigate}
                onSelectCountry={handleSelectCountry}
              />
            )}
            {currentPage === 'encounters' && (
              <Encounters
                currentUser={user}
                encounters={encounters}
                onRefreshData={fetchGlobalData}
                selectedCountryFilter={selectedCountryFilter}
                setSelectedCountryFilter={setSelectedCountryFilter}
                onNavigate={handleNavigate}
                initialSelectedId={routeParams?.selectId}
              />
            )}
            {currentPage === 'dashboard' && (
              <Dashboard
                encounters={encounters}
                onNavigate={handleNavigate}
                onRefreshData={fetchGlobalData}
              />
            )}
            {currentPage === 'chat' && (
              <Chat 
                initialChatWithId={routeParams?.chatWith}
              />
            )}
          </div>
        )}
      </main>

      {/* 🛠️ COLLAPSIBLE PILOT SIMULATOR FLOATING BAR (FOR TESTING) */}
      <div className="fixed bottom-0 left-0 right-0 z-[2000] max-w-lg mx-auto bg-black bg-opacity-90 backdrop-blur-md border-t border-x border-harley-orange border-opacity-40 rounded-t-2xl shadow-2xl transition-all duration-300">
        
        {/* Toggle Button */}
        <button
          onClick={() => setIsSimulatorOpen(!isSimulatorOpen)}
          className="w-full py-1.5 flex items-center justify-center gap-1 text-[9px] font-bold text-harley-orange bg-harley-orange bg-opacity-10 border-b border-white border-opacity-5 hover:bg-opacity-20 uppercase tracking-widest rounded-t-2xl focus:outline-none"
        >
          {isSimulatorOpen ? (
            <>Ocultar Simulador <ChevronDown className="w-3.5 h-3.5" /></>
          ) : (
            <>🛠️ Simulador de Pilotos <ChevronUp className="w-3.5 h-3.5 animate-bounce" /></>
          )}
        </button>

        {/* Profiles list when open */}
        {isSimulatorOpen && (
          <div className="p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-white uppercase tracking-wider">Cambiar Piloto de Pruebas:</span>
              <span className="px-2 py-0.5 rounded bg-harley-orange bg-opacity-25 text-[8px] font-mono font-bold text-harley-orange uppercase">Active fallbacks</span>
            </div>
            
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'a1c0ee56-1dfb-412c-b828-9189f1347c7b', label: 'Rafa 🇦🇷', img: 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=50' },
                { id: 'b1c0ee56-1dfb-412c-b828-9189f1347c7c', label: 'Gabriela 🇧🇷', img: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=50' },
                { id: 'c1c0ee56-1dfb-412c-b828-9189f1347c7d', label: 'Chano 🇦🇷', img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=50' }
              ].map(p => {
                const isActive = user?.id === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      loginAsMock(p.id);
                      // Force reload history on active page if in chat/dashboard
                      if (currentPage === 'chat' || currentPage === 'dashboard') {
                        handleNavigate(currentPage);
                      }
                    }}
                    className={`p-1.5 rounded-xl border flex items-center justify-center gap-1.5 transition-all text-xs font-bold ${
                      isActive
                        ? 'bg-gradient-to-r from-harley-orange to-harley-orange-bright border-harley-orange text-white shadow-glow-orange scale-102'
                        : 'bg-harley-dark border-white border-opacity-5 hover:border-harley-orange/40 hover:bg-harley-dark-input text-harley-silver hover:text-white'
                    }`}
                  >
                    <img src={p.img} alt={p.label} className="w-5 h-5 rounded-full object-cover shrink-0 border border-white border-opacity-20" />
                    <span className="truncate">{p.label}</span>
                  </button>
                );
              })}
            </div>
            
            <p className="text-[8px] text-harley-silver text-center">
              Cambia de piloto para simular inscripciones a encuentros, dejar reseñas y chatear entre cuentas.
            </p>
          </div>
        )}
      </div>

      {/* 🏍️ PREMIUM MATTE FOOTER */}
      <footer className="bg-black border-t border-white border-opacity-5 py-8 mt-12 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-harley-orange" />
            <span className="font-display font-extrabold text-sm tracking-wider text-white">
              HARLEROS DE SUDAMÉRICA
            </span>
            <span className="text-[10px] text-harley-silver">© {new Date().getFullYear()}</span>
          </div>
          
          <div className="flex gap-6 text-xs text-harley-silver">
            <button onClick={() => handleNavigate('home')} className="hover:text-white transition-colors">Inicio</button>
            <button onClick={() => handleNavigate('encounters')} className="hover:text-white transition-colors">Agenda</button>
            <button onClick={() => handleNavigate('chat')} className="hover:text-white transition-colors">Mensajes</button>
            <button onClick={() => handleNavigate('dashboard')} className="hover:text-white transition-colors">Mi Garage</button>
          </div>

          <div className="text-[10px] text-harley-silver border border-white border-opacity-5 px-3 py-1 rounded bg-harley-dark-card font-mono uppercase">
            Libertad en Dos Ruedas
          </div>
        </div>
      </footer>

    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};
export default App;
