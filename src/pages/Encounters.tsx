import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Calendar, Users, Star, Plus, X, Search, Filter, ShieldCheck, MessageSquare, AlertTriangle, Compass } from 'lucide-react';
import L from 'leaflet';
import type { Encounter, Review, Profile, Convoy, RoadsideAlert } from '../types/types';
import { dataService } from '../services/dataService';

interface EncountersProps {
  currentUser: Profile | null;
  encounters: Encounter[];
  onRefreshData: () => Promise<void>;
  selectedCountryFilter: string;
  setSelectedCountryFilter: (country: string) => void;
  onNavigate: (page: string, params?: any) => void;
  initialSelectedId?: string;
}

export const Encounters: React.FC<EncountersProps> = ({
  currentUser,
  encounters,
  onRefreshData,
  selectedCountryFilter,
  setSelectedCountryFilter,
  onNavigate,
  initialSelectedId
}) => {
  const [selectedEncounter, setSelectedEncounter] = useState<Encounter | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const [registering, setRegistering] = useState(false);
  
  // Caravanas (Convoys) & SOS State
  const [convoys, setConvoys] = useState<Convoy[]>([]);
  const [loadingConvoys, setLoadingConvoys] = useState(false);
  const [roadsideAlerts, setRoadsideAlerts] = useState<RoadsideAlert[]>([]);
  const [drawerTab, setDrawerTab] = useState<'info' | 'convoys'>('info');

  // Caravana Creation form
  const [isCreatingConvoy, setIsCreatingConvoy] = useState(false);
  const [convoyTitle, setConvoyTitle] = useState('');
  const [convoyCity, setConvoyCity] = useState('');
  const [convoyTime, setConvoyTime] = useState('');
  const [convoyMeetingPoint, setConvoyMeetingPoint] = useState('');
  const [submittingConvoy, setSubmittingConvoy] = useState(false);

  // SOS Creation form
  const [isCreateSOSModalOpen, setIsCreateSOSModalOpen] = useState(false);
  const [sosType, setSosType] = useState<'mechanical' | 'puncture' | 'fuel' | 'medical'>('mechanical');
  const [sosDesc, setSosDesc] = useState('');
  const [sosLat, setSosLat] = useState(-32.8901); // Default Potrerillos/Mendoza area
  const [sosLng, setSosLng] = useState(-68.8440);
  const [submittingSOS, setSubmittingSOS] = useState(false);
  const sosMapRef = useRef<L.Map | null>(null);
  const sosMarkerRef = useRef<L.Marker | null>(null);
  
  // Review submission
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Search and Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Map references
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);

  // Mini creation-map references
  const miniMapRef = useRef<L.Map | null>(null);
  const miniMarkerRef = useRef<L.Marker | null>(null);
  const [newLat, setNewLat] = useState(-34.6037); // Default Buenos Aires
  const [newLng, setNewLng] = useState(-58.3816);

  // New encounter form state
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCountry, setNewCountry] = useState('Argentina');
  const [newCity, setNewCity] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [newCapacity, setNewCapacity] = useState('50');
  const [newFlyerUrl, setNewFlyerUrl] = useState('');
  const [submittingEncounter, setSubmittingEncounter] = useState(false);

  // Load roadside alerts on mount
  const fetchRoadsideAlerts = async () => {
    try {
      const data = await dataService.getRoadsideAlerts();
      setRoadsideAlerts(data);
    } catch (err) {
      console.error('Error loading SOS alerts:', err);
    }
  };

  useEffect(() => {
    fetchRoadsideAlerts();
  }, []);

  // Check initial selected ID
  useEffect(() => {
    if (initialSelectedId && encounters.length > 0) {
      const found = encounters.find(e => e.id === initialSelectedId);
      if (found) {
        handleSelectEncounter(found);
      }
    }
  }, [initialSelectedId, encounters]);

  // Load reviews, registrations, and convoys when selection changes
  useEffect(() => {
    if (selectedEncounter) {
      loadReviews(selectedEncounter.id);
      checkRegistrationStatus(selectedEncounter.id);
      loadConvoys(selectedEncounter.id);
      setDrawerTab('info');
    }
  }, [selectedEncounter, currentUser]);

  const loadReviews = async (encId: string) => {
    setLoadingReviews(true);
    try {
      const data = await dataService.getReviewsForEncounter(encId);
      setReviews(data);
    } catch (err) {
      console.error('Error loading reviews:', err);
    } finally {
      setLoadingReviews(false);
    }
  };

  const loadConvoys = async (encId: string) => {
    setLoadingConvoys(true);
    try {
      const data = await dataService.getConvoysForEncounter(encId);
      setConvoys(data);
    } catch (err) {
      console.error('Error loading convoys:', err);
    } finally {
      setLoadingConvoys(false);
    }
  };

  const checkRegistrationStatus = async (encId: string) => {
    if (!currentUser) {
      setIsRegistered(false);
      return;
    }
    try {
      const regs = await dataService.getRegistrationsForUser(currentUser.id);
      setIsRegistered(regs.some(r => r.encounter_id === encId && r.status === 'registered'));
    } catch (err) {
      console.error('Error checking registration status:', err);
    }
  };

  // Filtered encounters list
  const filteredEncounters = encounters.filter(enc => {
    const matchesCountry = selectedCountryFilter === 'ALL' || enc.country === selectedCountryFilter;
    const matchesSearch = enc.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          enc.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          enc.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDate = !dateFilter || 
                        (dateFilter === 'upcoming' && enc.status === 'active') || 
                        (dateFilter === 'past' && enc.status === 'completed');
    
    return matchesCountry && matchesSearch && matchesDate;
  });

  // Main Map creation and updating
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Initialize Map if not already initialized
    if (!mapRef.current) {
      mapRef.current = L.map(mapContainerRef.current, {
        center: [-28.0, -60.0], // South America center
        zoom: 3.5,
        zoomControl: true,
        scrollWheelZoom: true
      });

      // Dark Mode Tile Layer (CartoDB Dark Matter)
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; CartoDB &copy; OpenStreetMap',
        subdomains: 'abcd',
        maxZoom: 20
      }).addTo(mapRef.current);
    }

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // 1. Create markers for filtered encounters
    filteredEncounters.forEach(enc => {
      if (!mapRef.current) return;

      const pulseIcon = L.divIcon({
        className: 'map-marker-pulse',
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      const marker = L.marker([enc.latitude, enc.longitude], { icon: pulseIcon })
        .addTo(mapRef.current);

      const popupHtml = `
        <div style="font-family: 'Inter', sans-serif; color: #fff; padding: 4px;">
          <h4 style="margin: 0 0 6px 0; font-family: 'Outfit', sans-serif; font-weight: bold; color: #F25C05; font-size: 14px;">${enc.title}</h4>
          <div style="display: flex; align-items: center; gap: 4px; font-size: 11px; color: #A0AEC0; margin-bottom: 8px;">
            <span>📍 ${enc.city}, ${enc.country}</span>
          </div>
          <button id="btn-popup-${enc.id}" style="width: 100%; border: none; background: #F25C05; color: #fff; font-weight: bold; padding: 6px; border-radius: 6px; font-size: 11px; cursor: pointer; text-transform: uppercase;">
            Ver Detalles
          </button>
        </div>
      `;

      marker.bindPopup(popupHtml);

      marker.on('popupopen', () => {
        const btn = document.getElementById(`btn-popup-${enc.id}`);
        if (btn) {
          btn.onclick = () => {
            handleSelectEncounter(enc);
            marker.closePopup();
          };
        }
      });

      markersRef.current.push(marker);
    });

    // 2. Create markers for active Roadside SOS Emergency Alerts
    roadsideAlerts.forEach(alert => {
      if (!mapRef.current) return;

      const sosIcon = L.divIcon({
        className: 'map-marker-sos-pulse',
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      const marker = L.marker([alert.latitude, alert.longitude], { icon: sosIcon })
        .addTo(mapRef.current);

      const typeLabel = {
        mechanical: '⚙️ Mecánico',
        puncture: '🛞 Pinchadura',
        fuel: '⛽ Combustible',
        medical: '🚨 Emergencia Médica'
      }[alert.alert_type];

      const popupHtml = `
        <div style="font-family: 'Inter', sans-serif; color: #fff; padding: 4px; max-width: 220px;">
          <h4 style="margin: 0 0 6px 0; font-family: 'Outfit', sans-serif; font-weight: bold; color: #EF4444; font-size: 13px; display: flex; align-items: center; gap: 4px;">
            🚨 AUXILIO SOS EN RUTA
          </h4>
          <p style="margin: 0 0 6px 0; font-size: 11px; font-weight: bold;">Rider: @${alert.username}</p>
          <span style="font-size: 10px; font-weight: bold; background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.3); color: #EF4444; padding: 2px 6px; border-radius: 4px; display: inline-block; margin-bottom: 8px;">
            ${typeLabel}
          </span>
          <p style="margin: 0 0 10px 0; font-size: 11px; color: #E2E8F0; line-height: 1.4;">"${alert.description}"</p>
          <button id="btn-sos-chat-${alert.id}" style="width: 100%; border: none; background: #EF4444; color: #fff; font-weight: bold; padding: 6px; border-radius: 6px; font-size: 10px; cursor: pointer; text-transform: uppercase;">
            Auxiliar (Chat)
          </button>
        </div>
      `;

      marker.bindPopup(popupHtml);

      marker.on('popupopen', () => {
        const btn = document.getElementById(`btn-sos-chat-${alert.id}`);
        if (btn) {
          btn.onclick = () => {
            onNavigate('chat', { chatWith: alert.user_id });
            marker.closePopup();
          };
        }
      });

      markersRef.current.push(marker);
    });

  }, [filteredEncounters, roadsideAlerts]);

  // Mini creation-map picker coordinate effect
  useEffect(() => {
    if (!isCreateModalOpen) {
      if (miniMapRef.current) {
        miniMapRef.current.remove();
        miniMapRef.current = null;
        miniMarkerRef.current = null;
      }
      return;
    }

    setTimeout(() => {
      const container = document.getElementById('mini-map');
      if (!container || miniMapRef.current) return;

      miniMapRef.current = L.map(container, {
        center: [-28.0, -60.0],
        zoom: 3,
        zoomControl: false
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; CartoDB'
      }).addTo(miniMapRef.current);

      const pulseIcon = L.divIcon({
        className: 'map-marker-pulse',
        iconSize: [24, 24]
      });

      miniMarkerRef.current = L.marker([newLat, newLng], { icon: pulseIcon }).addTo(miniMapRef.current);

      miniMapRef.current.on('click', (e) => {
        const { lat, lng } = e.latlng;
        setNewLat(parseFloat(lat.toFixed(6)));
        setNewLng(parseFloat(lng.toFixed(6)));
        
        if (miniMarkerRef.current) {
          miniMarkerRef.current.setLatLng(e.latlng);
        }
      });
    }, 300);

  }, [isCreateModalOpen]);

  // SOS Creation Map Picker coordinate effect
  useEffect(() => {
    if (!isCreateSOSModalOpen) {
      if (sosMapRef.current) {
        sosMapRef.current.remove();
        sosMapRef.current = null;
        sosMarkerRef.current = null;
      }
      return;
    }

    setTimeout(() => {
      const container = document.getElementById('sos-map');
      if (!container || sosMapRef.current) return;

      sosMapRef.current = L.map(container, {
        center: [-32.8901, -68.8440], // Default Mendoza area
        zoom: 7,
        zoomControl: false
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; CartoDB'
      }).addTo(sosMapRef.current);

      const redIcon = L.divIcon({
        className: 'map-marker-sos-pulse',
        iconSize: [24, 24]
      });

      sosMarkerRef.current = L.marker([sosLat, sosLng], { icon: redIcon }).addTo(sosMapRef.current);

      sosMapRef.current.on('click', (e) => {
        const { lat, lng } = e.latlng;
        setSosLat(parseFloat(lat.toFixed(6)));
        setSosLng(parseFloat(lng.toFixed(6)));
        
        if (sosMarkerRef.current) {
          sosMarkerRef.current.setLatLng(e.latlng);
        }
      });
    }, 300);

  }, [isCreateSOSModalOpen]);

  const handleSelectEncounter = (enc: Encounter) => {
    setSelectedEncounter(enc);
    setIsRegistered(false);
    setComment('');
    setRating(5);
    setIsCreatingConvoy(false);
    
    if (mapRef.current) {
      mapRef.current.setView([enc.latitude - 1.5, enc.longitude], 8, {
        animate: true,
        duration: 1.5
      });
    }
  };

  const handleRegisterToggle = async () => {
    if (!currentUser) {
      alert('Debes iniciar sesión para inscribirte en encuentros.');
      onNavigate('dashboard');
      return;
    }
    if (!selectedEncounter) return;

    setRegistering(true);
    try {
      if (isRegistered) {
        await dataService.cancelRegistration(currentUser.id, selectedEncounter.id);
        setIsRegistered(false);
      } else {
        await dataService.registerForEncounter(currentUser.id, selectedEncounter.id);
        setIsRegistered(true);
      }
      await onRefreshData();
      
      const updatedList = await dataService.getEncounters();
      const match = updatedList.find(e => e.id === selectedEncounter.id);
      if (match) setSelectedEncounter(match);

    } catch (err) {
      console.error('Error toggling registration:', err);
    } finally {
      setRegistering(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !selectedEncounter) return;
    if (!comment.trim()) {
      alert('Escribe un comentario para la reseña.');
      return;
    }

    setSubmittingReview(true);
    try {
      await dataService.addReview({
        user_id: currentUser.id,
        username: currentUser.username,
        avatar_url: currentUser.avatar_url,
        encounter_id: selectedEncounter.id,
        rating,
        comment
      });
      setComment('');
      setRating(5);
      await loadReviews(selectedEncounter.id);
      await onRefreshData();
      
      const updatedList = await dataService.getEncounters();
      const match = updatedList.find(e => e.id === selectedEncounter.id);
      if (match) setSelectedEncounter(match);
    } catch (err) {
      console.error('Error saving review:', err);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleCreateEncounter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!newTitle.trim() || !newDesc.trim() || !newCity.trim() || !newAddress.trim() || !newStartDate || !newEndDate) {
      alert('Por favor, completa todos los campos del formulario.');
      return;
    }

    setSubmittingEncounter(true);
    try {
      const flyer = newFlyerUrl.trim() || 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=800&auto=format&fit=crop&q=80';
      
      const added = await dataService.createEncounter({
        title: newTitle,
        description: newDesc,
        country: newCountry,
        city: newCity,
        address: newAddress,
        latitude: newLat,
        longitude: newLng,
        start_date: newStartDate,
        end_date: newEndDate,
        organizer_id: currentUser.id,
        capacity: parseInt(newCapacity) || 50,
        flyer_url: flyer,
        status: 'active'
      });

      setNewTitle('');
      setNewDesc('');
      setNewCity('');
      setNewAddress('');
      setNewFlyerUrl('');
      setIsCreateModalOpen(false);

      await onRefreshData();
      handleSelectEncounter(added);
    } catch (err) {
      console.error('Error adding encounter:', err);
    } finally {
      setSubmittingEncounter(false);
    }
  };

  // ----------------------------------------
  // PRO ACTIONS: Join, Leave, Create Convoy
  // ----------------------------------------

  const handleJoinConvoy = async (convoyId: string) => {
    if (!currentUser) {
      alert('Debes estar logueado para unirte a una caravana.');
      return;
    }
    try {
      await dataService.joinConvoy(currentUser.id, convoyId);
      if (selectedEncounter) await loadConvoys(selectedEncounter.id);
    } catch (err) {
      console.error('Error joining convoy:', err);
    }
  };

  const handleLeaveConvoy = async (convoyId: string) => {
    if (!currentUser) return;
    try {
      await dataService.leaveConvoy(currentUser.id, convoyId);
      if (selectedEncounter) await loadConvoys(selectedEncounter.id);
    } catch (err) {
      console.error('Error leaving convoy:', err);
    }
  };

  const handleCreateConvoy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !selectedEncounter) return;
    if (!convoyTitle.trim() || !convoyCity.trim() || !convoyTime || !convoyMeetingPoint.trim()) {
      alert('Completa todos los campos para armar la caravana.');
      return;
    }

    setSubmittingConvoy(true);
    try {
      await dataService.createConvoy({
        encounter_id: selectedEncounter.id,
        title: convoyTitle,
        departure_city: convoyCity,
        departure_time: convoyTime,
        meeting_point: convoyMeetingPoint,
        leader_id: currentUser.id,
        leader_name: currentUser.username
      });

      setConvoyTitle('');
      setConvoyCity('');
      setConvoyTime('');
      setConvoyMeetingPoint('');
      setIsCreatingConvoy(false);
      
      await loadConvoys(selectedEncounter.id);
    } catch (err) {
      console.error('Error creating convoy:', err);
    } finally {
      setSubmittingConvoy(false);
    }
  };

  // ----------------------------------------
  // PRO ACTIONS: Create SOS Roadside Alert
  // ----------------------------------------
  
  const handleCreateSOSAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!sosDesc.trim()) {
      alert('Describe cuál es tu problema mecánico o vial.');
      return;
    }

    setSubmittingSOS(true);
    try {
      await dataService.createRoadsideAlert({
        user_id: currentUser.id,
        username: currentUser.username,
        avatar_url: currentUser.avatar_url,
        latitude: sosLat,
        longitude: sosLng,
        alert_type: sosType,
        description: sosDesc
      });

      setSosDesc('');
      setIsCreateSOSModalOpen(false);
      await fetchRoadsideAlerts();
      alert('⚠️ Alerta SOS transmitida en vivo a toda Sudamérica. ¡La hermandad motera está en camino!');
    } catch (err) {
      console.error('Error adding roadside alert:', err);
    } finally {
      setSubmittingSOS(false);
    }
  };

  return (
    <div className="relative h-[calc(100vh-140px)] flex flex-col md:flex-row gap-6">
      
      {/* LEFT SIDE PANEL: Filters & Encounter List */}
      <div className="w-full md:w-[38%] flex flex-col h-full bg-harley-dark-card rounded-2xl border border-white border-opacity-5 p-4 overflow-y-auto space-y-4">
        
        {/* Panel Header */}
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold tracking-tight">Ruta Motera</h2>
          <div className="flex gap-2">
            {currentUser && (
              <button
                onClick={() => setIsCreateSOSModalOpen(true)}
                className="px-2.5 py-2 bg-red-650 hover:bg-red-600 bg-opacity-20 border border-red-600 hover:bg-opacity-100 text-red-500 hover:text-white rounded-lg flex items-center gap-1 font-bold text-xs uppercase tracking-wide transition-all duration-200"
                title="Pedir auxilio SOS en ruta"
              >
                🚨 SOS
              </button>
            )}
            {currentUser && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="p-2 bg-harley-orange hover:bg-harley-orange-bright text-white rounded-lg flex items-center gap-1 font-bold text-xs uppercase tracking-wide transition-all shadow-glow-orange hover:scale-105 duration-200"
              >
                <Plus className="w-4 h-4" /> Publicar
              </button>
            )}
          </div>
        </div>

        {/* SOS active alert highlights */}
        {roadsideAlerts.length > 0 && (
          <div className="bg-red-600 bg-opacity-10 border border-red-500 border-opacity-30 rounded-xl p-3.5 space-y-2 animate-pulse">
            <h4 className="text-xs font-bold text-red-500 flex items-center gap-1.5 uppercase tracking-wide">
              <AlertTriangle className="w-4 h-4" /> Emergencias SOS Activas ({roadsideAlerts.length})
            </h4>
            {roadsideAlerts.slice(0, 1).map(alert => (
              <div key={alert.id} className="text-[11px] text-chrome space-y-1.5">
                <p>Rider <strong>@{alert.username}</strong> necesita ayuda por <strong>{alert.alert_type === 'puncture' ? 'Pinchadura' : alert.alert_type === 'mechanical' ? 'Fallo Mecánico' : alert.alert_type === 'fuel' ? 'Falta Combustible' : 'Médico'}</strong>.</p>
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      if (mapRef.current) {
                        mapRef.current.setView([alert.latitude, alert.longitude], 12);
                      }
                    }}
                    className="text-[10px] text-red-500 font-bold hover:underline"
                  >
                    📍 Localizar en Mapa
                  </button>
                  <span>•</span>
                  <button 
                    onClick={() => onNavigate('chat', { chatWith: alert.user_id })}
                    className="text-[10px] text-red-500 font-bold hover:underline"
                  >
                    💬 Contactar por Radio
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Filters Wrapper */}
        <div className="space-y-3 bg-harley-dark p-3 rounded-xl border border-white border-opacity-5">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-harley-silver" />
            <input
              type="text"
              placeholder="Buscar encuentros, ciudades..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg pl-9 pr-4 py-2 text-sm text-white focus:outline-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Country Selector */}
            <div className="space-y-1">
              <label className="text-xs text-harley-silver font-semibold flex items-center gap-1"><Filter className="w-3 h-3" /> País</label>
              <select
                value={selectedCountryFilter}
                onChange={(e) => setSelectedCountryFilter(e.target.value)}
                className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
              >
                <option value="ALL">Todos los países</option>
                <option value="Argentina">🇦🇷 Argentina</option>
                <option value="Brasil">🇧🇷 Brasil</option>
                <option value="Chile">🇨🇱 Chile</option>
                <option value="Colombia">🇨🇴 Colombia</option>
                <option value="Uruguay">🇺🇾 Uruguay</option>
              </select>
            </div>

            {/* Date filter */}
            <div className="space-y-1">
              <label className="text-xs text-harley-silver font-semibold flex items-center gap-1"><Calendar className="w-3 h-3" /> Estado</label>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
              >
                <option value="">Cualquier fecha</option>
                <option value="upcoming">Próximos encuentros</option>
                <option value="past">Encuentros pasados</option>
              </select>
            </div>
          </div>
        </div>

        {/* Encounters List */}
        <div className="flex-1 space-y-3 overflow-y-auto pr-1">
          {filteredEncounters.length === 0 ? (
            <div className="text-center py-12 text-harley-silver text-sm space-y-2">
              <MapPin className="w-8 h-8 mx-auto text-opacity-30 text-harley-silver" />
              <p>No se encontraron encuentros en esta zona.</p>
            </div>
          ) : (
            filteredEncounters.map((enc) => {
              const isSelected = selectedEncounter?.id === enc.id;
              const hasRating = typeof enc.rating_avg === 'number';
              
              return (
                <div
                  key={enc.id}
                  onClick={() => handleSelectEncounter(enc)}
                  className={`p-4 rounded-xl border transition-all duration-300 cursor-pointer flex gap-4 ${
                    isSelected 
                      ? 'bg-harley-dark border-harley-orange shadow-glow-orange border-opacity-60 scale-[1.01]' 
                      : 'bg-harley-dark bg-opacity-50 border-white border-opacity-5 hover:border-harley-orange hover:border-opacity-30'
                  }`}
                >
                  <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 border border-white border-opacity-5">
                    <img src={enc.flyer_url} alt={enc.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold text-harley-orange uppercase tracking-wider bg-harley-orange bg-opacity-10 px-2 py-0.5 rounded">
                          {enc.country}
                        </span>
                        {hasRating && (
                          <span className="text-xs text-yellow-400 font-bold flex items-center gap-0.5">
                            ★ {enc.rating_avg?.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display font-bold text-sm text-white mt-1.5 truncate">
                        {enc.title}
                      </h3>
                      <p className="text-harley-silver text-xs mt-0.5 truncate">
                        📍 {enc.city} • {enc.address}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-harley-silver border-t border-white border-opacity-5 pt-1.5 mt-1.5">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-harley-orange" /> {enc.start_date}
                      </span>
                      {enc.status === 'completed' ? (
                        <span className="text-harley-silver font-semibold uppercase tracking-wider text-[9px] bg-harley-dark px-1.5 py-0.5 rounded border border-white border-opacity-10">Histórico</span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px]">
                          <Users className="w-3.5 h-3.5 text-harley-orange" /> {enc.attendee_count || 0} inscritos
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT SIDE PANEL: Map / Details Drawer Split */}
      <div className="flex-1 relative h-full rounded-2xl overflow-hidden border border-white border-opacity-5 bg-harley-dark flex flex-col">
        {/* The Leaflet Map container */}
        <div ref={mapContainerRef} className="absolute inset-0 z-0 w-full h-full" />

        {/* OVERLAY DRAWER: Detail View when encounter is clicked */}
        {selectedEncounter && (
          <div className="absolute right-0 top-0 bottom-0 z-[1000] w-full sm:w-[480px] bg-harley-dark bg-opacity-95 backdrop-blur-md border-l border-white border-opacity-5 shadow-2xl flex flex-col h-full overflow-hidden transition-all duration-300">
            
            {/* Drawer Header */}
            <div className="p-4 bg-harley-dark-card border-b border-white border-opacity-5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-harley-orange bg-harley-orange bg-opacity-10 px-2.5 py-1 rounded">
                <MapPin className="w-3.5 h-3.5" /> {selectedEncounter.country.toUpperCase()}
              </span>
              
              {/* Pro Feature: Tab switches */}
              {selectedEncounter.status === 'active' && (
                <div className="flex bg-harley-dark p-0.5 rounded-lg border border-white border-opacity-5 text-[10px] font-bold">
                  <button
                    onClick={() => setDrawerTab('info')}
                    className={`px-3 py-1 rounded-md uppercase transition-colors ${drawerTab === 'info' ? 'bg-harley-orange text-white' : 'text-harley-silver hover:text-white'}`}
                  >
                    Detalles
                  </button>
                  <button
                    onClick={() => setDrawerTab('convoys')}
                    className={`px-3 py-1 rounded-md uppercase transition-colors flex items-center gap-1 ${drawerTab === 'convoys' ? 'bg-harley-orange text-white' : 'text-harley-silver hover:text-white'}`}
                  >
                    Caravanas <span className="px-1 bg-harley-dark-input rounded text-[8px] text-harley-orange">{convoys.length}</span>
                  </button>
                </div>
              )}

              <button 
                onClick={() => setSelectedEncounter(null)}
                className="p-1 hover:bg-harley-dark-input hover:text-white rounded text-harley-silver transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* TAB CONTENT: GENERAL INFO & REVIEWS */}
            {drawerTab === 'info' && (
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                {/* Event Banner */}
                <div className="relative rounded-2xl overflow-hidden h-44 border border-white border-opacity-5">
                  <img src={selectedEncounter.flyer_url} alt={selectedEncounter.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                  <h3 className="absolute bottom-4 left-4 font-display text-xl font-extrabold tracking-tight text-white pr-4">
                    {selectedEncounter.title}
                  </h3>
                </div>

                {/* Action Bar */}
                <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-harley-dark-input border border-white border-opacity-5">
                  <div>
                    <p className="text-[11px] text-harley-silver uppercase tracking-wider font-semibold">Organizado por</p>
                    <p className="text-sm font-bold text-white flex items-center gap-1">
                      🏍️ @{selectedEncounter.organizer_name}
                    </p>
                  </div>

                  {selectedEncounter.status === 'completed' ? (
                    <span className="px-4 py-2 rounded-lg bg-harley-dark border border-white border-opacity-10 text-xs font-bold uppercase tracking-wider text-harley-silver">
                      Rodada Finalizada
                    </span>
                  ) : (
                    <button
                      disabled={registering}
                      onClick={handleRegisterToggle}
                      className={`px-5 py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider transition-all duration-300 ${
                        isRegistered
                          ? 'bg-red-650 bg-opacity-25 border border-red-500 text-red-500 hover:bg-red-600 hover:text-white shadow-none'
                          : 'bg-harley-orange hover:bg-harley-orange-bright text-white shadow-glow-orange hover:scale-105'
                      }`}
                    >
                      {registering ? 'Procesando...' : isRegistered ? 'Bajarme' : 'Inscribirme'}
                    </button>
                  )}
                </div>

                {/* Event Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-harley-dark bg-opacity-50 rounded-xl border border-white border-opacity-5 space-y-1">
                    <span className="text-[10px] text-harley-silver uppercase font-semibold flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-harley-orange" /> Fechas
                    </span>
                    <p className="text-xs font-bold text-white">{selectedEncounter.start_date}</p>
                    <p className="text-[10px] text-harley-silver">al {selectedEncounter.end_date}</p>
                  </div>
                  <div className="p-3 bg-harley-dark bg-opacity-50 rounded-xl border border-white border-opacity-5 space-y-1">
                    <span className="text-[10px] text-harley-silver uppercase font-semibold flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-harley-orange" /> Capacidad
                    </span>
                    <p className="text-xs font-bold text-white">{selectedEncounter.attendee_count || 0} registrados</p>
                    <p className="text-[10px] text-harley-silver">de {selectedEncounter.capacity || 50} motos máx.</p>
                  </div>
                </div>

                <div className="space-y-1.5 p-3 bg-harley-dark bg-opacity-50 rounded-xl border border-white border-opacity-5">
                  <span className="text-[10px] text-harley-silver uppercase font-semibold">📍 Punto de Reunión</span>
                  <p className="text-xs font-bold text-white">{selectedEncounter.city}, {selectedEncounter.country}</p>
                  <p className="text-xs text-harley-silver">{selectedEncounter.address}</p>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <h4 className="font-display font-bold text-white text-base tracking-wide border-b border-white border-opacity-5 pb-2">Descripción del Viaje</h4>
                  <p className="text-sm text-harley-silver leading-relaxed font-sans">
                    {selectedEncounter.description}
                  </p>
                </div>

                {/* Quick Chat coordinate button */}
                {currentUser && currentUser.id !== selectedEncounter.organizer_id && (
                  <button
                    onClick={() => onNavigate('chat', { chatWith: selectedEncounter.organizer_id })}
                    className="w-full py-3 bg-harley-dark-input hover:bg-harley-gray text-white text-xs font-bold rounded-xl border border-white border-opacity-10 flex items-center justify-center gap-2 uppercase tracking-wider transition-colors duration-200"
                  >
                    <MessageSquare className="w-4 h-4 text-harley-orange" /> Contactar al Organizador
                  </button>
                )}

                {/* REVIEWS SECTION */}
                <div className="space-y-4 pt-4 border-t border-white border-opacity-5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display font-bold text-white text-base tracking-wide">Reseñas de Riders</h4>
                    {selectedEncounter.rating_avg && (
                      <span className="text-xs text-yellow-400 font-bold flex items-center gap-0.5 bg-yellow-400 bg-opacity-10 px-2 py-0.5 rounded border border-yellow-400 border-opacity-20">
                        ★ {selectedEncounter.rating_avg.toFixed(1)} / 5
                      </span>
                    )}
                  </div>

                  {/* Submitting review only if completed */}
                  {selectedEncounter.status === 'completed' && currentUser && isRegistered && (
                    <form onSubmit={handleReviewSubmit} className="bg-harley-dark-input p-4 rounded-xl border border-white border-opacity-5 space-y-3">
                      <p className="text-xs text-harley-silver font-semibold">¡Completaste esta rodada! Califícala:</p>
                      
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button key={star} type="button" onClick={() => setRating(star)} className="focus:outline-none">
                            <Star className={`w-5 h-5 ${star <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-harley-silver'}`} />
                          </button>
                        ))}
                      </div>

                      <textarea
                        placeholder="Escribe tu reseña motera... ¿cómo estuvo la organización, las curvas, el asado?"
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        rows={3}
                        className="w-full text-xs bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange rounded-lg p-2.5 text-white placeholder-harley-silver focus:outline-none"
                      />

                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="w-full py-2 bg-gradient-to-r from-harley-orange to-harley-orange-bright hover:from-harley-orange-bright hover:to-harley-orange text-white font-bold text-xs rounded-lg uppercase tracking-wider shadow-glow-orange transition-colors"
                      >
                        {submittingReview ? 'Publicando...' : 'Publicar Reseña'}
                      </button>
                    </form>
                  )}

                  {/* Reviews List */}
                  {loadingReviews ? (
                    <p className="text-xs text-harley-silver text-center">Cargando reseñas...</p>
                  ) : reviews.length === 0 ? (
                    <p className="text-xs text-harley-silver text-center py-6">Aún no hay reseñas. ¡Sé el primero en calificarlo!</p>
                  ) : (
                    <div className="space-y-3">
                      {reviews.map((rev) => (
                        <div key={rev.id} className="p-3 bg-harley-dark bg-opacity-30 rounded-xl border border-white border-opacity-5 space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full overflow-hidden shrink-0 border border-white border-opacity-10">
                                <img src={rev.avatar_url || 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=50'} alt={rev.username} className="w-full h-full object-cover" />
                              </div>
                              <span className="text-xs font-semibold text-white">@{rev.username}</span>
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-green-500 bg-opacity-10 border border-green-500 border-opacity-20 text-[8px] font-bold text-green-500 uppercase tracking-wider"><ShieldCheck className="w-2.5 h-2.5" /> Asistente</span>
                            </div>
                            <div className="flex items-center">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star key={star} className={`w-3.5 h-3.5 ${star <= rev.rating ? 'text-yellow-400 fill-yellow-400' : 'text-harley-silver opacity-20'}`} />
                              ))}
                            </div>
                          </div>
                          <p className="text-xs text-harley-silver leading-relaxed font-sans">{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PRO FEATURE TAB: COORDINATE CONVOYS (CARAVANAS) */}
            {drawerTab === 'convoys' && (
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                
                {/* Header text */}
                <div className="space-y-1">
                  <h4 className="font-display font-bold text-white text-base">Caravanas Oficiales</h4>
                  <p className="text-xs text-harley-silver leading-relaxed">
                    Viaja acompañado y seguro. Únete a una caravana de viaje que parta desde tu ciudad o crea una nueva para reclutar pilotos en tu ruta.
                  </p>
                </div>

                {/* Create Convoy Form or Toggle Button */}
                {currentUser ? (
                  isCreatingConvoy ? (
                    <form onSubmit={handleCreateConvoy} className="bg-harley-dark-input border border-white border-opacity-5 p-4 rounded-xl space-y-3">
                      <div className="flex justify-between items-center border-b border-white border-opacity-5 pb-2">
                        <span className="text-xs font-bold text-harley-orange uppercase">Nueva Caravana</span>
                        <button type="button" onClick={() => setIsCreatingConvoy(false)} className="text-harley-silver hover:text-white"><X className="w-4 h-4" /></button>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="space-y-0.5">
                          <label className="text-[10px] text-harley-silver uppercase font-semibold">Título de la Caravana</label>
                          <input
                            type="text" required placeholder="Ej. Ruta de la Patagonia - Mendoza"
                            value={convoyTitle} onChange={(e) => setConvoyTitle(e.target.value)}
                            className="w-full bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange rounded px-2.5 py-1.5 text-xs text-white placeholder-harley-silver focus:outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-0.5">
                            <label className="text-[10px] text-harley-silver uppercase font-semibold">Ciudad Origen</label>
                            <input
                              type="text" required placeholder="Ej. Mendoza"
                              value={convoyCity} onChange={(e) => setConvoyCity(e.target.value)}
                              className="w-full bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange rounded px-2.5 py-1.5 text-xs text-white placeholder-harley-silver focus:outline-none"
                            />
                          </div>
                          <div className="space-y-0.5">
                            <label className="text-[10px] text-harley-silver uppercase font-semibold">Hora de Salida</label>
                            <input
                              type="datetime-local" required
                              value={convoyTime} onChange={(e) => setConvoyTime(e.target.value)}
                              className="w-full bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange rounded px-2.5 py-1.5 text-xs text-white placeholder-harley-silver focus:outline-none"
                            />
                          </div>
                        </div>
                        <div className="space-y-0.5">
                          <label className="text-[10px] text-harley-silver uppercase font-semibold">Punto exacto de reunión</label>
                          <input
                            type="text" required placeholder="Ej. YPF Acceso Sur Km 10"
                            value={convoyMeetingPoint} onChange={(e) => setConvoyMeetingPoint(e.target.value)}
                            className="w-full bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange rounded px-2.5 py-1.5 text-xs text-white placeholder-harley-silver focus:outline-none"
                          />
                        </div>
                      </div>

                      <button
                        type="submit" disabled={submittingConvoy}
                        className="w-full py-2 bg-harley-orange hover:bg-harley-orange-bright text-white font-bold text-xs rounded-lg uppercase tracking-wider transition-colors shadow-glow-orange mt-2"
                      >
                        {submittingConvoy ? 'Creando...' : 'Armar Caravana'}
                      </button>
                    </form>
                  ) : (
                    <button
                      onClick={() => setIsCreatingConvoy(true)}
                      className="w-full py-3 border border-dashed border-harley-orange border-opacity-40 hover:border-opacity-100 bg-harley-orange bg-opacity-5 hover:bg-opacity-10 text-harley-orange font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 uppercase tracking-wider transition-all duration-200"
                    >
                      <Plus className="w-4 h-4" /> Armar Caravana desde mi Ciudad
                    </button>
                  )
                ) : (
                  <p className="text-xs text-harley-silver text-center py-2 italic">Inicia sesión en Mi Garage para unirte o crear caravanas.</p>
                )}

                {/* Convoys list */}
                {loadingConvoys ? (
                  <p className="text-xs text-harley-silver text-center">Cargando caravanas...</p>
                ) : convoys.length === 0 ? (
                  <div className="text-center py-10 bg-harley-dark bg-opacity-35 rounded-xl border border-white border-opacity-5 text-harley-silver space-y-1.5">
                    <Compass className="w-8 h-8 mx-auto opacity-20 text-harley-orange" />
                    <p className="text-xs font-bold text-white">No hay caravanas armadas</p>
                    <p className="text-[10px] max-w-xs mx-auto px-6">¡Sé el pionero y organiza el primer convoy de viaje desde tu zona!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {convoys.map(c => {
                      const isMember = currentUser ? c.member_ids.includes(currentUser.id) : false;
                      const isLeader = currentUser ? c.leader_id === currentUser.id : false;
                      
                      return (
                        <div key={c.id} className="p-4 bg-harley-dark border border-white border-opacity-5 hover:border-harley-orange/20 rounded-xl space-y-3.5 transition-all">
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <span className="inline-flex items-center text-[8px] font-bold text-harley-orange uppercase bg-harley-orange bg-opacity-10 border border-harley-orange/20 px-2 py-0.5 rounded tracking-widest">
                                Origen: {c.departure_city}
                              </span>
                              <h5 className="font-display font-bold text-sm text-white mt-1.5">{c.title}</h5>
                            </div>
                            <span className="text-[10px] font-semibold text-harley-silver flex items-center gap-1 bg-harley-dark-input px-2 py-1 rounded">
                              <Users className="w-3.5 h-3.5 text-harley-orange" /> {c.member_ids.length} riders
                            </span>
                          </div>

                          <div className="text-[11px] text-harley-silver space-y-1 border-l-2 border-harley-orange border-opacity-40 pl-3">
                            <p><strong>Líder:</strong> @{c.leader_name} {isLeader && '(Tú)'}</p>
                            <p><strong>Salida:</strong> {new Date(c.departure_time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</p>
                            <p><strong>Punto de encuentro:</strong> {c.meeting_point}</p>
                          </div>

                          {currentUser && !isLeader && (
                            <button
                              onClick={() => isMember ? handleLeaveConvoy(c.id) : handleJoinConvoy(c.id)}
                              className={`w-full py-2 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all ${
                                isMember
                                  ? 'bg-red-650 bg-opacity-15 border border-red-500/30 text-red-500 hover:bg-red-600 hover:text-white'
                                  : 'bg-harley-orange text-white hover:bg-harley-orange-bright shadow-glow-orange'
                              }`}
                            >
                              {isMember ? 'Bajarme del Grupo' : 'Sumarme al Grupo'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* RIGHT SIDE PANEL: Map */}
      <div className="flex-1 relative h-full rounded-2xl overflow-hidden border border-white border-opacity-5 bg-harley-dark flex flex-col">
        <div ref={mapContainerRef} className="absolute inset-0 z-0 w-full h-full" />
        
        {/* Map custom legend inside corner */}
        <div className="absolute bottom-4 left-4 z-[999] bg-black bg-opacity-80 backdrop-blur-md p-3.5 rounded-xl border border-white border-opacity-5 space-y-1.5 text-[10px] text-harley-silver pointer-events-auto">
          <p className="font-bold text-white uppercase text-[9px] tracking-wide border-b border-white border-opacity-5 pb-1">Referencias de Ruta</p>
          <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-harley-orange rounded-full shadow-glow-orange inline-block" /> Encuentros Oficiales</div>
          <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-red-600 rounded-full animate-ping inline-block" /> Auxilios SOS en Ruta</div>
        </div>

        {/* Selected encounter detail view overlay drawer */}
        {selectedEncounter && (
          <div className="absolute right-0 top-0 bottom-0 z-[1000] w-full sm:w-[480px] bg-harley-dark bg-opacity-95 backdrop-blur-md border-l border-white border-opacity-5 shadow-2xl flex flex-col h-full overflow-hidden transition-all duration-300">
            
            {/* Drawer Header */}
            <div className="p-4 bg-harley-dark-card border-b border-white border-opacity-5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-harley-orange bg-harley-orange bg-opacity-10 px-2.5 py-1 rounded">
                <MapPin className="w-3.5 h-3.5" /> {selectedEncounter.country.toUpperCase()}
              </span>
              
              {/* Pro Feature: Tab switches */}
              {selectedEncounter.status === 'active' && (
                <div className="flex bg-harley-dark p-0.5 rounded-lg border border-white border-opacity-5 text-[10px] font-bold">
                  <button
                    onClick={() => setDrawerTab('info')}
                    className={`px-3 py-1 rounded-md uppercase transition-colors ${drawerTab === 'info' ? 'bg-harley-orange text-white' : 'text-harley-silver hover:text-white'}`}
                  >
                    Detalles
                  </button>
                  <button
                    onClick={() => setDrawerTab('convoys')}
                    className={`px-3 py-1 rounded-md uppercase transition-colors flex items-center gap-1 ${drawerTab === 'convoys' ? 'bg-harley-orange text-white' : 'text-harley-silver hover:text-white'}`}
                  >
                    Caravanas <span className="px-1 bg-harley-dark-input rounded text-[8px] text-harley-orange">{convoys.length}</span>
                  </button>
                </div>
              )}

              <button 
                onClick={() => setSelectedEncounter(null)}
                className="p-1 hover:bg-harley-dark-input hover:text-white rounded text-harley-silver transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* TAB CONTENT: GENERAL INFO & REVIEWS */}
            {drawerTab === 'info' && (
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                {/* Event Banner */}
                <div className="relative rounded-2xl overflow-hidden h-44 border border-white border-opacity-5">
                  <img src={selectedEncounter.flyer_url} alt={selectedEncounter.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                  <h3 className="absolute bottom-4 left-4 font-display text-xl font-extrabold tracking-tight text-white pr-4">
                    {selectedEncounter.title}
                  </h3>
                </div>

                {/* Action Bar */}
                <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-harley-dark-input border border-white border-opacity-5">
                  <div>
                    <p className="text-[11px] text-harley-silver uppercase tracking-wider font-semibold">Organizado por</p>
                    <p className="text-sm font-bold text-white flex items-center gap-1">
                      🏍️ @{selectedEncounter.organizer_name}
                    </p>
                  </div>

                  {selectedEncounter.status === 'completed' ? (
                    <span className="px-4 py-2 rounded-lg bg-harley-dark border border-white border-opacity-10 text-xs font-bold uppercase tracking-wider text-harley-silver">
                      Rodada Finalizada
                    </span>
                  ) : (
                    <button
                      disabled={registering}
                      onClick={handleRegisterToggle}
                      className={`px-5 py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider transition-all duration-300 ${
                        isRegistered
                          ? 'bg-red-650 bg-opacity-25 border border-red-500 text-red-500 hover:bg-red-600 hover:text-white shadow-none'
                          : 'bg-harley-orange hover:bg-harley-orange-bright text-white shadow-glow-orange hover:scale-105'
                      }`}
                    >
                      {registering ? 'Procesando...' : isRegistered ? 'Bajarme' : 'Inscribirme'}
                    </button>
                  )}
                </div>

                {/* Event Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-harley-dark bg-opacity-50 rounded-xl border border-white border-opacity-5 space-y-1">
                    <span className="text-[10px] text-harley-silver uppercase font-semibold flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-harley-orange" /> Fechas
                    </span>
                    <p className="text-xs font-bold text-white">{selectedEncounter.start_date}</p>
                    <p className="text-[10px] text-harley-silver">al {selectedEncounter.end_date}</p>
                  </div>
                  <div className="p-3 bg-harley-dark bg-opacity-50 rounded-xl border border-white border-opacity-5 space-y-1">
                    <span className="text-[10px] text-harley-silver uppercase font-semibold flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-harley-orange" /> Capacidad
                    </span>
                    <p className="text-xs font-bold text-white">{selectedEncounter.attendee_count || 0} registrados</p>
                    <p className="text-[10px] text-harley-silver">de {selectedEncounter.capacity || 50} motos máx.</p>
                  </div>
                </div>

                <div className="space-y-1.5 p-3 bg-harley-dark bg-opacity-50 rounded-xl border border-white border-opacity-5">
                  <span className="text-[10px] text-harley-silver uppercase font-semibold">📍 Punto de Reunión</span>
                  <p className="text-xs font-bold text-white">{selectedEncounter.city}, {selectedEncounter.country}</p>
                  <p className="text-xs text-harley-silver">{selectedEncounter.address}</p>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <h4 className="font-display font-bold text-white text-base tracking-wide border-b border-white border-opacity-5 pb-2">Descripción del Viaje</h4>
                  <p className="text-sm text-harley-silver leading-relaxed font-sans">
                    {selectedEncounter.description}
                  </p>
                </div>

                {/* Quick Chat coordinate button */}
                {currentUser && currentUser.id !== selectedEncounter.organizer_id && (
                  <button
                    onClick={() => onNavigate('chat', { chatWith: selectedEncounter.organizer_id })}
                    className="w-full py-3 bg-harley-dark-input hover:bg-harley-gray text-white text-xs font-bold rounded-xl border border-white border-opacity-10 flex items-center justify-center gap-2 uppercase tracking-wider transition-colors duration-200"
                  >
                    <MessageSquare className="w-4 h-4 text-harley-orange" /> Contactar al Organizador
                  </button>
                )}

                {/* REVIEWS SECTION */}
                <div className="space-y-4 pt-4 border-t border-white border-opacity-5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display font-bold text-white text-base tracking-wide">Reseñas de Riders</h4>
                    {selectedEncounter.rating_avg && (
                      <span className="text-xs text-yellow-400 font-bold flex items-center gap-0.5 bg-yellow-400 bg-opacity-10 px-2 py-0.5 rounded border border-yellow-400 border-opacity-20">
                        ★ {selectedEncounter.rating_avg.toFixed(1)} / 5
                      </span>
                    )}
                  </div>

                  {/* Submitting review only if completed */}
                  {selectedEncounter.status === 'completed' && currentUser && isRegistered && (
                    <form onSubmit={handleReviewSubmit} className="bg-harley-dark-input p-4 rounded-xl border border-white border-opacity-5 space-y-3">
                      <p className="text-xs text-harley-silver font-semibold">¡Completaste esta rodada! Califícala:</p>
                      
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button key={star} type="button" onClick={() => setRating(star)} className="focus:outline-none">
                            <Star className={`w-5 h-5 ${star <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-harley-silver'}`} />
                          </button>
                        ))}
                      </div>

                      <textarea
                        placeholder="Escribe tu reseña motera... ¿cómo estuvo la organización, las curvas, el asado?"
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        rows={3}
                        className="w-full text-xs bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange rounded-lg p-2.5 text-white placeholder-harley-silver focus:outline-none"
                      />

                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="w-full py-2 bg-gradient-to-r from-harley-orange to-harley-orange-bright hover:from-harley-orange-bright hover:to-harley-orange text-white font-bold text-xs rounded-lg uppercase tracking-wider shadow-glow-orange transition-colors"
                      >
                        {submittingReview ? 'Publicando...' : 'Publicar Reseña'}
                      </button>
                    </form>
                  )}

                  {/* Reviews List */}
                  {loadingReviews ? (
                    <p className="text-xs text-harley-silver text-center">Cargando reseñas...</p>
                  ) : reviews.length === 0 ? (
                    <p className="text-xs text-harley-silver text-center py-6">Aún no hay reseñas. ¡Sé el primero en calificarlo!</p>
                  ) : (
                    <div className="space-y-3">
                      {reviews.map((rev) => (
                        <div key={rev.id} className="p-3 bg-harley-dark bg-opacity-30 rounded-xl border border-white border-opacity-5 space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full overflow-hidden shrink-0 border border-white border-opacity-10">
                                <img src={rev.avatar_url || 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=50'} alt={rev.username} className="w-full h-full object-cover" />
                              </div>
                              <span className="text-xs font-semibold text-white">@{rev.username}</span>
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-green-500 bg-opacity-10 border border-green-500 border-opacity-20 text-[8px] font-bold text-green-500 uppercase tracking-wider"><ShieldCheck className="w-2.5 h-2.5" /> Asistente</span>
                            </div>
                            <div className="flex items-center">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star key={star} className={`w-3.5 h-3.5 ${star <= rev.rating ? 'text-yellow-400 fill-yellow-400' : 'text-harley-silver opacity-20'}`} />
                              ))}
                            </div>
                          </div>
                          <p className="text-xs text-harley-silver leading-relaxed font-sans">{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PRO FEATURE TAB: COORDINATE CONVOYS (CARAVANAS) */}
            {drawerTab === 'convoys' && (
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                
                <div className="space-y-1">
                  <h4 className="font-display font-bold text-white text-base">Caravanas Oficiales</h4>
                  <p className="text-xs text-harley-silver leading-relaxed">
                    Viaja acompañado y seguro. Únete a una caravana de viaje que parta desde tu ciudad o crea una nueva para reclutar pilotos en tu ruta.
                  </p>
                </div>

                {currentUser ? (
                  isCreatingConvoy ? (
                    <form onSubmit={handleCreateConvoy} className="bg-harley-dark-input border border-white border-opacity-5 p-4 rounded-xl space-y-3 animate-fade-in">
                      <div className="flex justify-between items-center border-b border-white border-opacity-5 pb-2">
                        <span className="text-xs font-bold text-harley-orange uppercase">Nueva Caravana</span>
                        <button type="button" onClick={() => setIsCreatingConvoy(false)} className="text-harley-silver hover:text-white"><X className="w-4 h-4" /></button>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="space-y-0.5">
                          <label className="text-[10px] text-harley-silver uppercase font-semibold">Título de la Caravana</label>
                          <input
                            type="text" required placeholder="Ej. Ruta de la Patagonia - Mendoza"
                            value={convoyTitle} onChange={(e) => setConvoyTitle(e.target.value)}
                            className="w-full bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange rounded px-2.5 py-1.5 text-xs text-white placeholder-harley-silver focus:outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-0.5">
                            <label className="text-[10px] text-harley-silver uppercase font-semibold">Ciudad Origen</label>
                            <input
                              type="text" required placeholder="Ej. Mendoza"
                              value={convoyCity} onChange={(e) => setConvoyCity(e.target.value)}
                              className="w-full bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange rounded px-2.5 py-1.5 text-xs text-white placeholder-harley-silver focus:outline-none"
                            />
                          </div>
                          <div className="space-y-0.5">
                            <label className="text-[10px] text-harley-silver uppercase font-semibold">Hora de Salida</label>
                            <input
                              type="datetime-local" required
                              value={convoyTime} onChange={(e) => setConvoyTime(e.target.value)}
                              className="w-full bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange rounded px-2.5 py-1.5 text-xs text-white placeholder-harley-silver focus:outline-none"
                            />
                          </div>
                        </div>
                        <div className="space-y-0.5">
                          <label className="text-[10px] text-harley-silver uppercase font-semibold">Punto exacto de reunión</label>
                          <input
                            type="text" required placeholder="Ej. YPF Acceso Sur Km 10"
                            value={convoyMeetingPoint} onChange={(e) => setConvoyMeetingPoint(e.target.value)}
                            className="w-full bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange rounded px-2.5 py-1.5 text-xs text-white placeholder-harley-silver focus:outline-none"
                          />
                        </div>
                      </div>

                      <button
                        type="submit" disabled={submittingConvoy}
                        className="w-full py-2 bg-harley-orange hover:bg-harley-orange-bright text-white font-bold text-xs rounded-lg uppercase tracking-wider transition-colors shadow-glow-orange mt-2"
                      >
                        {submittingConvoy ? 'Creando...' : 'Armar Caravana'}
                      </button>
                    </form>
                  ) : (
                    <button
                      onClick={() => setIsCreatingConvoy(true)}
                      className="w-full py-3 border border-dashed border-harley-orange border-opacity-40 hover:border-opacity-100 bg-harley-orange bg-opacity-5 hover:bg-opacity-10 text-harley-orange font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 uppercase tracking-wider transition-all duration-200"
                    >
                      <Plus className="w-4 h-4" /> Armar Caravana desde mi Ciudad
                    </button>
                  )
                ) : (
                  <p className="text-xs text-harley-silver text-center py-2 italic">Inicia sesión en Mi Garage para unirte o crear caravanas.</p>
                )}

                {/* Convoys list */}
                {loadingConvoys ? (
                  <p className="text-xs text-harley-silver text-center">Cargando caravanas...</p>
                ) : convoys.length === 0 ? (
                  <div className="text-center py-10 bg-harley-dark bg-opacity-35 rounded-xl border border-white border-opacity-5 text-harley-silver space-y-1.5">
                    <Compass className="w-8 h-8 mx-auto opacity-20 text-harley-orange" />
                    <p className="text-xs font-bold text-white">No hay caravanas armadas</p>
                    <p className="text-[10px] max-w-xs mx-auto px-6">¡Sé el pionero y organiza el primer convoy de viaje desde tu zona!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {convoys.map(c => {
                      const isMember = currentUser ? c.member_ids.includes(currentUser.id) : false;
                      const isLeader = currentUser ? c.leader_id === currentUser.id : false;
                      
                      return (
                        <div key={c.id} className="p-4 bg-harley-dark border border-white border-opacity-5 hover:border-harley-orange/20 rounded-xl space-y-3.5 transition-all">
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <span className="inline-flex items-center text-[8px] font-bold text-harley-orange uppercase bg-harley-orange bg-opacity-10 border border-harley-orange/20 px-2 py-0.5 rounded tracking-widest">
                                Origen: {c.departure_city}
                              </span>
                              <h5 className="font-display font-bold text-sm text-white mt-1.5">{c.title}</h5>
                            </div>
                            <span className="text-[10px] font-semibold text-harley-silver flex items-center gap-1 bg-harley-dark-input px-2 py-1 rounded">
                              <Users className="w-3.5 h-3.5 text-harley-orange" /> {c.member_ids.length} riders
                            </span>
                          </div>

                          <div className="text-[11px] text-harley-silver space-y-1 border-l-2 border-harley-orange border-opacity-40 pl-3">
                            <p><strong>Líder:</strong> @{c.leader_name} {isLeader && '(Tú)'}</p>
                            <p><strong>Salida:</strong> {new Date(c.departure_time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</p>
                            <p><strong>Punto de encuentro:</strong> {c.meeting_point}</p>
                          </div>

                          {currentUser && !isLeader && (
                            <button
                              onClick={() => isMember ? handleLeaveConvoy(c.id) : handleJoinConvoy(c.id)}
                              className={`w-full py-2 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all ${
                                isMember
                                  ? 'bg-red-650 bg-opacity-15 border border-red-500/30 text-red-500 hover:bg-red-650/45 hover:text-white'
                                  : 'bg-harley-orange text-white hover:bg-harley-orange-bright shadow-glow-orange'
                              }`}
                            >
                              {isMember ? 'Bajarme del Grupo' : 'Sumarme al Grupo'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL: CREATE ENCOUNTER */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black bg-opacity-75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-harley-dark-card w-full max-w-4xl rounded-2xl border border-white border-opacity-10 shadow-2xl flex flex-col md:flex-row h-[90vh] md:h-[650px] overflow-hidden">
            
            {/* Creation Mini-Map picker */}
            <div className="w-full md:w-[45%] h-[200px] md:h-full relative border-b md:border-b-0 md:border-r border-white border-opacity-5 flex flex-col">
              <div className="p-4 bg-harley-dark bg-opacity-50 z-10 border-b border-white border-opacity-5">
                <h4 className="font-display font-bold text-white text-sm tracking-wide">📍 1. Ubicación en el Mapa</h4>
                <p className="text-[11px] text-harley-silver">Haz clic en el mapa de Sudamérica para marcar el punto exacto de reunión.</p>
              </div>
              <div id="mini-map" className="flex-1 w-full" />
              <div className="p-3 bg-harley-dark bg-opacity-50 z-10 border-t border-white border-opacity-5 grid grid-cols-2 gap-2 text-[10px] text-harley-silver font-semibold">
                <div>Lat: <span className="text-harley-orange font-bold font-mono">{newLat}</span></div>
                <div>Lng: <span className="text-harley-orange font-bold font-mono">{newLng}</span></div>
              </div>
            </div>

            {/* Creation Form Details */}
            <form onSubmit={handleCreateEncounter} className="flex-1 p-6 flex flex-col justify-between h-full overflow-y-auto space-y-4">
              <div className="flex items-center justify-between border-b border-white border-opacity-5 pb-3">
                <h3 className="font-display font-bold text-xl text-white">Publicar Encuentro Harley</h3>
                <button 
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="p-1 hover:bg-harley-dark-input rounded text-harley-silver"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 space-y-4">
                <div className="space-y-1">
                  <label className="text-[11px] text-harley-silver uppercase font-semibold">Nombre del Encuentro</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Ruta del Cuero y Cromo 2026"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-harley-silver uppercase font-semibold">Descripción del Evento</label>
                  <textarea
                    required
                    placeholder="Describe las rutas, cronograma, actividades, asado motero, etc."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    rows={3}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-xs text-white placeholder-harley-silver focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-harley-silver uppercase font-semibold">País</label>
                    <select
                      value={newCountry}
                      onChange={(e) => setNewCountry(e.target.value)}
                      className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                    >
                      <option value="Argentina">Argentina</option>
                      <option value="Brasil">Brasil</option>
                      <option value="Chile">Chile</option>
                      <option value="Colombia">Colombia</option>
                      <option value="Uruguay">Uruguay</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-harley-silver uppercase font-semibold">Ciudad</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Mendoza"
                      value={newCity}
                      onChange={(e) => setNewCity(e.target.value)}
                      className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-harley-silver uppercase font-semibold">Punto exacto de reunión (Dirección)</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Estación YPF Km 12 o Parque San Martín"
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-harley-silver uppercase font-semibold">Fecha de Inicio</label>
                    <input
                      type="date"
                      required
                      value={newStartDate}
                      onChange={(e) => setNewStartDate(e.target.value)}
                      className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-harley-silver uppercase font-semibold">Fecha de Fin</label>
                    <input
                      type="date"
                      required
                      value={newEndDate}
                      onChange={(e) => setNewEndDate(e.target.value)}
                      className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-harley-silver uppercase font-semibold">Motos Cupo Máximo</label>
                    <input
                      type="number"
                      value={newCapacity}
                      onChange={(e) => setNewCapacity(e.target.value)}
                      className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-harley-silver uppercase font-semibold">Flyer Imagen URL (Opcional)</label>
                    <input
                      type="url"
                      placeholder="Dejar vacío para afiche genérico"
                      value={newFlyerUrl}
                      onChange={(e) => setNewFlyerUrl(e.target.value)}
                      className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-harley-orange rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4 border-t border-white border-opacity-5">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="flex-1 py-3 bg-harley-dark-input hover:bg-harley-gray text-chrome font-bold text-xs rounded-xl uppercase tracking-wider border border-white border-opacity-10 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submittingEncounter}
                  className="flex-1 py-3 bg-gradient-to-r from-harley-orange to-harley-orange-bright hover:from-harley-orange-bright hover:to-harley-orange text-white font-bold text-xs rounded-xl uppercase tracking-wider shadow-glow-orange hover:scale-102 transition-all duration-300"
                >
                  {submittingEncounter ? 'Publicando...' : 'Publicar Ahora'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BROADCAST SOS ROUTE EMERGENCY */}
      {isCreateSOSModalOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black bg-opacity-75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-harley-dark-card w-full max-w-3xl rounded-2xl border border-white border-opacity-10 shadow-2xl flex flex-col md:flex-row h-[85vh] md:h-[500px] overflow-hidden">
            
            {/* Map location picker */}
            <div className="w-full md:w-[45%] h-[180px] md:h-full relative border-b md:border-b-0 md:border-r border-white border-opacity-5 flex flex-col">
              <div className="p-3.5 bg-harley-dark bg-opacity-50 z-10 border-b border-white border-opacity-5">
                <h4 className="font-display font-bold text-red-500 text-sm tracking-wide">⚠️ Auxilio SOS en Ruta</h4>
                <p className="text-[10px] text-harley-silver">Haz clic en el mapa para indicar el punto exacto donde te encuentras varado.</p>
              </div>
              <div id="sos-map" className="flex-1 w-full" />
              <div className="p-2 bg-harley-dark bg-opacity-50 z-10 border-t border-white border-opacity-5 grid grid-cols-2 gap-2 text-[9px] text-harley-silver font-semibold">
                <div>Lat: <span className="text-red-500 font-bold font-mono">{sosLat}</span></div>
                <div>Lng: <span className="text-red-500 font-bold font-mono">{sosLng}</span></div>
              </div>
            </div>

            {/* Emergency details form */}
            <form onSubmit={handleCreateSOSAlert} className="flex-1 p-6 flex flex-col justify-between h-full overflow-y-auto space-y-4">
              <div className="flex items-center justify-between border-b border-white border-opacity-5 pb-3">
                <h3 className="font-display font-bold text-lg text-white flex items-center gap-1.5"><AlertTriangle className="w-5 h-5 text-red-500" /> Transmitir SOS en Vivo</h3>
                <button 
                  type="button"
                  onClick={() => setIsCreateSOSModalOpen(false)}
                  className="p-1 hover:bg-harley-dark-input rounded text-harley-silver"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-grow space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] text-harley-silver uppercase font-semibold">Tipo de Emergencia</label>
                  <select
                    value={sosType}
                    onChange={(e) => setSosType(e.target.value as any)}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-red-500 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="mechanical">⚙️ Fallo Mecánico (Motor/Correa/Electricidad)</option>
                    <option value="puncture">🛞 Pinchadura / Neumático pinchado</option>
                    <option value="fuel">⛽ Falta de Nafta / Combustible</option>
                    <option value="medical">🚨 Asistencia Médica o Vial de Urgencia</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-harley-silver uppercase font-semibold">Detalle de la Ayuda Necesitada</label>
                  <textarea
                    required
                    placeholder="Ej: Pinché el neumático trasero en la autopista pasando la salida 12. Tengo un parche pero no tengo inflador. Agradezco ayuda o si alguien tiene remolque."
                    value={sosDesc}
                    onChange={(e) => setSosDesc(e.target.value)}
                    rows={4}
                    className="w-full bg-harley-dark-input border border-white border-opacity-5 focus:border-red-500 rounded-lg px-3 py-2 text-xs text-white placeholder-harley-silver focus:outline-none"
                  />
                </div>

                <div className="p-3 bg-red-950 bg-opacity-25 border border-red-500 border-opacity-20 rounded-xl">
                  <p className="text-[10px] text-red-400 font-bold leading-normal">
                    ⚠️ NOTA: Tu alerta será transmitida instantáneamente con tu geolocalización. Aparecerá en el mapa de todos los riders de la red con un marcador parpadeante y podrán abrir una frecuencia de chat privada contigo para acudir en tu auxilio.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 pt-3.5 border-t border-white border-opacity-5">
                <button
                  type="button"
                  onClick={() => setIsCreateSOSModalOpen(false)}
                  className="flex-1 py-2.5 bg-harley-dark-input hover:bg-harley-gray text-chrome font-bold text-xs rounded-lg uppercase tracking-wider border border-white border-opacity-10 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submittingSOS}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-lg uppercase tracking-wider transition-all duration-300 hover:scale-[1.02] shadow-lg shadow-red-950"
                >
                  {submittingSOS ? 'Transmitiendo...' : '¡Transmitir Auxilio SOS!'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default Encounters;
