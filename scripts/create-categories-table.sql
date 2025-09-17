-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  abbreviation VARCHAR(10) NOT NULL,
  description TEXT,
  image_url TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_categories_active ON categories(active);
CREATE INDEX IF NOT EXISTS idx_categories_name ON categories(name);

-- Insert some default categories
INSERT INTO categories (name, abbreviation, description) VALUES
('Solid Wood', 'SW', 'Natural solid wood materials'),
('Plywood', 'PLY', 'Engineered plywood materials'),
('MDF', 'MDF', 'Medium-density fiberboard'),
('Particleboard', 'PB', 'Particle board materials'),
('Laminate', 'LAM', 'Laminated materials'),
('Veneer', 'VEN', 'Wood veneer materials')
ON CONFLICT DO NOTHING;
