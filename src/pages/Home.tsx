import React from 'react';
import { Shield, MapPin, MessageSquare, Compass, Award, Calendar } from 'lucide-react';
import type { Encounter } from '../types/types';

interface HomeProps {
  encounters: Encounter[];
  onNavigate: (page: string, params?: any) => void;
  onSelectCountry: (country: string) => void;
}

export const Home: React.FC<HomeProps> = ({ encounters, onNavigate, onSelectCountry }) => {
  const activeEncounters = encounters.filter(e => e.status === 'active');
  const finishedEncounters = encounters.filter(e => e.status === 'completed');

  const countries = [
    { name: 'Sudamérica', flag: '🌎', code: 'ALL', count: activeEncounters.length },
    { name: 'Argentina', flag: '🇦🇷', code: 'Argentina', count: activeEncounters.filter(e => e.country === 'Argentina').length },
    { name: 'Brasil', flag: '🇧🇷', code: 'Brasil', count: activeEncounters.filter(e => e.country === 'Brasil').length },
    { name: 'Chile', flag: '🇨🇱', code: 'Chile', count: activeEncounters.filter(e => e.country === 'Chile').length },
    { name: 'Colombia', flag: '🇨🇴', code: 'Colombia', count: activeEncounters.filter(e => e.country === 'Colombia').length },
    { name: 'Uruguay', flag: '🇺🇾', code: 'Uruguay', count: activeEncounters.filter(e => e.country === 'Uruguay').length }
  ];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <div className="relative rounded-3xl overflow-hidden h-[500px] border border-white border-opacity-5 flex items-center bg-black">
        {/* Background Image overlayed with dark gradient */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-40"
          style={{ backgroundImage: `url('https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=1600&auto=format&fit=crop&q=80')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent" />
        
        {/* Hero Content */}
        <div className="relative z-10 max-w-2xl ml-8 md:ml-16 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-harley-orange bg-opacity-20 border border-harley-orange border-opacity-40 text-harley-orange text-sm font-semibold tracking-wide">
            <Shield className="w-4 h-4" /> COMUNIDAD HARLERA DE SUDAMÉRICA
          </div>
          <h1 className="font-display text-5xl md:text-6xl font-extrabold tracking-tight leading-tight">
            RUGE EL MOTOR, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-harley-orange to-harley-orange-bright glow-text-orange">
              CONQUISTA LA RUTA
            </span>
          </h1>
          <p className="text-harley-silver text-lg leading-relaxed max-w-lg">
            La plataforma definitiva para motociclistas de Harley-Davidson en todo el continente. Encuentra rodadas legendarias, planifica tus viajes, califica encuentros y chatea con hermandad.
          </p>
          <div className="flex flex-wrap gap-4 pt-4">
            <button 
              onClick={() => onNavigate('encounters')}
              className="px-8 py-4 bg-gradient-to-r from-harley-orange to-harley-orange-bright hover:from-harley-orange-bright hover:to-harley-orange text-white font-bold rounded-xl shadow-glow-orange hover:shadow-glow-orange-lg hover:scale-105 transition-all duration-300 flex items-center gap-2 tracking-wide uppercase text-sm"
            >
              <Compass className="w-5 h-5" /> Explorar Encuentros
            </button>
            <button 
              onClick={() => onNavigate('dashboard')}
              className="px-8 py-4 bg-harley-dark-input hover:bg-harley-gray text-chrome font-bold rounded-xl border border-white border-opacity-10 hover:border-opacity-20 hover:scale-105 transition-all duration-300 flex items-center gap-2 tracking-wide uppercase text-sm"
            >
              <Award className="w-5 h-5" /> Mi Garage
            </button>
          </div>
        </div>
      </div>

      {/* Stats Board */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {[
          { icon: <Compass className="text-harley-orange w-8 h-8" />, title: '12,500 km', desc: 'Rutas recorridas' },
          { icon: <Calendar className="text-harley-orange w-8 h-8" />, title: `${activeEncounters.length} Activos`, desc: 'Encuentros en agenda' },
          { icon: <MessageSquare className="text-harley-orange w-8 h-8" />, title: '480+', desc: 'Conversaciones activas' },
          { icon: <Award className="text-harley-orange w-8 h-8" />, title: `${finishedEncounters.length} Conquistados`, desc: 'Encuentros históricos' },
        ].map((stat, i) => (
          <div key={i} className="glass-card p-6 rounded-2xl flex items-center gap-4 hover:scale-[1.02] transition-transform duration-300">
            <div className="p-3 bg-harley-orange bg-opacity-10 rounded-xl border border-harley-orange border-opacity-20">
              {stat.icon}
            </div>
            <div>
              <h3 className="font-display font-bold text-2xl text-white tracking-tight">{stat.title}</h3>
              <p className="text-harley-silver text-sm">{stat.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search by Country */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <h2 className="font-display text-3xl font-bold tracking-tight">Ruta Sudamericana</h2>
            <p className="text-harley-silver text-sm">Filtra encuentros instantáneamente haciendo clic en un país o explora la agenda completa.</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
          {countries.map((c) => (
            <button
              key={c.code}
              onClick={() => {
                onSelectCountry(c.code);
                onNavigate('encounters');
              }}
              className="glass-card group p-6 rounded-2xl text-center flex flex-col items-center gap-3 border border-white border-opacity-5 hover:border-harley-orange hover:border-opacity-40 transition-all duration-300"
            >
              <span className="text-4xl filter drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)] group-hover:scale-110 transition-transform duration-300">{c.flag}</span>
              <span className="font-semibold text-white text-sm tracking-wide">{c.name}</span>
              <span className="px-2 py-0.5 rounded-full bg-harley-dark-input text-xs font-semibold text-harley-orange">
                {c.count} {c.count === 1 ? 'evento' : 'eventos'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Featured encounters / Highlights */}
      <div className="grid md:grid-cols-2 gap-8">
        {/* Left Side: Next Epic Encounter */}
        <div className="space-y-6">
          <h2 className="font-display text-3xl font-bold tracking-tight">Encuentro Destacado</h2>
          {activeEncounters.length > 0 && (
            <div className="glass-card rounded-3xl overflow-hidden border border-white border-opacity-5 group flex flex-col h-[380px]">
              <div className="relative h-48 overflow-hidden">
                <img 
                  src={activeEncounters[0].flyer_url} 
                  alt={activeEncounters[0].title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-black bg-opacity-70 text-harley-orange font-bold text-xs flex items-center gap-1 border border-harley-orange border-opacity-30">
                  <MapPin className="w-3.5 h-3.5" /> {activeEncounters[0].country}
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <h3 className="font-display text-xl font-bold group-hover:text-harley-orange transition-colors duration-300">{activeEncounters[0].title}</h3>
                  <p className="text-harley-silver text-sm line-clamp-2">{activeEncounters[0].description}</p>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-white border-opacity-5">
                  <span className="text-xs text-harley-silver flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-harley-orange" /> {activeEncounters[0].start_date}
                  </span>
                  <button 
                    onClick={() => onNavigate('encounters', { selectId: activeEncounters[0].id })}
                    className="px-4 py-2 bg-harley-orange hover:bg-harley-orange-bright text-white font-bold text-xs rounded-lg uppercase tracking-wider transition-colors duration-300"
                  >
                    Detalles e Inscripción
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Why Join? (Motoshowcase and community features) */}
        <div className="space-y-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight">Hermandad de Carretera</h2>
            <p className="text-harley-silver text-sm mt-1">Únete a la red más exclusiva de riders en América del Sur.</p>
          </div>
          
          <div className="space-y-4">
            {[
              { icon: <MapPin className="w-5 h-5 text-harley-orange" />, title: 'Planifica y Comparte Rutas', desc: 'Marca las coordenadas de tus rodadas y recluta pilotos locales de forma segura.' },
              { icon: <MessageSquare className="w-5 h-5 text-harley-orange" />, title: 'Radio de Asfalto (Chat)', desc: 'Conéctate instantáneamente con organizadores u otros harleros para armar caravanas coordinadas.' },
              { icon: <Award className="w-5 h-5 text-harley-orange" />, title: 'Insignias y Logros', desc: 'Colecciona medallas digitales conquistando el cruce de Los Andes, la Patagonia o las costas brasileras.' },
            ].map((feat, i) => (
              <div key={i} className="flex gap-4 p-4 rounded-2xl hover:bg-white hover:bg-opacity-5 transition-colors duration-200">
                <div className="p-3 bg-harley-dark-input rounded-xl border border-white border-opacity-5 self-start">
                  {feat.icon}
                </div>
                <div>
                  <h4 className="font-semibold text-white tracking-wide">{feat.title}</h4>
                  <p className="text-harley-silver text-sm mt-0.5">{feat.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
export default Home;
