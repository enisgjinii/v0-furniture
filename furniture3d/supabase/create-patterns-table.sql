-- Create patterns table
CREATE TABLE IF NOT EXISTS patterns (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  color TEXT,
  thumbnail_url TEXT,
  finish_type TEXT,
  price_factor NUMERIC DEFAULT 1.0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert some initial patterns
INSERT INTO patterns (name, category, color, thumbnail_url, finish_type, price_factor)
VALUES
  ('Oak', 'solid-wood', '#D4BE9C', NULL, 'wood', 1.8),
  ('Walnut', 'solid-wood', '#5C4033', NULL, 'wood', 2.0),
  ('Cherry', 'solid-wood', '#C94A38', NULL, 'wood', 1.9),
  ('Maple', 'solid-wood', '#F8E9C9', NULL, 'wood', 1.7),
  ('White', 'premium-decor', '#FFFFFF', NULL, 'laminate', 1.2),
  ('Black', 'premium-decor', '#222222', NULL, 'laminate', 1.3),
  ('Grey', 'premium-decor', '#CCCCCC', NULL, 'laminate', 1.2),
  ('Beige', 'premium-decor', '#E8D0A9', NULL, 'laminate', 1.2);

-- Create RLS policies
ALTER TABLE patterns ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read patterns
CREATE POLICY "Allow public read access to patterns"
  ON patterns
  FOR SELECT
  USING (true);

-- Only allow authenticated users to modify patterns
CREATE POLICY "Allow authenticated users to insert patterns"
  ON patterns
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update patterns"
  ON patterns
  FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to delete patterns"
  ON patterns
  FOR DELETE
  TO authenticated
  USING (true);
