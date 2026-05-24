-- =======================================================
-- BASE DE DATOS: PORTAL "HARLEROS DE SUDAMÉRICA"
-- ESTRUCTURA COMPLETA PARA POSTGRESQL / SUPABASE
-- =======================================================

-- Habilitar extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. TABLA: Perfiles de Rider (Profiles)
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    avatar_url TEXT,
    motorcycle_model TEXT NOT NULL,
    city TEXT NOT NULL,
    country TEXT NOT NULL,
    bio TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS en perfiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para perfiles
CREATE POLICY "Perfiles públicos: Cualquiera puede ver perfiles" 
    ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Edición propia: Los usuarios pueden actualizar su propio perfil" 
    ON public.profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Inserción propia: Los usuarios pueden insertar su propio perfil" 
    ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);


-- 2. TABLA: Encuentros (Encounters)
CREATE TABLE public.encounters (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    country TEXT NOT NULL,
    city TEXT NOT NULL,
    address TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    organizer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    flyer_url TEXT,
    capacity INTEGER DEFAULT 50,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS en encuentros
ALTER TABLE public.encounters ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para encuentros
CREATE POLICY "Encuentros públicos: Cualquiera puede ver encuentros" 
    ON public.encounters FOR SELECT USING (true);

CREATE POLICY "Creación autorizada: Cualquier rider registrado puede crear encuentros" 
    ON public.encounters FOR INSERT WITH CHECK (auth.uid() = organizer_id);

CREATE POLICY "Edición del organizador: Solo el organizador puede modificar el encuentro" 
    ON public.encounters FOR UPDATE USING (auth.uid() = organizer_id);

CREATE POLICY "Eliminación del organizador: Solo el organizador puede eliminar el encuentro" 
    ON public.encounters FOR DELETE USING (auth.uid() = organizer_id);


-- 3. TABLA: Inscripciones (Registrations)
CREATE TABLE public.registrations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    encounter_id UUID REFERENCES public.encounters(id) ON DELETE CASCADE NOT NULL,
    status TEXT DEFAULT 'registered' CHECK (status IN ('registered', 'attended', 'cancelled')) NOT NULL,
    registered_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id, encounter_id)
);

-- Habilitar RLS en inscripciones
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para inscripciones
CREATE POLICY "Inscripciones públicas: Cualquiera puede ver quién se inscribió" 
    ON public.registrations FOR SELECT USING (true);

CREATE POLICY "Inscripción propia: Los usuarios pueden inscribirse ellos mismos" 
    ON public.registrations FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Cancelación propia: Los usuarios pueden cancelar o modificar su inscripción" 
    ON public.registrations FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Eliminación propia: Los usuarios pueden quitar su inscripción" 
    ON public.registrations FOR DELETE USING (auth.uid() = user_id);


-- 4. TABLA: Reseñas (Reviews)
CREATE TABLE public.reviews (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    encounter_id UUID REFERENCES public.encounters(id) ON DELETE CASCADE NOT NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
    comment TEXT NOT NULL,
    image_urls TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id, encounter_id)
);

-- Habilitar RLS en reseñas
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para reseñas
CREATE POLICY "Reseñas públicas: Cualquiera puede leer opiniones moteras" 
    ON public.reviews FOR SELECT USING (true);

CREATE POLICY "Reseña de asistente: Solo riders registrados que asistieron pueden dejar reseña" 
    ON public.reviews FOR INSERT WITH CHECK (
        auth.uid() = user_id AND 
        EXISTS (
            SELECT 1 FROM public.registrations 
            WHERE registrations.user_id = auth.uid() 
              AND registrations.encounter_id = reviews.encounter_id
        )
    );

CREATE POLICY "Edición propia: Los usuarios pueden actualizar su propia reseña" 
    ON public.reviews FOR UPDATE USING (auth.uid() = user_id);


-- 5. TABLA: Mensajes (Messages - Chat en vivo)
CREATE TABLE public.messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS en mensajes
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para mensajes
CREATE POLICY "Mensajes privados: Los usuarios solo ven sus propios chats enviados o recibidos" 
    ON public.messages FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Envío de mensajes: Los usuarios pueden enviar mensajes desde su cuenta" 
    ON public.messages FOR INSERT WITH CHECK (auth.uid() = sender_id);


-- =======================================================
-- DISPARADORES Y FUNCIONES DE AUTOMATIZACIÓN (TRIGGERS)
-- =======================================================

-- Función para crear automáticamente el perfil de un Rider al registrarse en Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, username, full_name, avatar_url, motorcycle_model, city, country, bio)
    VALUES (
        new.id,
        COALESCE(new.raw_user_meta_data->>'username', 'Rider_' || substring(gen_random_uuid()::text from 1 for 6)),
        COALESCE(new.raw_user_meta_data->>'full_name', 'Nuevo Rider'),
        new.raw_user_meta_data->>'avatar_url',
        COALESCE(new.raw_user_meta_data->>'motorcycle_model', 'Harley-Davidson'),
        COALESCE(new.raw_user_meta_data->>'city', 'Sudamérica'),
        COALESCE(new.raw_user_meta_data->>'country', 'Argentina'),
        '¡Acabo de unirme al portal oficial de Harleros de Sudamérica! Listo para rugir en la ruta.'
    );
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger que ejecuta la función al insertar un nuevo usuario en auth.users
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
