import { supabase, isSupabaseConfigured } from './supabaseClient';
import type { Profile, Encounter, Registration, Review, Message, Convoy, RoadsideAlert } from '../types/types';

// ==========================================
// BACKEND CONFIGURATION
// ==========================================
const BACKEND_URL = 'http://localhost:3001/api';

// Safe wrapper for backend Express fetch requests
async function fetchFromBackend<T>(path: string, options?: RequestInit): Promise<T | null> {
  try {
    const token = localStorage.getItem('harley_auth_token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options?.headers as Record<string, string> || {})
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${BACKEND_URL}${path}`, {
      ...options,
      headers
    });
    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    // Graceful fallback to LocalStorage if Express server is not running
    console.warn(`[Neon Database] Fallback to LocalStorage. Backend call to ${path} failed:`, error);
    return null;
  }
}

// ==========================================
// SEED DATA FOR MOCK BACKEND (LOCALSTORAGE)
// ==========================================

const MOCK_PROFILES: Profile[] = [
  {
    id: 'a1c0ee56-1dfb-412c-b828-9189f1347c7b',
    username: 'Rafa_883',
    full_name: 'Rafael Rossi',
    avatar_url: 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=150&auto=format&fit=crop&q=80',
    motorcycle_model: 'Sportster Iron 883 (2021)',
    city: 'Mendoza',
    country: 'Argentina',
    bio: 'Apasionado de la ruta, el buen vino y los caminos sinuosos de montaña. ¡Buenas rutas a todos!',
    exhaust: 'Vance & Hines Shortshots Black',
    handlebars: 'Biltwell Tracker Low',
    seats: 'Saddlemen Step-Up Gripper',
    tires: 'Michelin Scorcher 31'
  },
  {
    id: 'b1c0ee56-1dfb-412c-b828-9189f1347c7c',
    username: 'Gabriela_RoadKing',
    full_name: 'Gabriela Silva',
    avatar_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    motorcycle_model: 'Road King Classic (2019)',
    city: 'São Paulo',
    country: 'Brasil',
    bio: 'Rider das estradas brasileiras e sul-americanas. Colecionando horizontes e quilômetros.',
    exhaust: 'Cobra Neighbor Haters Chrome',
    handlebars: 'Ape Hanger 14" Chrome',
    seats: 'Mustang Solo Touring Seat',
    tires: 'Dunlop D402 White Wall'
  },
  {
    id: 'c1c0ee56-1dfb-412c-b828-9189f1347c7d',
    username: 'Chano_FatBoy',
    full_name: 'Sebastián Méndez',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    motorcycle_model: 'Fat Boy 114 (2023)',
    city: 'Bariloche',
    country: 'Argentina',
    bio: 'Viento en la cara y motor en el alma. Recorriendo la Patagonia cada vez que se puede.',
    exhaust: 'Screamin Eagle Street Cannon',
    handlebars: 'Carlini Menace Ape 16"',
    seats: 'Danny Gray Airhawk',
    tires: 'Metzeler Cruisetec'
  },
  {
    id: 'd1c0ee56-1dfb-412c-b828-9189f1347c7e',
    username: 'Carlos_Rider',
    full_name: 'Carlos Mendoza',
    avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    motorcycle_model: 'Heritage Classic (2020)',
    city: 'Santiago',
    country: 'Chile',
    bio: 'Amante del cromo y de los cruces transandinos. Siempre listo para encender motores.',
    exhaust: 'Stock Chrome Duals',
    handlebars: 'Stock Mini-Ape',
    seats: 'Saddlemen Explorer',
    tires: 'Dunlop Harley-Davidson Series'
  }
];

const MOCK_ENCOUNTERS: Encounter[] = [
  {
    id: 'e1c0ee56-1dfb-412c-b828-9189f1347c7a',
    title: 'Ruta 40 Extrema: Bariloche a Ushuaia',
    description: 'El viaje definitivo para todo harlero. 12 días recorriendo la mítica Ruta 40, desafiando el viento patagónico, cruzando ríos de deshielo y asombrándonos con los glaciares hasta llegar al fin del mundo en Ushuaia. Incluye asados de camaradería, acampada organizada y hotel base.',
    country: 'Argentina',
    city: 'Bariloche',
    address: 'Centro Cívico de Bariloche',
    latitude: -41.1343,
    longitude: -71.3086,
    start_date: '2026-11-15',
    end_date: '2026-11-27',
    organizer_id: 'c1c0ee56-1dfb-412c-b828-9189f1347c7d',
    organizer_name: 'Chano_FatBoy',
    flyer_url: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=800&auto=format&fit=crop&q=80',
    capacity: 50,
    status: 'active'
  },
  {
    id: 'e1c0ee56-1dfb-412c-b828-9189f1347c7b',
    title: 'Serra do Rio do Rastro - Curvas en las Nubes',
    description: 'Ven a domar una de las carreteras más espectaculares y desafiantes del mundo. Un ascenso inolvidable por la Serra do Rio do Rastro en Santa Catarina, con sus impresionantes 284 curvas, precipicios imponentes y miradores increíbles. Por la noche, festejaremos con bandas de rock en vivo y gastronomía típica.',
    country: 'Brasil',
    city: 'Lauro Müller (SC)',
    address: 'Mirador da Serra do Rio do Rastro',
    latitude: -28.3842,
    longitude: -49.5517,
    start_date: '2026-10-02',
    end_date: '2026-10-04',
    organizer_id: 'b1c0ee56-1dfb-412c-b828-9189f1347c7c',
    organizer_name: 'Gabriela_RoadKing',
    flyer_url: 'https://images.unsplash.com/photo-1610642372651-fe6e7bc209ef?w=800&auto=format&fit=crop&q=80',
    capacity: 80,
    status: 'active'
  },
  {
    id: 'e1c0ee56-1dfb-412c-b828-9189f1347c7c',
    title: 'Cruces Transandinos: De la Cordillera a la Costa',
    description: 'Encuentro binacional de hermandad harlera chileno-argentina. Saldremos de la hermosa ciudad de Mendoza, subiremos por el imponente paso del Cristo Redentor / Los Libertadores a casi 3200 metros de altura, y descenderemos por los caracoles chilenos hasta llegar a las costas del Pacífico en Viña del Mar.',
    country: 'Chile',
    city: 'Santiago',
    address: 'Parque Bicentenario de Vitacura',
    latitude: -33.4019,
    longitude: -70.5982,
    start_date: '2026-12-08',
    end_date: '2026-12-11',
    organizer_id: 'd1c0ee56-1dfb-412c-b828-9189f1347c7e',
    organizer_name: 'Carlos_Rider',
    flyer_url: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=800&auto=format&fit=crop&q=80',
    capacity: 100,
    status: 'active'
  },
  {
    id: 'e1c0ee56-1dfb-412c-b828-9189f1347c7e',
    title: 'Encuentro Harley del Eje Cafetero',
    description: 'Hermosa caravana por el corazón de Colombia, recorriendo los verdes valles cafeteros, pueblos coloridos como Salento y el Valle de Cocora con sus gigantescas palmas de cera. Haremos degustaciones de café de especialidad y paradas en espectaculares fincas coloniales. ¡Puro cromo y aroma a café!',
    country: 'Colombia',
    city: 'Salento',
    address: 'Plaza Bolívar de Salento',
    latitude: 4.6375,
    longitude: -75.5703,
    start_date: '2026-09-18',
    end_date: '2026-09-20',
    organizer_id: 'a1c0ee56-1dfb-412c-b828-9189f1347c7b',
    organizer_name: 'Rafa_883',
    flyer_url: 'https://images.unsplash.com/photo-1471440671318-55dddde7a76a?w=800&auto=format&fit=crop&q=80',
    capacity: 40,
    status: 'active'
  },
  {
    id: 'e1c0ee56-1dfb-412c-b828-9189f1347c7d',
    title: 'I Encuentro Sudamericano de Hermandad Harlero (2025)',
    description: 'Un encuentro épico realizado el año pasado en Punta del Este, Uruguay, reuniendo a más de 300 motos de todo el continente. Rodamos por la costa, tuvimos espectáculos de acrobacias, cena show de gala y entrega de parches oficiales del encuentro.',
    country: 'Uruguay',
    city: 'Punta del Este',
    address: 'Puerto de Punta del Este',
    latitude: -34.9656,
    longitude: -54.9497,
    start_date: '2025-03-12',
    end_date: '2025-03-15',
    organizer_id: 'b1c0ee56-1dfb-412c-b828-9189f1347c7c',
    organizer_name: 'Gabriela_RoadKing',
    flyer_url: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=80',
    capacity: 300,
    status: 'completed'
  }
];

const MOCK_REGISTRATIONS: Registration[] = [
  { id: 'reg-1', user_id: 'a1c0ee56-1dfb-412c-b828-9189f1347c7b', encounter_id: 'e1c0ee56-1dfb-412c-b828-9189f1347c7a', status: 'registered', registered_at: '2026-04-12T10:30:00Z' },
  { id: 'reg-2', user_id: 'b1c0ee56-1dfb-412c-b828-9189f1347c7c', encounter_id: 'e1c0ee56-1dfb-412c-b828-9189f1347c7a', status: 'registered', registered_at: '2026-04-13T14:22:00Z' },
  { id: 'reg-3', user_id: 'a1c0ee56-1dfb-412c-b828-9189f1347c7b', encounter_id: 'e1c0ee56-1dfb-412c-b828-9189f1347c7d', status: 'attended', registered_at: '2025-01-20T11:00:00Z' },
  { id: 'reg-4', user_id: 'd1c0ee56-1dfb-412c-b828-9189f1347c7e', encounter_id: 'e1c0ee56-1dfb-412c-b828-9189f1347c7d', status: 'attended', registered_at: '2025-01-18T16:45:00Z' }
];

const MOCK_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    user_id: 'a1c0ee56-1dfb-412c-b828-9189f1347c7b',
    username: 'Rafa_883',
    avatar_url: 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=150&auto=format&fit=crop&q=80',
    encounter_id: 'e1c0ee56-1dfb-412c-b828-9189f1347c7d',
    rating: 5,
    comment: '¡Un encuentro legendario! La organización en Punta del Este fue perfecta, la ruta costera inolvidable y el ambiente inmejorable. El año que viene repito seguro.',
    image_urls: ['https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=400&auto=format&fit=crop&q=80'],
    created_at: '2025-03-16T10:00:00Z'
  },
  {
    id: 'rev-2',
    user_id: 'd1c0ee56-1dfb-412c-b828-9189f1347c7e',
    username: 'Carlos_Rider',
    avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    encounter_id: 'e1c0ee56-1dfb-412c-b828-9189f1347c7d',
    rating: 4,
    comment: 'Excelente rodada grupal y muy buenas bandas. El clima acompañó bárbaro. Lo único a mejorar fue la velocidad del ingreso al predio del puerto el primer día.',
    image_urls: [],
    created_at: '2025-03-16T15:20:00Z'
  }
];

const MOCK_MESSAGES: Message[] = [
  { id: 'msg-1', sender_id: 'a1c0ee56-1dfb-412c-b828-9189f1347c7b', receiver_id: 'c1c0ee56-1dfb-412c-b828-9189f1347c7d', content: '¡Hola Chano! ¿Cómo va? Vi tu ruta para el encuentro de Bariloche a Ushuaia. ¡Está espectacular!', is_read: true, created_at: '2026-05-20T10:00:00Z' },
  { id: 'msg-2', sender_id: 'c1c0ee56-1dfb-412c-b828-9189f1347c7d', receiver_id: 'a1c0ee56-1dfb-412c-b828-9189f1347c7b', content: '¡Hola Rafa! Qué gusto saludarte. Sí, es un sueño hecho realidad. ¿Te vas a sumar con la Iron?', is_read: true, created_at: '2026-05-20T10:15:00Z' },
  { id: 'msg-3', sender_id: 'a1c0ee56-1dfb-412c-b828-9189f1347c7b', receiver_id: 'c1c0ee56-1dfb-412c-b828-9189f1347c7d', content: '¡Seguro que sí! Ya me inscribí. ¿Están coordinando caravanas para viajar desde el norte o nos juntamos directo en Bariloche?', is_read: false, created_at: '2026-05-20T10:20:00Z' }
];

const MOCK_CONVOYS: Convoy[] = [
  {
    id: 'conv-1',
    encounter_id: 'e1c0ee56-1dfb-412c-b828-9189f1347c7a',
    title: 'Caravana de Cuyo (Ruta 40)',
    departure_city: 'Mendoza',
    departure_time: '2026-11-14T08:00',
    meeting_point: 'Estación de Servicio Acceso Sur YPF',
    leader_id: 'a1c0ee56-1dfb-412c-b828-9189f1347c7b',
    leader_name: 'Rafa_883',
    member_ids: ['a1c0ee56-1dfb-412c-b828-9189f1347c7b', 'b1c0ee56-1dfb-412c-b828-9189f1347c7c']
  },
  {
    id: 'conv-2',
    encounter_id: 'e1c0ee56-1dfb-412c-b828-9189f1347c7a',
    title: 'Riders Patagónicos',
    departure_city: 'Bariloche',
    departure_time: '2026-11-15T09:00',
    meeting_point: 'Centro Cívico de Bariloche',
    leader_id: 'c1c0ee56-1dfb-412c-b828-9189f1347c7d',
    leader_name: 'Chano_FatBoy',
    member_ids: ['c1c0ee56-1dfb-412c-b828-9189f1347c7d']
  }
];

const MOCK_ALERTS: RoadsideAlert[] = [
  {
    id: 'alt-1',
    user_id: 'd1c0ee56-1dfb-412c-b828-9189f1347c7e',
    username: 'Carlos_Rider',
    avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    latitude: -32.8901,
    longitude: -68.8440,
    alert_type: 'puncture',
    description: 'Pinchadura de rueda trasera saliendo de Potrerillos hacia Mendoza. Tengo parches pero necesito un inflador de alta presión o ayuda de remolque para llegar.',
    status: 'active',
    created_at: new Date().toISOString()
  }
];

// Helper to initialize local storage mock data if empty
const initializeLocalStorage = () => {
  if (!localStorage.getItem('harley_profiles')) {
    localStorage.setItem('harley_profiles', JSON.stringify(MOCK_PROFILES));
  }
  if (!localStorage.getItem('harley_encounters')) {
    localStorage.setItem('harley_encounters', JSON.stringify(MOCK_ENCOUNTERS));
  }
  if (!localStorage.getItem('harley_registrations')) {
    localStorage.setItem('harley_registrations', JSON.stringify(MOCK_REGISTRATIONS));
  }
  if (!localStorage.getItem('harley_reviews')) {
    localStorage.setItem('harley_reviews', JSON.stringify(MOCK_REVIEWS));
  }
  if (!localStorage.getItem('harley_messages')) {
    localStorage.setItem('harley_messages', JSON.stringify(MOCK_MESSAGES));
  }
  if (!localStorage.getItem('harley_convoys')) {
    localStorage.setItem('harley_convoys', JSON.stringify(MOCK_CONVOYS));
  }
  if (!localStorage.getItem('harley_alerts')) {
    localStorage.setItem('harley_alerts', JSON.stringify(MOCK_ALERTS));
  }
  // Set a default logged in user if not set
  if (!localStorage.getItem('harley_current_user')) {
    // We default log-in Rafa Rossi (a1c0ee56-1dfb-412c-b828-9189f1347c7b) for mock purposes
    localStorage.setItem('harley_current_user', JSON.stringify(MOCK_PROFILES[0]));
  }
};

// ==========================================
// EXPORTED INTEGRATED DATA SERVICE
// ==========================================

export const dataService = {
  
  // ----------------------------------------
  // AUTHENTICATION SERVICES
  // ----------------------------------------
  
  async getCurrentUser(): Promise<Profile | null> {
    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
        
      if (error) return null;
      return data as Profile;
    } else {
      initializeLocalStorage();
      const userStr = localStorage.getItem('harley_current_user');
      if (!userStr) return null;
      const localUser = JSON.parse(userStr) as Profile;
      
      // Attempt to refresh profile details from active Neon database
      const serverProfiles = await fetchFromBackend<Profile[]>('/profiles');
      if (serverProfiles) {
        const matching = serverProfiles.find(p => p.id === localUser.id);
        if (matching) {
          localStorage.setItem('harley_current_user', JSON.stringify(matching));
          return matching;
        }
      }
      return localUser;
    }
  },

  async loginMockUser(profileId: string): Promise<Profile> {
    initializeLocalStorage();
    
    // Attempt to pull latest from backend first
    const serverProfiles = await fetchFromBackend<Profile[]>('/profiles');
    if (serverProfiles) {
      const selected = serverProfiles.find(p => p.id === profileId);
      if (selected) {
        localStorage.setItem('harley_current_user', JSON.stringify(selected));
        // Seed mock token for simulator
        localStorage.setItem('harley_auth_token', 'mock-simulator-token');
        return selected;
      }
    }
    
    // Local fallback
    const profiles: Profile[] = JSON.parse(localStorage.getItem('harley_profiles') || '[]');
    const selected = profiles.find(p => p.id === profileId) || profiles[0];
    localStorage.setItem('harley_current_user', JSON.stringify(selected));
    return selected;
  },

  async register(email: string, password: string, username: string, fullName: string, details?: Partial<Profile>): Promise<{ user: Profile; token: string }> {
    const response = await fetchFromBackend<{ user: Profile; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        username,
        full_name: fullName,
        ...details
      })
    });
    
    if (!response) {
      // Offline fallback: simulate account creation in LocalStorage
      initializeLocalStorage();
      const profiles: Profile[] = JSON.parse(localStorage.getItem('harley_profiles') || '[]');
      const emailCheck = profiles.find(p => p.email === email);
      if (emailCheck) throw new Error('El correo electrónico ya está registrado.');
      const userCheck = profiles.find(p => p.username === username);
      if (userCheck) throw new Error('El apodo harlero ya está en uso.');
      
      const newProfile: Profile = {
        id: `user-${Date.now()}`,
        username,
        full_name: fullName,
        avatar_url: `https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=150`,
        motorcycle_model: details?.motorcycle_model || '',
        city: details?.city || '',
        country: details?.country || '',
        bio: details?.bio || '',
        exhaust: details?.exhaust || '',
        handlebars: details?.handlebars || '',
        seats: details?.seats || '',
        tires: details?.tires || '',
        email
      };
      
      profiles.push(newProfile);
      localStorage.setItem('harley_profiles', JSON.stringify(profiles));
      localStorage.setItem('harley_current_user', JSON.stringify(newProfile));
      localStorage.setItem('harley_auth_token', 'mock-offline-token');
      return { user: newProfile, token: 'mock-offline-token' };
    }
    
    // Success: save token and user
    localStorage.setItem('harley_auth_token', response.token);
    localStorage.setItem('harley_current_user', JSON.stringify(response.user));
    
    // Also save in local mock store to maintain sync
    const profiles: Profile[] = JSON.parse(localStorage.getItem('harley_profiles') || '[]');
    if (!profiles.some(p => p.id === response.user.id)) {
      profiles.push(response.user);
      localStorage.setItem('harley_profiles', JSON.stringify(profiles));
    }
    
    return response;
  },

  async login(email: string, password: string): Promise<{ user: Profile; token: string }> {
    const response = await fetchFromBackend<{ user: Profile; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    
    if (!response) {
      // Offline fallback: check in LocalStorage
      initializeLocalStorage();
      const profiles: Profile[] = JSON.parse(localStorage.getItem('harley_profiles') || '[]');
      // For mock users, let them log in with password 'password123' or any password if they have a mail!
      const user = profiles.find(p => p.email === email || (email === 'rafa@harleros.com' && p.username === 'Rafa_883') || (email === 'gaby@harleros.com' && p.username === 'Gabriela_RoadKing') || (email === 'chano@harleros.com' && p.username === 'Chano_FatBoy'));
      
      if (!user) {
        throw new Error('Credenciales inválidas (usuario no encontrado).');
      }
      
      localStorage.setItem('harley_current_user', JSON.stringify(user));
      localStorage.setItem('harley_auth_token', 'mock-offline-token');
      return { user, token: 'mock-offline-token' };
    }
    
    // Success
    localStorage.setItem('harley_auth_token', response.token);
    localStorage.setItem('harley_current_user', JSON.stringify(response.user));
    
    return response;
  },
  
  logout() {
    localStorage.removeItem('harley_auth_token');
    localStorage.removeItem('harley_current_user');
  },

  async updateProfile(profile: Profile): Promise<Profile> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .upsert(profile)
        .select()
        .single();
      if (error) throw error;
      return data as Profile;
    } else {
      // Send updates to Express backend first
      const serverUpdated = await fetchFromBackend<Profile>('/profiles', {
        method: 'POST',
        body: JSON.stringify(profile)
      });
      
      // Update LocalStorage in parallel for resilience
      initializeLocalStorage();
      const profiles: Profile[] = JSON.parse(localStorage.getItem('harley_profiles') || '[]');
      const index = profiles.findIndex(p => p.id === profile.id);
      if (index >= 0) {
        profiles[index] = { ...profiles[index], ...profile };
      } else {
        profiles.push(profile);
      }
      localStorage.setItem('harley_profiles', JSON.stringify(profiles));
      localStorage.setItem('harley_current_user', JSON.stringify(profile));
      
      return serverUpdated || profile;
    }
  },

  async getAllProfiles(): Promise<Profile[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('profiles').select('*');
      if (error) throw error;
      return data as Profile[];
    } else {
      const serverProfiles = await fetchFromBackend<Profile[]>('/profiles');
      if (serverProfiles && serverProfiles.length > 0) {
        // Sync locally
        localStorage.setItem('harley_profiles', JSON.stringify(serverProfiles));
        return serverProfiles;
      }
      
      initializeLocalStorage();
      return JSON.parse(localStorage.getItem('harley_profiles') || '[]');
    }
  },

  // ----------------------------------------
  // ENCOUNTER SERVICES
  // ----------------------------------------

  async getEncounters(): Promise<Encounter[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('encounters')
        .select(`
          *,
          profiles:organizer_id (username)
        `)
        .order('start_date', { ascending: true });
        
      if (error) throw error;
      
      return data.map(item => ({
        ...item,
        organizer_name: item.profiles?.username || 'Anónimo'
      })) as Encounter[];
    } else {
      const serverEncounters = await fetchFromBackend<Encounter[]>('/encounters');
      if (serverEncounters && serverEncounters.length > 0) {
        // Synchronize our local collection
        localStorage.setItem('harley_encounters', JSON.stringify(serverEncounters));
        return serverEncounters;
      }

      initializeLocalStorage();
      const encounters: Encounter[] = JSON.parse(localStorage.getItem('harley_encounters') || '[]');
      const profiles: Profile[] = JSON.parse(localStorage.getItem('harley_profiles') || '[]');
      const registrations: Registration[] = JSON.parse(localStorage.getItem('harley_registrations') || '[]');
      const reviews: Review[] = JSON.parse(localStorage.getItem('harley_reviews') || '[]');
      
      return encounters.map(enc => {
        const organizer = profiles.find(p => p.id === enc.organizer_id);
        const count = registrations.filter(r => r.encounter_id === enc.id && r.status === 'registered').length;
        const encReviews = reviews.filter(r => r.encounter_id === enc.id);
        const ratingAvg = encReviews.length > 0 
          ? encReviews.reduce((sum, r) => sum + r.rating, 0) / encReviews.length 
          : undefined;
          
        return {
          ...enc,
          organizer_name: organizer ? organizer.username : enc.organizer_name || 'Rider',
          attendee_count: count,
          rating_avg: ratingAvg
        };
      });
    }
  },

  async createEncounter(encounter: Omit<Encounter, 'id' | 'created_at'>): Promise<Encounter> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('encounters')
        .insert(encounter)
        .select()
        .single();
      if (error) throw error;
      return data as Encounter;
    } else {
      // Save on Neon through Express backend
      const serverCreated = await fetchFromBackend<Encounter>('/encounters', {
        method: 'POST',
        body: JSON.stringify(encounter)
      });

      initializeLocalStorage();
      const encounters: Encounter[] = JSON.parse(localStorage.getItem('harley_encounters') || '[]');
      const newEncounter: Encounter = serverCreated || {
        ...encounter,
        id: `enc-${Date.now()}`,
        created_at: new Date().toISOString()
      };
      encounters.push(newEncounter);
      localStorage.setItem('harley_encounters', JSON.stringify(encounters));
      return newEncounter;
    }
  },

  // ----------------------------------------
  // REGISTRATION SERVICES
  // ----------------------------------------

  async getRegistrationsForUser(userId: string): Promise<Registration[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('registrations')
        .select('*')
        .eq('user_id', userId);
      if (error) throw error;
      return data as Registration[];
    } else {
      const serverRegistrations = await fetchFromBackend<Registration[]>(`/registrations/${userId}`);
      if (serverRegistrations) {
        return serverRegistrations;
      }
      
      initializeLocalStorage();
      const registrations: Registration[] = JSON.parse(localStorage.getItem('harley_registrations') || '[]');
      return registrations.filter(r => r.user_id === userId);
    }
  },

  async registerForEncounter(userId: string, encounterId: string): Promise<Registration> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('registrations')
        .insert({ user_id: userId, encounter_id: encounterId, status: 'registered' })
        .select()
        .single();
      if (error) throw error;
      return data as Registration;
    } else {
      const serverCreated = await fetchFromBackend<Registration>('/registrations', {
        method: 'POST',
        body: JSON.stringify({ user_id: userId, encounter_id: encounterId })
      });

      initializeLocalStorage();
      const registrations: Registration[] = JSON.parse(localStorage.getItem('harley_registrations') || '[]');
      
      // Update local storage representation
      const existingIndex = registrations.findIndex(r => r.user_id === userId && r.encounter_id === encounterId);
      let targetReg: Registration;
      
      if (existingIndex >= 0) {
        registrations[existingIndex].status = 'registered';
        targetReg = registrations[existingIndex];
      } else {
        targetReg = serverCreated || {
          id: `reg-${Date.now()}`,
          user_id: userId,
          encounter_id: encounterId,
          status: 'registered',
          registered_at: new Date().toISOString()
        };
        registrations.push(targetReg);
      }
      
      localStorage.setItem('harley_registrations', JSON.stringify(registrations));
      return targetReg;
    }
  },

  async cancelRegistration(userId: string, encounterId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('registrations')
        .delete()
        .eq('user_id', userId)
        .eq('encounter_id', encounterId);
      if (error) throw error;
    } else {
      await fetchFromBackend<{ success: boolean }>('/registrations', {
        method: 'DELETE',
        body: JSON.stringify({ user_id: userId, encounter_id: encounterId })
      });

      initializeLocalStorage();
      let registrations: Registration[] = JSON.parse(localStorage.getItem('harley_registrations') || '[]');
      registrations = registrations.filter(r => !(r.user_id === userId && r.encounter_id === encounterId));
      localStorage.setItem('harley_registrations', JSON.stringify(registrations));
    }
  },

  // ----------------------------------------
  // REVIEW SERVICES
  // ----------------------------------------

  async getReviewsForEncounter(encounterId: string): Promise<Review[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          *,
          profiles:user_id (username, avatar_url)
        `)
        .eq('encounter_id', encounterId)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      
      return data.map(item => ({
        ...item,
        username: item.profiles?.username || 'Rider',
        avatar_url: item.profiles?.avatar_url
      })) as Review[];
    } else {
      const serverReviews = await fetchFromBackend<Review[]>(`/reviews/${encounterId}`);
      if (serverReviews) {
        return serverReviews;
      }

      initializeLocalStorage();
      const reviews: Review[] = JSON.parse(localStorage.getItem('harley_reviews') || '[]');
      return reviews.filter(r => r.encounter_id === encounterId);
    }
  },

  async addReview(review: Omit<Review, 'id' | 'created_at'>): Promise<Review> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('reviews')
        .insert(review)
        .select()
        .single();
      if (error) throw error;
      return data as Review;
    } else {
      const serverCreated = await fetchFromBackend<Review>('/reviews', {
        method: 'POST',
        body: JSON.stringify(review)
      });

      initializeLocalStorage();
      const reviews: Review[] = JSON.parse(localStorage.getItem('harley_reviews') || '[]');
      const newReview: Review = serverCreated || {
        ...review,
        id: `rev-${Date.now()}`,
        created_at: new Date().toISOString()
      };
      reviews.push(newReview);
      localStorage.setItem('harley_reviews', JSON.stringify(reviews));
      return newReview;
    }
  },

  // ----------------------------------------
  // CHAT / MESSAGING SERVICES
  // ----------------------------------------

  async getMessages(userA: string, userB: string): Promise<Message[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${userA},receiver_id.eq.${userB}),and(sender_id.eq.${userB},receiver_id.eq.${userA})`)
        .order('created_at', { ascending: true });
        
      if (error) throw error;
      return data as Message[];
    } else {
      const serverMessages = await fetchFromBackend<Message[]>(`/messages?userA=${userA}&userB=${userB}`);
      if (serverMessages) {
        return serverMessages;
      }

      initializeLocalStorage();
      const messages: Message[] = JSON.parse(localStorage.getItem('harley_messages') || '[]');
      return messages
        .filter(m => (m.sender_id === userA && m.receiver_id === userB) || (m.sender_id === userB && m.receiver_id === userA))
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    }
  },

  async sendMessage(senderId: string, receiverId: string, content: string): Promise<Message> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('messages')
        .insert({ sender_id: senderId, receiver_id: receiverId, content, is_read: false })
        .select()
        .single();
      if (error) throw error;
      return data as Message;
    } else {
      const serverCreated = await fetchFromBackend<Message>('/messages', {
        method: 'POST',
        body: JSON.stringify({ sender_id: senderId, receiver_id: receiverId, content })
      });

      initializeLocalStorage();
      const messages: Message[] = JSON.parse(localStorage.getItem('harley_messages') || '[]');
      const newMsg: Message = serverCreated || {
        id: `msg-${Date.now()}`,
        sender_id: senderId,
        receiver_id: receiverId,
        content,
        is_read: false,
        created_at: new Date().toISOString()
      };
      messages.push(newMsg);
      localStorage.setItem('harley_messages', JSON.stringify(messages));
      
      // Auto-responder simulation for mock users (so the chat is reactive & responsive!)
      const chanoId = 'c1c0ee56-1dfb-412c-b828-9189f1347c7d';
      const gabyId = 'b1c0ee56-1dfb-412c-b828-9189f1347c7c';
      const rafaId = 'a1c0ee56-1dfb-412c-b828-9189f1347c7b';

      if (receiverId === chanoId) {
        setTimeout(() => {
          this.sendMockReply(chanoId, senderId, '¡Buenísimo, colega! Te esperamos listos con las motos cargadas. ¡La Patagonia tiene las mejores rutas para exprimir esas Harley! 🏍️💨');
        }, 1500);
      } else if (receiverId === gabyId) {
        setTimeout(() => {
          this.sendMockReply(gabyId, senderId, 'Olá! Que ótimo falar com você. O trajeto pela serra vai ser espetacular! Abraços e boa viagem!');
        }, 1500);
      } else if (receiverId === rafaId) {
        setTimeout(() => {
          this.sendMockReply(rafaId, senderId, '¡Hola! Nos juntamos el sábado temprano para salir en caravana. ¡Carga nafta y nos vemos en la ruta!');
        }, 1500);
      }
      
      return newMsg;
    }
  },

  // Helper for simulated interactive replies
  async sendMockReply(senderId: string, receiverId: string, content: string) {
    const serverCreated = await fetchFromBackend<Message>('/messages', {
      method: 'POST',
      body: JSON.stringify({ sender_id: senderId, receiver_id: receiverId, content })
    });

    const messages: Message[] = JSON.parse(localStorage.getItem('harley_messages') || '[]');
    const newMsg: Message = serverCreated || {
      id: `msg-${Date.now()}`,
      sender_id: senderId,
      receiver_id: receiverId,
      content,
      is_read: false,
      created_at: new Date().toISOString()
    };
    messages.push(newMsg);
    localStorage.setItem('harley_messages', JSON.stringify(messages));
    
    // Dispatch an event to notify active UI listeners that a new message arrived
    window.dispatchEvent(new CustomEvent('harley_new_message', { detail: newMsg }));
  },

  // ----------------------------------------
  // CONVOY (CARAVANAS) SERVICES
  // ----------------------------------------

  async getConvoysForEncounter(encounterId: string): Promise<Convoy[]> {
    const serverConvoys = await fetchFromBackend<Convoy[]>(`/convoys/${encounterId}`);
    if (serverConvoys) {
      // Sync locally
      localStorage.setItem('harley_convoys', JSON.stringify(serverConvoys));
      return serverConvoys;
    }

    initializeLocalStorage();
    const convoys: Convoy[] = JSON.parse(localStorage.getItem('harley_convoys') || '[]');
    return convoys.filter(c => c.encounter_id === encounterId);
  },

  async createConvoy(convoy: Omit<Convoy, 'id' | 'member_ids'>): Promise<Convoy> {
    const serverCreated = await fetchFromBackend<Convoy>('/convoys', {
      method: 'POST',
      body: JSON.stringify(convoy)
    });

    initializeLocalStorage();
    const convoys: Convoy[] = JSON.parse(localStorage.getItem('harley_convoys') || '[]');
    const newConvoy: Convoy = serverCreated || {
      ...convoy,
      id: `conv-${Date.now()}`,
      member_ids: [convoy.leader_id]
    };
    convoys.push(newConvoy);
    localStorage.setItem('harley_convoys', JSON.stringify(convoys));
    return newConvoy;
  },

  async joinConvoy(userId: string, convoyId: string): Promise<void> {
    await fetchFromBackend<{ success: boolean }>('/convoys/join', {
      method: 'POST',
      body: JSON.stringify({ userId, convoyId })
    });

    initializeLocalStorage();
    const convoys: Convoy[] = JSON.parse(localStorage.getItem('harley_convoys') || '[]');
    const convoy = convoys.find(c => c.id === convoyId);
    if (convoy && !convoy.member_ids.includes(userId)) {
      convoy.member_ids.push(userId);
      localStorage.setItem('harley_convoys', JSON.stringify(convoys));
    }
  },

  async leaveConvoy(userId: string, convoyId: string): Promise<void> {
    await fetchFromBackend<{ success: boolean }>('/convoys/leave', {
      method: 'POST',
      body: JSON.stringify({ userId, convoyId })
    });

    initializeLocalStorage();
    const convoys: Convoy[] = JSON.parse(localStorage.getItem('harley_convoys') || '[]');
    const convoy = convoys.find(c => c.id === convoyId);
    if (convoy) {
      convoy.member_ids = convoy.member_ids.filter(id => id !== userId);
      localStorage.setItem('harley_convoys', JSON.stringify(convoys));
    }
  },

  // ----------------------------------------
  // ROADSIDE SOS ALERTS SERVICES
  // ----------------------------------------

  async getRoadsideAlerts(): Promise<RoadsideAlert[]> {
    const serverAlerts = await fetchFromBackend<RoadsideAlert[]>('/alerts');
    if (serverAlerts) {
      // Sync locally
      localStorage.setItem('harley_alerts', JSON.stringify(serverAlerts));
      return serverAlerts;
    }

    initializeLocalStorage();
    const alerts: RoadsideAlert[] = JSON.parse(localStorage.getItem('harley_alerts') || '[]');
    return alerts.filter(a => a.status === 'active');
  },

  async createRoadsideAlert(alert: Omit<RoadsideAlert, 'id' | 'created_at' | 'status'>): Promise<RoadsideAlert> {
    const serverCreated = await fetchFromBackend<RoadsideAlert>('/alerts', {
      method: 'POST',
      body: JSON.stringify(alert)
    });

    initializeLocalStorage();
    const alerts: RoadsideAlert[] = JSON.parse(localStorage.getItem('harley_alerts') || '[]');
    const newAlert: RoadsideAlert = serverCreated || {
      ...alert,
      id: `alt-${Date.now()}`,
      status: 'active',
      created_at: new Date().toISOString()
    };
    alerts.push(newAlert);
    localStorage.setItem('harley_alerts', JSON.stringify(alerts));
    return newAlert;
  },

  async resolveRoadsideAlert(alertId: string): Promise<void> {
    await fetchFromBackend<{ success: boolean }>('/alerts/resolve', {
      method: 'POST',
      body: JSON.stringify({ alertId })
    });

    initializeLocalStorage();
    const alerts: RoadsideAlert[] = JSON.parse(localStorage.getItem('harley_alerts') || '[]');
    const alert = alerts.find(a => a.id === alertId);
    if (alert) {
      alert.status = 'resolved';
      localStorage.setItem('harley_alerts', JSON.stringify(alerts));
    }
  }
};

export default dataService;
