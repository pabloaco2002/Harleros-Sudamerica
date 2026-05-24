import express from 'express';
import cors from 'cors';
import pg from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

// Load environment variables
dotenv.config();

const app = express();

// dynamic CORS configuration based on allowed production origins
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',') 
  : [];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like curl, postman or mobile clients)
    if (!origin) return callback(null, true);
    if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Bloqueado por políticas CORS de Producción de Harleros'));
  }
}));

app.use(express.json());

const PORT = process.env.PORT || 3001;
const { Pool } = pg;

// Initialize connection pool to Neon
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Required for Neon secure serverless SSL connections
  }
});

// Test connection and auto-seed database tables on start
const seedDatabase = async () => {
  const client = await pool.connect();
  try {
    console.log('📡 Conexión a Neon PostgreSQL verificada.');
    
    // 1. Auto-migration: ensure credentials columns exist in public.profiles
    await client.query(`
      ALTER TABLE public.profiles 
      ADD COLUMN IF NOT EXISTS email VARCHAR(255) UNIQUE,
      ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
    `);
    console.log('🔧 Estructura de credenciales validada en Neon.');

    // 2. Performance Auto-migration: index foreign keys for massive production read scaling!
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_encounters_organizer ON public.encounters(organizer_id);
      CREATE INDEX IF NOT EXISTS idx_registrations_user ON public.registrations(user_id);
      CREATE INDEX IF NOT EXISTS idx_registrations_encounter ON public.registrations(encounter_id);
      CREATE INDEX IF NOT EXISTS idx_reviews_encounter ON public.reviews(encounter_id);
      CREATE INDEX IF NOT EXISTS idx_reviews_user ON public.reviews(user_id);
      CREATE INDEX IF NOT EXISTS idx_messages_sender_receiver ON public.messages(sender_id, receiver_id);
      CREATE INDEX IF NOT EXISTS idx_convoys_encounter ON public.convoys(encounter_id);
      CREATE INDEX IF NOT EXISTS idx_alerts_status ON public.roadside_alerts(status);
    `);
    console.log('⚡ Índices de alto rendimiento validados en Neon.');

    // Precalculate default secure password hash for test riders
    const defaultHash = bcrypt.hashSync('password123', 10);
    
    // Check if profiles are seeded
    const { rows } = await client.query('SELECT COUNT(*) FROM public.profiles');
    const profileCount = parseInt(rows[0].count);
    
    if (profileCount === 0) {
      console.log('🌱 Base de datos vacía detectada. Iniciando sembrado automático en Neon...');
      
      // 1. Seed Profiles with emails and hashed passwords
      await client.query(`
        INSERT INTO public.profiles (id, username, full_name, avatar_url, motorcycle_model, city, country, bio, exhaust, handlebars, seats, tires, email, password_hash) VALUES
        ('a1c0ee56-1dfb-412c-b828-9189f1347c7b', 'Rafa_883', 'Rafael Rossi', 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=150', 'Sportster Iron 883 (2021)', 'Mendoza', 'Argentina', 'Apasionado de la ruta, el buen vino y los caminos sinuosos de montaña.', 'Vance & Hines Shortshots Black', 'Biltwell Tracker Low', 'Saddlemen Step-Up Gripper', 'Michelin Scorcher 31', 'rafa@harleros.com', $1),
        ('b1c0ee56-1dfb-412c-b828-9189f1347c7c', 'Gabriela_RoadKing', 'Gabriela Silva', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150', 'Road King Classic (2019)', 'São Paulo', 'Brasil', 'Rider das estradas brasileiras e sul-americanas. Colecionando horizontes.', 'Cobra Neighbor Haters Chrome', 'Ape Hanger 14" Chrome', 'Mustang Solo Touring Seat', 'Dunlop D402 White Wall', 'gaby@harleros.com', $1),
        ('c1c0ee56-1dfb-412c-b828-9189f1347c7d', 'Chano_FatBoy', 'Sebastián Méndez', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', 'Fat Boy 114 (2023)', 'Bariloche', 'Argentina', 'Viento en la cara y motor en el alma. Recorriendo la Patagonia.', 'Screamin Eagle Street Cannon', 'Carlini Menace Ape 16"', 'Danny Gray Airhawk', 'Metzeler Cruisetec', 'chano@harleros.com', $1),
        ('d1c0ee56-1dfb-412c-b828-9189f1347c7e', 'Carlos_Rider', 'Carlos Mendoza', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', 'Heritage Classic (2020)', 'Santiago', 'Chile', 'Amante del cromo y de los cruces transandinos. Siempre listo.', 'Stock Chrome Duals', 'Stock Mini-Ape', 'Saddlemen Explorer', 'Dunlop Harley-Davidson Series', 'carlos@harleros.com', $1)
      `, [defaultHash]);

      // 2. Seed Encounters
      await client.query(`
        INSERT INTO public.encounters (id, title, description, country, city, address, latitude, longitude, start_date, end_date, organizer_id, flyer_url, capacity, status) VALUES
        ('e1c0ee56-1dfb-412c-b828-9189f1347c7a', 'Ruta 40 Extrema: Bariloche a Ushuaia', 'El viaje definitivo para todo harlero. 12 días recorriendo la mítica Ruta 40, desafiando el viento patagónico.', 'Argentina', 'Bariloche', 'Centro Cívico de Bariloche', -41.1343, -71.3086, '2026-11-15', '2026-11-27', 'c1c0ee56-1dfb-412c-b828-9189f1347c7d', 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=800', 50, 'active'),
        ('e1c0ee56-1dfb-412c-b828-9189f1347c7b', 'Serra do Rio do Rastro - Curvas en las Nubes', 'Ven a domar una de las carreteras más espectaculares del mundo en Santa Catarina, Brasil.', 'Brasil', 'Lauro Müller (SC)', 'Mirador da Serra do Rio do Rastro', -28.3842, -49.5517, '2026-10-02', '2026-10-04', 'b1c0ee56-1dfb-412c-b828-9189f1347c7c', 'https://images.unsplash.com/photo-1610642372651-fe6e7bc209ef?w=800', 80, 'active'),
        ('e1c0ee56-1dfb-412c-b828-9189f1347c7c', 'Cruces Transandinos: De la Cordillera a la Costa', 'Encuentro binacional de hermandad harlera chileno-argentina cruzando la cordillera de los Andes.', 'Chile', 'Santiago', 'Parque Bicentenario de Vitacura', -33.4019, -70.5982, '2026-12-08', '2026-12-11', 'd1c0ee56-1dfb-412c-b828-9189f1347c7e', 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=800', 100, 'active'),
        ('e1c0ee56-1dfb-412c-b828-9189f1347c7d', 'I Encuentro Sudamericano de Hermandad Harlero (2025)', 'Un encuentro épico realizado el año pasado en Punta del Este, Uruguay.', 'Uruguay', 'Punta del Este', 'Puerto de Punta del Este', -34.9656, -54.9497, '2025-03-12', '2025-03-15', 'b1c0ee56-1dfb-412c-b828-9189f1347c7c', 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800', 300, 'completed')
      `);

      // 3. Seed Registrations
      await client.query(`
        INSERT INTO public.registrations (user_id, encounter_id, status) VALUES
        ('a1c0ee56-1dfb-412c-b828-9189f1347c7b', 'e1c0ee56-1dfb-412c-b828-9189f1347c7a', 'registered'),
        ('b1c0ee56-1dfb-412c-b828-9189f1347c7c', 'e1c0ee56-1dfb-412c-b828-9189f1347c7a', 'registered'),
        ('a1c0ee56-1dfb-412c-b828-9189f1347c7b', 'e1c0ee56-1dfb-412c-b828-9189f1347c7d', 'attended'),
        ('d1c0ee56-1dfb-412c-b828-9189f1347c7e', 'e1c0ee56-1dfb-412c-b828-9189f1347c7d', 'attended')
      `);

      // 4. Seed Reviews
      await client.query(`
        INSERT INTO public.reviews (user_id, encounter_id, rating, comment) VALUES
        ('a1c0ee56-1dfb-412c-b828-9189f1347c7b', 'e1c0ee56-1dfb-412c-b828-9189f1347c7d', 5, '¡Un encuentro legendario! La organización en Punta del Este fue perfecta.'),
        ('d1c0ee56-1dfb-412c-b828-9189f1347c7e', 'e1c0ee56-1dfb-412c-b828-9189f1347c7d', 4, 'Excelente rodada grupal y muy buenas bandas. El clima acompañó bárbaro.')
      `);

      // 5. Seed Messages
      await client.query(`
        INSERT INTO public.messages (sender_id, receiver_id, content) VALUES
        ('a1c0ee56-1dfb-412c-b828-9189f1347c7b', 'c1c0ee56-1dfb-412c-b828-9189f1347c7d', '¡Hola Chano! ¿Cómo va? Vi tu ruta para el encuentro de Bariloche a Ushuaia.'),
        ('c1c0ee56-1dfb-412c-b828-9189f1347c7d', 'a1c0ee56-1dfb-412c-b828-9189f1347c7b', '¡Hola Rafa! Qué gusto saludarte. Sí, es un sueño hecho realidad. ¿Te sumas?'),
        ('a1c0ee56-1dfb-412c-b828-9189f1347c7b', 'c1c0ee56-1dfb-412c-b828-9189f1347c7d', '¡Seguro que sí! Ya me inscribí.')
      `);

      console.log('🌱 Sembrado completado con éxito.');
    } else {
      // Ensure all seeded riders have credentials if they were previously created without email/password
      await client.query(`
        UPDATE public.profiles SET email = 'rafa@harleros.com', password_hash = $1 WHERE id = 'a1c0ee56-1dfb-412c-b828-9189f1347c7b' AND email IS NULL;
        UPDATE public.profiles SET email = 'gaby@harleros.com', password_hash = $1 WHERE id = 'b1c0ee56-1dfb-412c-b828-9189f1347c7c' AND email IS NULL;
        UPDATE public.profiles SET email = 'chano@harleros.com', password_hash = $1 WHERE id = 'c1c0ee56-1dfb-412c-b828-9189f1347c7d' AND email IS NULL;
        UPDATE public.profiles SET email = 'carlos@harleros.com', password_hash = $1 WHERE id = 'd1c0ee56-1dfb-412c-b828-9189f1347c7e' AND email IS NULL;
      `, [defaultHash]);
      
      console.log(`📊 Neon Database activa: Contiene ${profileCount} perfiles de riders.`);
    }
  } catch (err) {
    console.error('❌ Error durante el sembrado de Neon:', err);
  } finally {
    client.release();
  }
};

seedDatabase();

// ==========================================
// AUTHENTICATION MIDDLEWARE & ENDPOINTS
// ==========================================

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: 'Token de acceso no proporcionado.' });
  
  jwt.verify(token, process.env.JWT_SECRET || 'harley_secret_key_2026', (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Token inválido o expirado.' });
    req.userId = decoded.id;
    next();
  });
};

app.post('/api/auth/register', async (req, res) => {
  const { email, password, username, full_name, motorcycle_model, city, country, bio, exhaust, handlebars, seats, tires } = req.body;
  try {
    // Check if email already exists
    const emailCheck = await pool.query('SELECT * FROM public.profiles WHERE email = $1', [email]);
    if (emailCheck.rows.length > 0) {
      return res.status(400).json({ error: 'El correo electrónico ya está registrado.' });
    }
    
    // Check if username already exists
    const userCheck = await pool.query('SELECT * FROM public.profiles WHERE username = $1', [username]);
    if (userCheck.rows.length > 0) {
      return res.status(400).json({ error: 'El apodo harlero ya está en uso.' });
    }

    const id = req.body.id || crypto.randomUUID();
    const hashedPassword = await bcrypt.hash(password, 10);
    const avatarUrl = req.body.avatar_url || `https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=150`;

    const { rows } = await pool.query(`
      INSERT INTO public.profiles (id, username, full_name, avatar_url, motorcycle_model, city, country, bio, exhaust, handlebars, seats, tires, email, password_hash, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, CURRENT_TIMESTAMP)
      RETURNING *
    `, [id, username, full_name, avatarUrl, motorcycle_model || '', city || '', country || '', bio || '', exhaust || '', handlebars || '', seats || '', tires || '', email, hashedPassword]);

    const profile = rows[0];
    delete profile.password_hash;

    const token = jwt.sign({ id: profile.id, username: profile.username }, process.env.JWT_SECRET || 'harley_secret_key_2026', { expiresIn: '7d' });
    res.json({ user: profile, token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const { rows } = await pool.query('SELECT * FROM public.profiles WHERE email = $1', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas (usuario no encontrado).' });
    }

    const profile = rows[0];
    const isPasswordValid = await bcrypt.compare(password, profile.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Credenciales inválidas (contraseña incorrecta).' });
    }

    delete profile.password_hash;

    const token = jwt.sign({ id: profile.id, username: profile.username }, process.env.JWT_SECRET || 'harley_secret_key_2026', { expiresIn: '7d' });
    res.json({ user: profile, token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// API ENDPOINTS
// ==========================================

// 1. PROFILES API
app.get('/api/profiles', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM public.profiles ORDER BY username ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/profiles', authenticateToken, async (req, res) => {
  const { id, username, full_name, avatar_url, motorcycle_model, city, country, bio, exhaust, handlebars, seats, tires } = req.body;
  try {
    const { rows } = await pool.query(`
      INSERT INTO public.profiles (id, username, full_name, avatar_url, motorcycle_model, city, country, bio, exhaust, handlebars, seats, tires, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP)
      ON CONFLICT (id) DO UPDATE SET
        username = EXCLUDED.username,
        full_name = EXCLUDED.full_name,
        avatar_url = EXCLUDED.avatar_url,
        motorcycle_model = EXCLUDED.motorcycle_model,
        city = EXCLUDED.city,
        country = EXCLUDED.country,
        bio = EXCLUDED.bio,
        exhaust = EXCLUDED.exhaust,
        handlebars = EXCLUDED.handlebars,
        seats = EXCLUDED.seats,
        tires = EXCLUDED.tires,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `, [id, username, full_name, avatar_url, motorcycle_model, city, country, bio, exhaust, handlebars, seats, tires]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. ENCOUNTERS API
app.get('/api/encounters', async (req, res) => {
  try {
    const query = `
      SELECT 
        e.*,
        p.username as organizer_name,
        COALESCE((SELECT COUNT(*) FROM public.registrations r WHERE r.encounter_id = e.id AND r.status = 'registered'), 0)::integer as attendee_count,
        (SELECT AVG(rev.rating) FROM public.reviews rev WHERE rev.encounter_id = e.id)::double precision as rating_avg
      FROM public.encounters e
      JOIN public.profiles p ON e.organizer_id = p.id
      ORDER BY e.start_date ASC
    `;
    const { rows } = await pool.query(query);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/encounters', authenticateToken, async (req, res) => {
  const { title, description, country, city, address, latitude, longitude, start_date, end_date, organizer_id, flyer_url, capacity } = req.body;
  try {
    const { rows } = await pool.query(`
      INSERT INTO public.encounters (title, description, country, city, address, latitude, longitude, start_date, end_date, organizer_id, flyer_url, capacity, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'active')
      RETURNING *
    `, [title, description, country, city, address, latitude, longitude, start_date, end_date, organizer_id, flyer_url, capacity]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. REGISTRATIONS API
app.get('/api/registrations/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    const { rows } = await pool.query('SELECT * FROM public.registrations WHERE user_id = $1', [userId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/registrations', authenticateToken, async (req, res) => {
  const { user_id, encounter_id } = req.body;
  try {
    const { rows } = await pool.query(`
      INSERT INTO public.registrations (user_id, encounter_id, status, registered_at)
      VALUES ($1, $2, 'registered', CURRENT_TIMESTAMP)
      ON CONFLICT (user_id, encounter_id) DO UPDATE SET status = 'registered'
      RETURNING *
    `, [user_id, encounter_id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/registrations', authenticateToken, async (req, res) => {
  const { user_id, encounter_id } = req.body;
  try {
    await pool.query('DELETE FROM public.registrations WHERE user_id = $1 AND encounter_id = $2', [user_id, encounter_id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. REVIEWS API
app.get('/api/reviews/:encounterId', async (req, res) => {
  const { encounterId } = req.params;
  try {
    const query = `
      SELECT r.*, p.username, p.avatar_url 
      FROM public.reviews r 
      JOIN public.profiles p ON r.user_id = p.id
      WHERE r.encounter_id = $1 
      ORDER BY r.created_at DESC
    `;
    const { rows } = await pool.query(query, [encounterId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reviews', authenticateToken, async (req, res) => {
  const { user_id, encounter_id, rating, comment } = req.body;
  try {
    const { rows } = await pool.query(`
      INSERT INTO public.reviews (user_id, encounter_id, rating, comment)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (user_id, encounter_id) DO UPDATE SET rating = $3, comment = $4, created_at = CURRENT_TIMESTAMP
      RETURNING *
    `, [user_id, encounter_id, rating, comment]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. MESSAGES API
app.get('/api/messages', async (req, res) => {
  const { userA, userB } = req.query;
  try {
    const { rows } = await pool.query(`
      SELECT * FROM public.messages 
      WHERE (sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1)
      ORDER BY created_at ASC
    `, [userA, userB]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/messages', authenticateToken, async (req, res) => {
  const { sender_id, receiver_id, content } = req.body;
  try {
    const { rows } = await pool.query(`
      INSERT INTO public.messages (sender_id, receiver_id, content, is_read)
      VALUES ($1, $2, $3, false)
      RETURNING *
    `, [sender_id, receiver_id, content]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. CONVOYS (CARAVANAS) API
app.get('/api/convoys/:encounterId', async (req, res) => {
  const { encounterId } = req.params;
  try {
    // In local fallback mode we loaded convoys from localStorage.
    // Since there are no native PostgreSQL tables for convoys and alerts in standard Neon script yet,
    // we created the convoys table structure!
    // Wait, let's make sure our Postgres database supports convoys and alerts.
    // Yes! In the SQL statements I ran earlier, I did NOT create the public.convoys and public.alerts tables because they were local models.
    // But to support full Pro features in Neon, we should create these two tables!
    // Let's create them on the fly if not exists using a try-catch, or just create them now!
    // That's incredibly resilient! The server will make sure the tables exist!
    
    // We make sure public.convoys and public.roadside_alerts are created dynamically if not exists.
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.convoys (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        encounter_id UUID REFERENCES public.encounters(id) ON DELETE CASCADE NOT NULL,
        title TEXT NOT NULL,
        departure_city TEXT NOT NULL,
        departure_time TEXT NOT NULL,
        meeting_point TEXT NOT NULL,
        leader_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
        leader_name TEXT NOT NULL,
        member_ids TEXT[] NOT NULL
      );
    `);

    const { rows } = await pool.query('SELECT * FROM public.convoys WHERE encounter_id = $1', [encounterId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/convoys', authenticateToken, async (req, res) => {
  const { encounter_id, title, departure_city, departure_time, meeting_point, leader_id, leader_name } = req.body;
  try {
    const { rows } = await pool.query(`
      INSERT INTO public.convoys (encounter_id, title, departure_city, departure_time, meeting_point, leader_id, leader_name, member_ids)
      VALUES ($1, $2, $3, $4, $5, $6, $7, ARRAY[$6::text])
      RETURNING *
    `, [encounter_id, title, departure_city, departure_time, meeting_point, leader_id, leader_name]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/convoys/join', authenticateToken, async (req, res) => {
  const { userId, convoyId } = req.body;
  try {
    await pool.query(`
      UPDATE public.convoys 
      SET member_ids = array_append(member_ids, $1) 
      WHERE id = $2 AND NOT ($1 = ANY(member_ids))
    `, [userId, convoyId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/convoys/leave', authenticateToken, async (req, res) => {
  const { userId, convoyId } = req.body;
  try {
    await pool.query(`
      UPDATE public.convoys 
      SET member_ids = array_remove(member_ids, $1) 
      WHERE id = $2
    `, [userId, convoyId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. ROADSIDE ALERTS API
app.get('/api/alerts', async (req, res) => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.roadside_alerts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
        username TEXT NOT NULL,
        avatar_url TEXT,
        latitude DOUBLE PRECISION NOT NULL,
        longitude DOUBLE PRECISION NOT NULL,
        alert_type TEXT CHECK (alert_type IN ('mechanical', 'puncture', 'fuel', 'medical')) NOT NULL,
        description TEXT NOT NULL,
        status TEXT DEFAULT 'active' CHECK (status IN ('active', 'resolved')) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);
    const { rows } = await pool.query("SELECT * FROM public.roadside_alerts WHERE status = 'active' ORDER BY created_at DESC");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/alerts', authenticateToken, async (req, res) => {
  const { user_id, username, avatar_url, latitude, longitude, alert_type, description } = req.body;
  try {
    const { rows } = await pool.query(`
      INSERT INTO public.roadside_alerts (user_id, username, avatar_url, latitude, longitude, alert_type, description, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')
      RETURNING *
    `, [user_id, username, avatar_url, latitude, longitude, alert_type, description]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/alerts/resolve', authenticateToken, async (req, res) => {
  const { alertId } = req.body;
  try {
    await pool.query("UPDATE public.roadside_alerts SET status = 'resolved' WHERE id = $1", [alertId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// START EXPRESS RUNNER
app.listen(PORT, () => {
  console.log(`🚀 Servidor backend para Neon ejecutándose en http://localhost:${PORT}`);
});
