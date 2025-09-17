-- Create finish_types table
CREATE TABLE IF NOT EXISTS finish_types (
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
CREATE INDEX IF NOT EXISTS idx_finish_types_active ON finish_types(active);
CREATE INDEX IF NOT EXISTS idx_finish_types_name ON finish_types(name);

-- Insert some default finish types
INSERT INTO finish_types (name, abbreviation, description) VALUES
('Raw', 'RAW', 'Unfinished wood surface'),
('Prefinished', 'PRE', 'Factory finished surface'),
('Laminated', 'LAM', 'Laminated surface finish'),
('Veneered', 'VEN', 'Wood veneer finish'),
('Painted', 'PAI', 'Painted surface finish'),
('Stained', 'STA', 'Stained wood finish'),
('Sealed', 'SEA', 'Sealed protective finish')
ON CONFLICT DO NOTHING;
