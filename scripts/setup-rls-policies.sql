-- Set up Row Level Security (RLS) policies
-- Run this after creating the tables

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE edge_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE furniture_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE hardware_components ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

-- Patterns policies (public read, admin write)
CREATE POLICY "Anyone can view active patterns" ON patterns
    FOR SELECT USING (active = true);

-- Edge options policies (public read, admin write)
CREATE POLICY "Anyone can view active edge options" ON edge_options
    FOR SELECT USING (active = true);

-- Furniture configurations policies
CREATE POLICY "Users can view own configurations" ON furniture_configurations
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own configurations" ON furniture_configurations
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own configurations" ON furniture_configurations
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own configurations" ON furniture_configurations
    FOR DELETE USING (auth.uid() = user_id);

-- Orders policies
CREATE POLICY "Users can view own orders" ON orders
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own orders" ON orders
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Hardware components policies (public read, admin write)
CREATE POLICY "Anyone can view active hardware components" ON hardware_components
    FOR SELECT USING (active = true);
