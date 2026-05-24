import React, { useState } from 'react';
import type { Encounter } from '../types/types';
import { Award, ShieldCheck, Compass, Edit3, Save, LogOut, CheckCircle, Calendar, Wrench, Mail, Lock, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface DashboardProps {
  encounters: Encounter[];
  onNavigate: (page: string, params?: any) => void;
  onRefreshData: () => Promise<void>;
}

export const Dashboard: React.FC<DashboardProps> = ({ encounters, onNavigate, onRefreshData }) => {
  const { user, loginAsMock, login, register, logout, updateUserProfile } = useAuth();
  
  // Tab control
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past' | 'edit'>('upcoming');

  // Real Auth state controls
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [showMockSelector, setShowMockSelector] = useState<boolean>(false);
  
  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // Register fields
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regBikeModel, setRegBikeModel] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regCountry, setRegCountry] = useState('Argentina');

  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Form states (Profile editor)
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [motorcycleModel, setMotorcycleModel] = useState(user?.motorcycle_model || '');
  const [city, setCity] = useState(user?.city || '');
  const [country, setCountry] = useState(user?.country || 'Argentina');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');

  // Premium feature: modifications sheet
  const [exhaust, setExhaust] = useState(user?.exhaust || '');
  const [handlebars, setHandlebars] = useState(user?.handlebars || '');
  const [seats, setSeats] = useState(user?.seats || '');
  const [tires, setTires] = useState(user?.tires || '');
  
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Sync state if user changes
  React.useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setUsername(user.username);
      setMotorcycleModel(user.motorcycle_model);
      setCity(user.city);
      setCountry(user.country);
      setBio(user.bio || '');
      setAvatarUrl(user.avatar_url || '');
      setExhaust(user.exhaust || '');
      setHandlebars(user.handlebars || '');
      setSeats(user.seats || '');
      setTires(user.tires || '');
    }
  }, [user]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      setAuthError('Por favor, completa todos los campos.');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    try {
      await login(loginEmail, loginPassword);
      await onRefreshData();
    } catch (err: any) {
      setAuthError(err.message || 'Error al iniciar sesión. Revisa tus credenciales.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regEmail || !regPassword || !regUsername || !regFullName || !regBikeModel || !regCity) {
      setAuthError('Por favor, completa todos los campos obligatorios.');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    try {
      await register(regEmail, regPassword, regUsername, regFullName, {
        motorcycle_model: regBikeModel,
        city: regCity,
        country: regCountry,
        bio: '¡Nuevo harlero en la carretera!'
      });
      await onRefreshData();
    } catch (err: any) {
      setAuthError(err.message || 'Error al registrar usuario. Revisa tus datos.');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-12 bg-harley-dark-card border border-white border-opacity-5 p-8 rounded-3xl space-y-6 shadow-2xl relative overflow-hidden backdrop-blur-md">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-harley-orange to-harley-orange-bright"></div>
        
        {/* Toggle buttons between tab modes */}
        {!showMockSelector ? (
          <>
            <div className="flex justify-center mb-6">
              <div className="p-1 bg-harley-dark rounded-xl border border-white border-opacity-5 flex gap-1 w-full">
                <button
                  onClick={() => { setAuthMode('login'); setAuthError(''); }}
                  className={`w-1/2 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-harley-orange text-white shadow-glow-orange'
                      : 'text-harley-silver hover:text-white hover:bg-harley-dark-input'
                  }`}
                >
                  Ingresar
                </button>
                <button
                  onClick={() => { setAuthMode('register'); setAuthError(''); }}
                  className={`w-1/2 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-harley-orange text-white shadow-glow-orange'
                      : 'text-harley-silver hover:text-white hover:bg-harley-dark-input'
                  }`}
                >
                  Registrarse
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="text-center">
                <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                  {authMode === 'login' ? 'Mi Garage Harlero' : 'Sumate a la Hermandad'}
                </h2>
                <p className="text-harley-silver text-xs mt-1">
                  {authMode === 'login' 
                    ? 'Iniciá sesión para ver tus encuentros, caravanas y chatear.' 
                    : 'Crea tu Rider Card oficial y empezá a recorrer Sudamérica.'
                  }
                </p>
              </div>

              {authError && (
                <div className="p-3 bg-red-950/40 border border-red-500/30 rounded-xl text-red-400 text-xs font-bold text-center">
                  ⚠️ {authError}
                </div>
              )}

              {authMode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4 text-left">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-harley-silver uppercase tracking-wider">Correo Electrónico</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-harley-silver" />
                      <input
                        type="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="ejemplo@correo.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange focus:outline-none rounded-xl text-xs text-white placeholder-harley-silver transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-harley-silver uppercase tracking-wider">Contraseña</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-harley-silver" />
                      <input
                        type="password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-4 py-2.5 bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange focus:outline-none rounded-xl text-xs text-white placeholder-harley-silver transition-all"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 mt-2 rounded-xl bg-gradient-to-r from-harley-orange to-harley-orange-bright text-white font-bold text-xs uppercase tracking-wider shadow-glow-orange hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {authLoading ? 'Ingresando...' : 'Iniciar Sesión'} 🏍️💨
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-left max-h-[360px] overflow-y-auto pr-1">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-harley-silver uppercase tracking-wider">Correo Electrónico *</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-harley-silver" />
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="tu@correo.com"
                        className="w-full pl-9 pr-4 py-2 bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange focus:outline-none rounded-xl text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-harley-silver uppercase tracking-wider">Contraseña *</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-harley-silver" />
                      <input
                        type="password"
                        required
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className="w-full pl-9 pr-4 py-2 bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange focus:outline-none rounded-xl text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-harley-silver uppercase tracking-wider">Apodo Harlero *</label>
                      <div className="relative">
                        <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-harley-silver" />
                        <input
                          type="text"
                          required
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          placeholder="ej. Rider_Mza"
                          className="w-full pl-9 pr-3 py-2 bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange focus:outline-none rounded-xl text-xs text-white"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-harley-silver uppercase tracking-wider">Nombre Completo *</label>
                      <input
                        type="text"
                        required
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="ej. Juan Pérez"
                        className="w-full px-3 py-2 bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange focus:outline-none rounded-xl text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-harley-silver uppercase tracking-wider">Modelo de tu Harley *</label>
                    <input
                      type="text"
                      required
                      value={regBikeModel}
                      onChange={(e) => setRegBikeModel(e.target.value)}
                      placeholder="ej. Fat Boy 114 (2022)"
                      className="w-full px-3 py-2 bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange focus:outline-none rounded-xl text-xs text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-harley-silver uppercase tracking-wider">Ciudad *</label>
                      <input
                        type="text"
                        required
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                        placeholder="ej. Mendoza"
                        className="w-full px-3 py-2 bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange focus:outline-none rounded-xl text-xs text-white"
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-harley-silver uppercase tracking-wider">País *</label>
                      <select
                        value={regCountry}
                        onChange={(e) => setRegCountry(e.target.value)}
                        className="w-full px-3 py-2 bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange focus:outline-none rounded-xl text-xs text-white shrink-0"
                      >
                        {['Argentina', 'Brasil', 'Chile', 'Colombia', 'Uruguay', 'Paraguay', 'Perú', 'Ecuador', 'Bolivia'].map(c => (
                          <option key={c} value={c} className="bg-harley-dark-card text-white">{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-2.5 mt-2 rounded-xl bg-gradient-to-r from-harley-orange to-harley-orange-bright text-white font-bold text-xs uppercase tracking-wider shadow-glow-orange hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {authLoading ? 'Creando Cuenta...' : 'Registrar Mi Harley'} 🏍️🔥
                  </button>
                </form>
              )}
            </div>
            
            <div className="pt-4 border-t border-white border-opacity-5 text-center">
              <button
                onClick={() => setShowMockSelector(true)}
                className="text-[10px] text-harley-orange hover:text-harley-orange-bright font-bold uppercase tracking-wider underline cursor-pointer"
              >
                ⚡ Usar Piloto de Pruebas (Ingreso Rápido)
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-5">
            <div className="text-center space-y-1.5">
              <h3 className="font-display text-lg font-bold text-white">Pilotos de Prueba</h3>
              <p className="text-harley-silver text-xs">Elegí una cuenta pre-configurada para testear el chat, caravanas y alertas en vivo de inmediato.</p>
            </div>

            <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
              {[
                { id: 'a1c0ee56-1dfb-412c-b828-9189f1347c7b', name: 'Rafael Rossi (Rafa_883)', desc: 'Sportster Iron 883 • Mendoza 🇦🇷', img: 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=50' },
                { id: 'b1c0ee56-1dfb-412c-b828-9189f1347c7c', name: 'Gabriela Silva (Gabriela_RoadKing)', desc: 'Road King • São Paulo 🇧🇷', img: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150' },
                { id: 'c1c0ee56-1dfb-412c-b828-9189f1347c7d', name: 'Sebastián Méndez (Chano_FatBoy)', desc: 'Fat Boy 114 • Bariloche 🇦🇷', img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150' }
              ].map(p => (
                <button
                  key={p.id}
                  onClick={() => { loginAsMock(p.id); setShowMockSelector(false); }}
                  className="w-full p-3 rounded-xl bg-harley-dark hover:bg-harley-dark-input border border-white border-opacity-5 hover:border-harley-orange hover:border-opacity-35 transition-all flex items-center gap-3 text-left cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-white border-opacity-10">
                    <img src={p.img} alt={p.name} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <h4 className="text-[11px] font-bold text-white">{p.name}</h4>
                    <p className="text-[9px] text-harley-silver">{p.desc}</p>
                  </div>
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-white border-opacity-5 text-center">
              <button
                onClick={() => setShowMockSelector(false)}
                className="text-[9px] text-harley-silver hover:text-white uppercase tracking-wider underline cursor-pointer"
              >
                Volver al Formulario de Ingreso
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Get user registrations and map to actual encounters
  const mockRegistrations = JSON.parse(localStorage.getItem('harley_registrations') || '[]');
  const userRegIds = mockRegistrations
    .filter((r: any) => r.user_id === user.id && r.status === 'registered')
    .map((r: any) => r.encounter_id);

  const userAttendedIds = mockRegistrations
    .filter((r: any) => r.user_id === user.id && r.status === 'attended')
    .map((r: any) => r.encounter_id);

  const upcomingEncounters = encounters.filter(e => e.status === 'active' && userRegIds.includes(e.id));
  const pastEncounters = encounters.filter(e => e.status === 'completed' && userAttendedIds.includes(e.id));

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !fullName.trim() || !motorcycleModel.trim() || !city.trim()) {
      alert('Por favor, completa todos los campos requeridos.');
      return;
    }

    setSaving(true);
    setSuccessMsg('');
    try {
      await updateUserProfile({
        id: user.id,
        username,
        full_name: fullName,
        motorcycle_model: motorcycleModel,
        city,
        country,
        bio,
        avatar_url: avatarUrl || 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=150',
        exhaust,
        handlebars,
        seats,
        tires
      });
      setSuccessMsg('¡Garage actualizado correctamente!');
      setTimeout(() => setSuccessMsg(''), 3000);
      await onRefreshData();
      setActiveTab('upcoming');
    } catch (err) {
      console.error('Error saving profile:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      
      {/* 💳 RIDER OFFICIAL LICENSE CARD */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-zinc-900 to-black border border-white border-opacity-5 p-6 md:p-8 flex flex-col md:flex-row gap-6 items-center shadow-glow-chrome">
        
        {/* Decorative Leather texture in background */}
        <div className="absolute inset-0 bg-leather-pattern bg-[length:6px_6px] opacity-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-harley-orange/10 to-transparent pointer-events-none" />
        
        {/* Avatar */}
        <div className="relative shrink-0 z-10">
          <div className="w-28 h-28 md:w-32 md:h-32 rounded-full overflow-hidden border-4 border-harley-orange shadow-2xl">
            <img src={user.avatar_url || 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=150'} alt={user.username} className="w-full h-full object-cover" />
          </div>
          <span className="absolute bottom-1.5 right-1.5 p-1 bg-harley-orange text-white rounded-full border-2 border-black">
            <ShieldCheck className="w-4 h-4" />
          </span>
        </div>

        {/* License details */}
        <div className="flex-1 text-center md:text-left space-y-3.5 z-10 w-full min-w-0">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-harley-orange/20 border border-harley-orange/30 text-harley-orange text-[10px] font-bold tracking-widest uppercase">
              Rider Oficial • Licencia H-D
            </div>
            <h2 className="font-display font-extrabold text-3xl text-white tracking-tight mt-1 truncate">
              {user.full_name}
            </h2>
            <p className="text-harley-orange font-mono text-sm">@{user.username}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto md:mx-0">
            <div>
              <p className="text-[10px] text-harley-silver uppercase tracking-wider">Máquina</p>
              <p className="text-xs font-bold text-chrome truncate">🏍️ {user.motorcycle_model}</p>
            </div>
            <div>
              <p className="text-[10px] text-harley-silver uppercase tracking-wider">Residencia</p>
              <p className="text-xs font-bold text-chrome truncate">📍 {user.city}, {user.country}</p>
            </div>
          </div>

          {user.bio && (
            <p className="text-harley-silver text-xs italic font-sans leading-relaxed mt-2 border-l border-harley-orange pl-3 max-w-lg">
              "{user.bio}"
            </p>
          )}

          {/* Premium custom modifications sheet displayed on card */}
          {(user.exhaust || user.handlebars || user.seats || user.tires) && (
            <div className="mt-3.5 bg-black bg-opacity-40 p-3 rounded-xl border border-white border-opacity-5 space-y-1.5 text-[10px] text-left">
              <p className="text-[9px] font-bold text-harley-orange uppercase tracking-wider flex items-center gap-1">
                <Wrench className="w-3.5 h-3.5 text-harley-orange" /> Ficha de Modificaciones (Custom Specs)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-harley-silver">
                {user.exhaust && <div><span className="text-white">🔊 Escape:</span> {user.exhaust}</div>}
                {user.handlebars && <div><span className="text-white">💪 Manubrio:</span> {user.handlebars}</div>}
                {user.seats && <div><span className="text-white">💺 Asiento:</span> {user.seats}</div>}
                {user.tires && <div><span className="text-white">🛞 Neumáticos:</span> {user.tires}</div>}
              </div>
            </div>
          )}
        </div>

        {/* Log Out button */}
        <div className="md:self-start z-10">
          <button
            onClick={logout}
            className="p-2 bg-harley-dark-input hover:bg-red-950 border border-white border-opacity-5 hover:border-red-600 rounded-xl text-harley-silver hover:text-white transition-colors duration-200"
            title="Cerrar Sesión"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Tabs controllers */}
      <div className="flex border-b border-white border-opacity-5">
        {[
          { id: 'upcoming', label: `Próximas Rodadas (${upcomingEncounters.length})`, icon: <Compass className="w-4 h-4" /> },
          { id: 'past', label: `Rutas Conquistadas (${pastEncounters.length})`, icon: <Award className="w-4 h-4" /> },
          { id: 'edit', label: 'Editar Mi Garage', icon: <Edit3 className="w-4 h-4" /> }
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as any)}
            className={`flex items-center gap-2 px-6 py-3 border-b-2 font-display text-sm font-bold tracking-wide transition-all ${
              activeTab === t.id
                ? 'border-harley-orange text-harley-orange'
                : 'border-transparent text-harley-silver hover:text-white'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className="space-y-6">
        
        {/* UPCOMING ROAD TRIP LIST */}
        {activeTab === 'upcoming' && (
          <div className="space-y-4">
            {upcomingEncounters.length === 0 ? (
              <div className="text-center py-16 bg-harley-dark-card border border-white border-opacity-5 rounded-2xl space-y-3">
                <Compass className="w-12 h-12 text-harley-silver mx-auto opacity-20" />
                <h4 className="font-bold text-white">Tu agenda está vacía</h4>
                <p className="text-xs text-harley-silver max-w-xs mx-auto">No tienes encuentros registrados próximamente. ¡Explora la agenda y únete a la caravana!</p>
                <button
                  onClick={() => onNavigate('encounters')}
                  className="px-5 py-2.5 bg-harley-orange hover:bg-harley-orange-bright text-white text-xs font-bold rounded-lg uppercase tracking-wider transition-all shadow-glow-orange mt-2"
                >
                  Explorar Agenda
                </button>
              </div>
            ) : (
              <div className="grid gap-4">
                {upcomingEncounters.map(enc => (
                  <div
                    key={enc.id}
                    onClick={() => onNavigate('encounters', { selectId: enc.id })}
                    className="p-5 bg-harley-dark-card hover:bg-harley-dark-input rounded-2xl border border-white border-opacity-5 hover:border-harley-orange hover:border-opacity-30 transition-all cursor-pointer flex flex-col sm:flex-row gap-5 items-center justify-between"
                  >
                    <div className="flex gap-4 items-center w-full sm:w-auto">
                      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-white border-opacity-10">
                        <img src={enc.flyer_url} alt={enc.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-harley-orange uppercase tracking-wider bg-harley-orange/10 px-2 py-0.5 rounded">
                          {enc.country}
                        </span>
                        <h4 className="font-display font-bold text-base text-white mt-1.5 truncate">{enc.title}</h4>
                        <p className="text-xs text-harley-silver truncate">📍 {enc.city} • {enc.address}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-6 w-full sm:w-auto justify-between border-t sm:border-t-0 border-white border-opacity-5 pt-3 sm:pt-0">
                      <div className="text-left sm:text-right">
                        <p className="text-[10px] text-harley-silver font-semibold flex items-center gap-1 sm:justify-end">
                          <Calendar className="w-3.5 h-3.5 text-harley-orange" /> Comienza
                        </p>
                        <p className="text-xs font-bold text-white mt-0.5">{enc.start_date}</p>
                      </div>
                      <button
                        className="px-4 py-2 bg-harley-orange/10 hover:bg-harley-orange text-harley-orange hover:text-white border border-harley-orange/30 rounded-lg text-xs font-bold uppercase transition-colors tracking-wider"
                      >
                        Ver Ficha
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PAST ROAD TRIP LIST */}
        {activeTab === 'past' && (
          <div className="space-y-4">
            {pastEncounters.length === 0 ? (
              <div className="text-center py-16 bg-harley-dark-card border border-white border-opacity-5 rounded-2xl space-y-3">
                <Award className="w-12 h-12 text-harley-silver mx-auto opacity-20" />
                <h4 className="font-bold text-white">Ningún kilómetro acumulado</h4>
                <p className="text-xs text-harley-silver max-w-xs mx-auto">Aún no registras asistencia a encuentros completados en el sistema.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {pastEncounters.map(enc => (
                  <div
                    key={enc.id}
                    onClick={() => onNavigate('encounters', { selectId: enc.id })}
                    className="p-5 bg-harley-dark-card hover:bg-harley-dark-input rounded-2xl border border-white border-opacity-5 hover:border-harley-orange hover:border-opacity-30 transition-all cursor-pointer flex flex-col sm:flex-row gap-5 items-center justify-between"
                  >
                    <div className="flex gap-4 items-center w-full sm:w-auto">
                      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-white border-opacity-10 bg-zinc-900">
                        <img src={enc.flyer_url} alt={enc.title} className="w-full h-full object-cover filter grayscale" />
                      </div>
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-green-500 uppercase tracking-wider bg-green-500/10 px-2 py-0.5 rounded">
                          <CheckCircle className="w-3 h-3" /> Asististe con éxito
                        </span>
                        <h4 className="font-display font-bold text-base text-white mt-1.5 truncate">{enc.title}</h4>
                        <p className="text-xs text-harley-silver truncate">📍 {enc.city}, {enc.country}</p>
                      </div>
                    </div>
                    
                    <div className="w-full sm:w-auto">
                      <button
                        className="w-full sm:w-auto px-4 py-2.5 bg-yellow-400 bg-opacity-10 hover:bg-yellow-400 text-yellow-400 hover:text-black border border-yellow-400 border-opacity-20 rounded-lg text-xs font-bold uppercase transition-all tracking-wider flex items-center justify-center gap-1.5"
                      >
                        ★ Dejar Reseña / Calificar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PROFILE EDITOR FORM */}
        {activeTab === 'edit' && (
          <form onSubmit={handleProfileSave} className="bg-harley-dark-card border border-white border-opacity-5 p-6 rounded-2xl space-y-6">
            
            <div className="space-y-4">
              <h3 className="font-display font-bold text-xl text-white border-b border-white border-opacity-5 pb-3">Editar Ficha del Rider</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-xs text-harley-silver uppercase font-semibold">Nombre Real (Firma)</label>
                  <input
                    type="text" required placeholder="Ej. Rafael Rossi"
                    value={fullName} onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-harley-silver uppercase font-semibold">Apodo en Carretera (Username)</label>
                  <input
                    type="text" required placeholder="Ej. Rafa_883"
                    value={username} onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-harley-silver uppercase font-semibold">Tu Harley-Davidson (Modelo)</label>
                  <input
                    type="text" required placeholder="Ej. Sportster Iron 883 (2021)"
                    value={motorcycleModel} onChange={(e) => setMotorcycleModel(e.target.value)}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-harley-silver uppercase font-semibold">URL de Foto de Perfil</label>
                  <input
                    type="url" placeholder="Ej. https://images.unsplash.com..."
                    value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-harley-silver uppercase font-semibold">Ciudad de Residencia</label>
                  <input
                    type="text" required placeholder="Ej. Mendoza"
                    value={city} onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-harley-silver uppercase font-semibold">País</label>
                  <select
                    value={country} onChange={(e) => setCountry(e.target.value)}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  >
                    <option value="Argentina">Argentina</option>
                    <option value="Brasil">Brasil</option>
                    <option value="Chile">Chile</option>
                    <option value="Colombia">Colombia</option>
                    <option value="Uruguay">Uruguay</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-harley-silver uppercase font-semibold">Biografía / Lema de Carretera</label>
                <textarea
                  placeholder="Cuéntanos sobre tus rutas conquistadas o tu lema de vida motera..."
                  value={bio} onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-sm text-white placeholder-harley-silver focus:outline-none"
                />
              </div>
            </div>

            {/* Custom Tuning Modifications section in Editor */}
            <div className="space-y-4 pt-4 border-t border-white border-opacity-5">
              <h4 className="font-display font-bold text-base text-white flex items-center gap-1.5">
                <Wrench className="w-4.5 h-4.5 text-harley-orange" /> Personalización de la Harley (Mods & Tuning Specs)
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-xs text-harley-silver uppercase font-semibold">Sistema de Escape (Exhaust)</label>
                  <input
                    type="text" placeholder="Ej: Vance & Hines Shortshots Staggered"
                    value={exhaust} onChange={(e) => setExhaust(e.target.value)}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-harley-silver uppercase font-semibold">Manubrio (Handlebars)</label>
                  <input
                    type="text" placeholder='Ej: Ape Hangers Chrome 14"'
                    value={handlebars} onChange={(e) => setHandlebars(e.target.value)}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-harley-silver uppercase font-semibold">Asiento (Seat)</label>
                  <input
                    type="text" placeholder="Ej: Saddlemen Step-Up LS Leather"
                    value={seats} onChange={(e) => setSeats(e.target.value)}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-harley-silver uppercase font-semibold">Neumáticos (Tires)</label>
                  <input
                    type="text" placeholder="Ej: Michelin Scorcher 31 Front & Rear"
                    value={tires} onChange={(e) => setTires(e.target.value)}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Save Actions */}
            <div className="flex items-center gap-4 border-t border-white border-opacity-5 pt-4">
              <button
                type="submit" disabled={saving}
                className="px-6 py-3 bg-gradient-to-r from-harley-orange to-harley-orange-bright hover:from-harley-orange-bright hover:to-harley-orange text-white font-bold text-xs rounded-xl uppercase tracking-wider shadow-glow-orange hover:scale-102 transition-all flex items-center gap-2"
              >
                <Save className="w-4 h-4" /> {saving ? 'Guardando...' : 'Guardar Ficha del Rider'}
              </button>
              {successMsg && (
                <span className="text-xs text-green-500 font-bold flex items-center gap-1 animate-pulse">
                  ✓ {successMsg}
                </span>
              )}
            </div>
          </form>
        )}

      </div>
    </div>
  );
};
export default Dashboard;
