-- Create plate_orders table for custom plate ordering functionality
CREATE TABLE IF NOT EXISTS plate_orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    material TEXT NOT NULL,
    thickness NUMERIC NOT NULL,
    length_cm NUMERIC NOT NULL,
    width_cm NUMERIC NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    edge_treatment TEXT,
    area_m2 NUMERIC NOT NULL,
    price NUMERIC NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_plate_orders_user_id ON plate_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_plate_orders_created_at ON plate_orders(created_at);

-- Enable RLS (Row Level Security)
ALTER TABLE plate_orders ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own plate orders" ON plate_orders
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own plate orders" ON plate_orders
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own plate orders" ON plate_orders
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own plate orders" ON plate_orders
    FOR DELETE USING (auth.uid() = user_id);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_plate_orders_updated_at 
    BEFORE UPDATE ON plate_orders 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();
