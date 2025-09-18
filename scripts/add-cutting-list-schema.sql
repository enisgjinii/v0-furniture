-- Adding cutting list support to existing orders schema

-- Add cutting list fields to orders table
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS order_number VARCHAR(50) UNIQUE,
ADD COLUMN IF NOT EXISTS production_file_url TEXT,
ADD COLUMN IF NOT EXISTS cutting_list_generated BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS cutting_list_generated_at TIMESTAMP WITH TIME ZONE;

-- Create cutting_list_items table to store detailed cutting specifications
CREATE TABLE IF NOT EXISTS cutting_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  material_name TEXT NOT NULL,
  plate_number TEXT NOT NULL,
  plate_notes TEXT,
  quantity INTEGER NOT NULL CHECK (quantity >= 1),
  length_mm NUMERIC NOT NULL CHECK (length_mm > 0),
  width_mm NUMERIC NOT NULL CHECK (width_mm > 0),
  grain_direction INTEGER NOT NULL CHECK (grain_direction IN (0, 1)),
  
  -- Edge selections and names
  front_edge_selected BOOLEAN DEFAULT FALSE,
  front_edge_name TEXT,
  back_edge_selected BOOLEAN DEFAULT FALSE,
  back_edge_name TEXT,
  left_edge_selected BOOLEAN DEFAULT FALSE,
  left_edge_name TEXT,
  right_edge_selected BOOLEAN DEFAULT FALSE,
  right_edge_name TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints to ensure edge names are provided when selected
  CONSTRAINT check_front_edge CHECK (
    (front_edge_selected = FALSE AND front_edge_name IS NULL) OR
    (front_edge_selected = TRUE AND front_edge_name IS NOT NULL AND front_edge_name != '')
  ),
  CONSTRAINT check_back_edge CHECK (
    (back_edge_selected = FALSE AND back_edge_name IS NULL) OR
    (back_edge_selected = TRUE AND back_edge_name IS NOT NULL AND back_edge_name != '')
  ),
  CONSTRAINT check_left_edge CHECK (
    (left_edge_selected = FALSE AND left_edge_name IS NULL) OR
    (left_edge_selected = TRUE AND left_edge_name IS NOT NULL AND left_edge_name != '')
  ),
  CONSTRAINT check_right_edge CHECK (
    (right_edge_selected = FALSE AND right_edge_name IS NULL) OR
    (right_edge_selected = TRUE AND right_edge_name IS NOT NULL AND right_edge_name != '')
  )
);

-- Create index for faster order lookups
CREATE INDEX IF NOT EXISTS idx_cutting_list_items_order_id ON cutting_list_items(order_id);

-- Create function to generate order numbers
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TEXT AS $$
DECLARE
  year_part TEXT;
  sequence_num INTEGER;
  order_num TEXT;
BEGIN
  year_part := EXTRACT(YEAR FROM NOW())::TEXT;
  
  -- Get next sequence number for this year
  SELECT COALESCE(MAX(
    CASE 
      WHEN order_number ~ ('^SO-' || year_part || '-[0-9]+$') 
      THEN CAST(SUBSTRING(order_number FROM '^SO-' || year_part || '-([0-9]+)$') AS INTEGER)
      ELSE 0
    END
  ), 0) + 1
  INTO sequence_num
  FROM orders
  WHERE order_number LIKE 'SO-' || year_part || '-%';
  
  order_num := 'SO-' || year_part || '-' || LPAD(sequence_num::TEXT, 5, '0');
  
  RETURN order_num;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-generate order numbers
CREATE OR REPLACE FUNCTION set_order_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.order_number IS NULL THEN
    NEW.order_number := generate_order_number();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_set_order_number ON orders;
CREATE TRIGGER trigger_set_order_number
  BEFORE INSERT ON orders
  FOR EACH ROW
  EXECUTE FUNCTION set_order_number();

-- Update existing orders to have order numbers if they don't have them
UPDATE orders 
SET order_number = generate_order_number()
WHERE order_number IS NULL;
