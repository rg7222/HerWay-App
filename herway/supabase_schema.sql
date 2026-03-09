-- ============================================
-- HerWay Supabase Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- PROFILES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  bio TEXT,
  home_city TEXT,
  is_female_verified BOOLEAN DEFAULT TRUE,
  travel_style TEXT[] DEFAULT '{}',
  languages TEXT[] DEFAULT '{"English"}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public profiles are viewable by all authenticated users" ON profiles
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- ============================================
-- EMERGENCY CONTACTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS emergency_contacts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  relationship TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE emergency_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own emergency contacts" ON emergency_contacts
  FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- SOS EVENTS TABLE (audit log)
-- ============================================
CREATE TABLE IF NOT EXISTS sos_events (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  latitude DECIMAL(10, 7),
  longitude DECIMAL(10, 7),
  triggered_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE sos_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view and insert own SOS events" ON sos_events
  FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- SAFE PLACES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS safe_places (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT CHECK (category IN ('cafe', 'hotel', 'police', 'hospital', 'transport', 'shopping', 'other')) DEFAULT 'other',
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  address TEXT NOT NULL,
  description TEXT,
  safety_rating DECIMAL(2, 1) DEFAULT 0.0,
  review_count INTEGER DEFAULT 0,
  verified BOOLEAN DEFAULT FALSE,
  added_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE safe_places ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Safe places are viewable by all authenticated users" ON safe_places
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Verified female users can add safe places" ON safe_places
  FOR INSERT WITH CHECK (
    auth.uid() IN (SELECT id FROM profiles WHERE is_female_verified = TRUE)
  );
CREATE POLICY "Place authors can update their places" ON safe_places
  FOR UPDATE USING (auth.uid() = added_by);

-- ============================================
-- PLACE REVIEWS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS place_reviews (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  place_id UUID REFERENCES safe_places(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5) NOT NULL,
  comment TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(place_id, user_id) -- One review per user per place
);

ALTER TABLE place_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reviews are viewable by all authenticated users" ON place_reviews
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Verified female users can write reviews" ON place_reviews
  FOR INSERT WITH CHECK (
    auth.uid() IN (SELECT id FROM profiles WHERE is_female_verified = TRUE)
  );
CREATE POLICY "Users can update own reviews" ON place_reviews
  FOR UPDATE USING (auth.uid() = user_id);

-- ============================================
-- TRAVEL PROFILES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS travel_profiles (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  destination TEXT NOT NULL,
  destination_country TEXT NOT NULL,
  travel_start TEXT,
  travel_end TEXT,
  travel_style TEXT[] DEFAULT '{}',
  looking_for TEXT[] DEFAULT '{}',
  budget_range TEXT CHECK (budget_range IN ('budget', 'mid-range', 'luxury')) DEFAULT 'mid-range',
  accommodation TEXT[] DEFAULT '{}',
  languages TEXT[] DEFAULT '{"English"}',
  about_trip TEXT DEFAULT '',
  full_name TEXT NOT NULL,
  home_city TEXT DEFAULT '',
  age_range TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE travel_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Travel profiles are viewable by all authenticated users" ON travel_profiles
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can manage own travel profiles" ON travel_profiles
  FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- CONNECTIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS connections (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  requester_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  recipient_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  status TEXT CHECK (status IN ('pending', 'accepted', 'declined')) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(requester_id, recipient_id)
);

ALTER TABLE connections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view connections they are part of" ON connections
  FOR SELECT USING (auth.uid() = requester_id OR auth.uid() = recipient_id);
CREATE POLICY "Users can create connection requests" ON connections
  FOR INSERT WITH CHECK (auth.uid() = requester_id);
CREATE POLICY "Recipients can update connection status" ON connections
  FOR UPDATE USING (auth.uid() = recipient_id OR auth.uid() = requester_id);

-- ============================================
-- MESSAGES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  connection_id UUID REFERENCES connections(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view messages in their connections" ON messages
  FOR SELECT USING (
    connection_id IN (
      SELECT id FROM connections
      WHERE requester_id = auth.uid() OR recipient_id = auth.uid()
    )
  );
CREATE POLICY "Users can send messages in accepted connections" ON messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    connection_id IN (
      SELECT id FROM connections
      WHERE (requester_id = auth.uid() OR recipient_id = auth.uid())
      AND status = 'accepted'
    )
  );

-- ============================================
-- Enable Realtime for messages
-- ============================================
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE connections;

-- ============================================
-- SAMPLE DATA - Safe Places in New York
-- Run this after creating tables
-- ============================================
-- Note: Replace 'your-user-id' with an actual user UUID after first sign up

-- INSERT INTO safe_places (name, category, latitude, longitude, address, description, safety_rating, review_count, verified, added_by) VALUES
-- ('Luna Café', 'cafe', 40.7580, -73.9855, '742 Broadway, New York, NY', 'Women-friendly café with safe seating, well-lit, staff trained in safety protocols.', 4.8, 47, TRUE, 'your-user-id'),
-- ('The Meridian Hotel', 'hotel', 40.7614, -73.9776, '15 W 55th St, New York, NY', 'Female-friendly hotel with 24/7 front desk, keycard access, and women-only floors.', 4.9, 132, TRUE, 'your-user-id'),
-- ('Midtown Police Precinct', 'police', 40.7549, -73.9840, '306 W 54th St, New York, NY', '24/7 police station. Female officers available on request.', 4.5, 23, TRUE, 'your-user-id'),
-- ('Central Park Medical Center', 'hospital', 40.7743, -73.9654, '1185 Park Ave, New York, NY', 'Emergency services available. Female doctors on call.', 4.6, 61, TRUE, 'your-user-id'),
-- ('Blossoms Wellness Spa', 'other', 40.7505, -73.9934, '340 W 34th St, New York, NY', 'Women-only wellness space. Safe haven with lounge area.', 5.0, 89, TRUE, 'your-user-id'),
-- ('Grand Central Station', 'transport', 40.7527, -73.9772, '89 E 42nd St, New York, NY', 'Well-lit major transit hub. Security present 24/7.', 4.3, 215, TRUE, 'your-user-id');

-- ============================================
-- HELPFUL FUNCTIONS
-- ============================================

-- Auto-update updated_at on profiles
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
