export interface Profile {
  id: string;
  username: string;
  full_name: string;
  avatar_url?: string;
  motorcycle_model: string;
  city: string;
  country: string;
  bio?: string;
  updated_at?: string;
  exhaust?: string;
  handlebars?: string;
  seats?: string;
  tires?: string;
  email?: string;
}

export interface Encounter {
  id: string;
  title: string;
  description: string;
  country: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  start_date: string;
  end_date: string;
  organizer_id: string;
  organizer_name?: string;
  flyer_url?: string;
  capacity?: number;
  status: 'active' | 'completed' | 'cancelled';
  created_at?: string;
  // Computed fields
  attendee_count?: number;
  rating_avg?: number;
}

export interface Registration {
  id: string;
  user_id: string;
  encounter_id: string;
  status: 'registered' | 'attended' | 'cancelled';
  registered_at: string;
}

export interface Review {
  id: string;
  user_id: string;
  username: string;
  avatar_url?: string;
  encounter_id: string;
  rating: number; // 1 to 5
  comment: string;
  image_urls?: string[];
  created_at: string;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface ChatSession {
  with_user: Profile;
  last_message?: Message;
  unread_count: number;
}

// ==========================================
// PRO PREMIUM ADDITIONS
// ==========================================

export interface Convoy {
  id: string;
  encounter_id: string;
  title: string;
  departure_city: string;
  departure_time: string;
  meeting_point: string;
  leader_id: string;
  leader_name: string;
  member_ids: string[];
}

export interface RoadsideAlert {
  id: string;
  user_id: string;
  username: string;
  avatar_url?: string;
  latitude: number;
  longitude: number;
  alert_type: 'mechanical' | 'puncture' | 'fuel' | 'medical';
  description: string;
  status: 'active' | 'resolved';
  created_at: string;
}

