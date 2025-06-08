-- Create all necessary tables for the furniture application

-- 1. Create patterns table with all required columns
CREATE TABLE IF NOT EXISTS patterns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(100),
  color_hex VARCHAR(7), -- For hex color codes like #FFFFFF
  finish_type VARCHAR(100),
  price_factor DECIMAL(10,2) DEFAULT 1.0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create edge_options table
CREATE TABLE IF NOT EXISTS edge_options (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price_per_meter DECIMAL(10,2) DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create hardware_components table
CREATE TABLE IF NOT EXISTS hardware_components (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(100),
  price DECIMAL(10,2) DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Create furniture_configurations table
CREATE TABLE IF NOT EXISTS furniture_configurations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  furniture_type VARCHAR(100),
  model_config JSONB,
  dimensions JSONB,
  materials JSONB,
  pattern_id UUID REFERENCES patterns(id),
  preview_url TEXT,
  configuration JSONB,
  compartment_doors JSONB,
  back_panel_config JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id VARCHAR(255),
  configuration_id UUID REFERENCES furniture_configurations(id),
  status VARCHAR(50) DEFAULT 'pending',
  total_amount DECIMAL(10,2) DEFAULT 0,
  order_details JSONB,
  customer_info JSONB,
  shipping_address JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Create profiles table for user management
CREATE TABLE IF NOT EXISTS profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255),
  full_name VARCHAR(255),
  role VARCHAR(50) DEFAULT 'customer',
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_patterns_active ON patterns(active);
CREATE INDEX IF NOT EXISTS idx_patterns_category ON patterns(category);
CREATE INDEX IF NOT EXISTS idx_edge_options_active ON edge_options(active);
CREATE INDEX IF NOT EXISTS idx_hardware_components_active ON hardware_components(active);
CREATE INDEX IF NOT EXISTS idx_furniture_configurations_user_id ON furniture_configurations(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);

-- Enable Row Level Security (RLS)
ALTER TABLE patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE edge_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE hardware_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE furniture_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for public read access to reference tables
CREATE POLICY IF NOT EXISTS "Public read access for patterns" ON patterns
  FOR SELECT USING (active = true);

CREATE POLICY IF NOT EXISTS "Public read access for edge_options" ON edge_options
  FOR SELECT USING (active = true);

CREATE POLICY IF NOT EXISTS "Public read access for hardware_components" ON hardware_components
  FOR SELECT USING (active = true);

-- Create RLS policies for user-specific data
CREATE POLICY IF NOT EXISTS "Users can manage their own configurations" ON furniture_configurations
  FOR ALL USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

CREATE POLICY IF NOT EXISTS "Users can manage their own orders" ON orders
  FOR ALL USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

CREATE POLICY IF NOT EXISTS "Users can manage their own profile" ON profiles
  FOR ALL USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

-- Insert some sample data
INSERT INTO patterns (name, description, category, color_hex, finish_type, price_factor, active) VALUES
  ('Oak Natural', 'Natural oak wood finish', 'solid-wood', '#D2B48C', 'natural', 1.2, true),
  ('Pine Stained', 'Stained pine wood', 'solid-wood', '#8B4513', 'stained', 1.0, true),
  ('White Laminate', 'Clean white laminate finish', 'laminate', '#FFFFFF', 'laminate', 0.8, true),
  ('Black Laminate', 'Sleek black laminate finish', 'laminate', '#000000', 'laminate', 0.8, true),
  ('Walnut Dark', 'Rich dark walnut finish', 'solid-wood', '#654321', 'natural', 1.5, true)
ON CONFLICT (name) DO NOTHING;

INSERT INTO edge_options (name, description, price_per_meter, active) VALUES
  ('PVC Edge Banding', 'Standard PVC edge banding', 2.5, true),
  ('Wood Veneer Edge', 'Real wood veneer edge banding', 5.0, true),
  ('ABS Edge Banding', 'Durable ABS edge banding', 3.0, true),
  ('No Edge', 'Raw edge, no banding', 0.0, true)
ON CONFLICT (name) DO NOTHING;

INSERT INTO hardware_components (name, description, category, price, active) VALUES
  ('Blum Hinge', 'High-quality cabinet hinge', 'hinges', 12.50, true),
  ('Soft Close Drawer Slide', 'Full extension soft close slide', 'slides', 25.00, true),
  ('Cabinet Handle', 'Modern cabinet handle', 'handles', 8.00, true),
  ('Adjustable Shelf Pin', 'Metal shelf support pin', 'supports', 1.50, true)
ON CONFLICT (name) DO NOTHING;

COMMENT ON TABLE patterns IS 'Material patterns and finishes for furniture';
COMMENT ON TABLE edge_options IS 'Edge banding options for furniture panels';
COMMENT ON TABLE hardware_components IS 'Hardware components like hinges, slides, handles';
COMMENT ON TABLE furniture_configurations IS 'Saved furniture configurations by users';
COMMENT ON TABLE orders IS 'Customer orders for furniture';
COMMENT ON TABLE profiles IS 'User profiles and roles';
