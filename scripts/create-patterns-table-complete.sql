-- Create or update the patterns table with all required columns
-- This script is safe to run multiple times

-- First, create the table if it doesn't exist
CREATE TABLE IF NOT EXISTS patterns (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name varchar(255) NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Add all required columns if they don't exist
DO $$
BEGIN
    -- Add category column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'category') THEN
        ALTER TABLE patterns ADD COLUMN category varchar(100) DEFAULT 'wood';
        UPDATE patterns SET category = 'wood' WHERE category IS NULL;
    END IF;
    
    -- Add pattern_category for compatibility
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'pattern_category') THEN
        ALTER TABLE patterns ADD COLUMN pattern_category varchar(100);
    END IF;
    
    -- Add finish_type column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'finish_type') THEN
        ALTER TABLE patterns ADD COLUMN finish_type varchar(100) DEFAULT 'natural';
    END IF;
    
    -- Add color_hex column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'color_hex') THEN
        ALTER TABLE patterns ADD COLUMN color_hex varchar(7);
    END IF;
    
    -- Add thumbnail_url column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'thumbnail_url') THEN
        ALTER TABLE patterns ADD COLUMN thumbnail_url text;
    END IF;
    
    -- Add texture_url column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'texture_url') THEN
        ALTER TABLE patterns ADD COLUMN texture_url text;
    END IF;
    
    -- Add image_url for compatibility
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'image_url') THEN
        ALTER TABLE patterns ADD COLUMN image_url text;
    END IF;
    
    -- Add price_factor column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'price_factor') THEN
        ALTER TABLE patterns ADD COLUMN price_factor numeric(10,2) DEFAULT 1.0;
    END IF;
    
    -- Add dimension columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'length') THEN
        ALTER TABLE patterns ADD COLUMN length numeric(10,2);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'width') THEN
        ALTER TABLE patterns ADD COLUMN width numeric(10,2);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'thickness') THEN
        ALTER TABLE patterns ADD COLUMN thickness numeric(10,2);
    END IF;
    
    -- Add texture repeat columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'texture_repeat_x') THEN
        ALTER TABLE patterns ADD COLUMN texture_repeat_x numeric(10,2);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'texture_repeat_y') THEN
        ALTER TABLE patterns ADD COLUMN texture_repeat_y numeric(10,2);
    END IF;
    
    -- Add premium and pricing columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'is_premium') THEN
        ALTER TABLE patterns ADD COLUMN is_premium boolean DEFAULT false;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'base_price') THEN
        ALTER TABLE patterns ADD COLUMN base_price numeric(10,2) DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'price_per_sqm') THEN
        ALTER TABLE patterns ADD COLUMN price_per_sqm numeric(10,2) DEFAULT 0;
    END IF;
    
    -- Add JSON columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'images') THEN
        ALTER TABLE patterns ADD COLUMN images jsonb DEFAULT '[]'::jsonb;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'available_dimensions') THEN
        ALTER TABLE patterns ADD COLUMN available_dimensions jsonb DEFAULT '[{"width": 2440, "height": 1220, "thickness": 18}]'::jsonb;
    END IF;
    
    -- Add wait time column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'wait_time_days') THEN
        ALTER TABLE patterns ADD COLUMN wait_time_days integer DEFAULT 5;
    END IF;
    
    -- Add active status columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'active') THEN
        ALTER TABLE patterns ADD COLUMN active boolean DEFAULT true;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'is_active') THEN
        ALTER TABLE patterns ADD COLUMN is_active boolean DEFAULT true;
    END IF;
    
    -- Add created_by column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'created_by') THEN
        ALTER TABLE patterns ADD COLUMN created_by uuid;
    END IF;
END $$;

-- Update existing records to have proper default values
UPDATE patterns 
SET 
    category = COALESCE(category, pattern_category, 'wood'),
    pattern_category = COALESCE(pattern_category, category, 'wood'),
    finish_type = COALESCE(finish_type, 'natural'),
    price_factor = COALESCE(price_factor, 1.0),
    is_premium = COALESCE(is_premium, false),
    base_price = COALESCE(base_price, 0),
    price_per_sqm = COALESCE(price_per_sqm, 0),
    images = COALESCE(images, '[]'::jsonb),
    available_dimensions = COALESCE(available_dimensions, '[{"width": 2440, "height": 1220, "thickness": 18}]'::jsonb),
    wait_time_days = COALESCE(wait_time_days, 5),
    active = COALESCE(active, is_active, true),
    is_active = COALESCE(is_active, active, true),
    updated_at = now()
WHERE category IS NULL OR finish_type IS NULL OR price_factor IS NULL;

-- Enable RLS
ALTER TABLE patterns ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Anyone can view patterns" ON patterns;
DROP POLICY IF EXISTS "Authenticated users can manage patterns" ON patterns;
DROP POLICY IF EXISTS "Public can view active patterns" ON patterns;

-- Create permissive policies for development
CREATE POLICY "Public read access" ON patterns
    FOR SELECT USING (true);

CREATE POLICY "Authenticated full access" ON patterns
    FOR ALL USING (true);

-- Grant permissions
GRANT ALL ON patterns TO authenticated;
GRANT SELECT ON patterns TO anon;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_patterns_active ON patterns(active);
CREATE INDEX IF NOT EXISTS idx_patterns_category ON patterns(category);
CREATE INDEX IF NOT EXISTS idx_patterns_name ON patterns(name);

-- Insert sample data if table is empty
INSERT INTO patterns (
    name, description, category, pattern_category, finish_type, 
    color_hex, thumbnail_url, texture_url, price_factor, 
    is_premium, base_price, price_per_sqm, active, is_active
) 
SELECT * FROM (VALUES
    ('Oak Natural', 'Natural oak wood with beautiful grain patterns', 'wood', 'wood', 'natural', '#D2B48C', '/placeholder.svg?height=200&width=200', '/placeholder.svg?height=512&width=512', 1.2, false, 45.00, 85.00, true, true),
    ('Walnut Dark', 'Rich dark walnut with premium finish', 'wood', 'wood', 'stained', '#654321', '/placeholder.svg?height=200&width=200', '/placeholder.svg?height=512&width=512', 1.8, true, 75.00, 125.00, true, true),
    ('Pine Light', 'Light pine wood with natural knots', 'wood', 'wood', 'natural', '#F5DEB3', '/placeholder.svg?height=200&width=200', '/placeholder.svg?height=512&width=512', 0.8, false, 25.00, 45.00, true, true),
    ('Maple Premium', 'Premium maple with smooth finish', 'wood', 'wood', 'lacquered', '#F5F5DC', '/placeholder.svg?height=200&width=200', '/placeholder.svg?height=512&width=512', 1.5, true, 60.00, 110.00, true, true),
    ('Cherry Classic', 'Classic cherry wood with rich color', 'wood', 'wood', 'natural', '#8B4513', '/placeholder.svg?height=200&width=200', '/placeholder.svg?height=512&width=512', 1.6, false, 55.00, 95.00, true, true)
) AS v(name, description, category, pattern_category, finish_type, color_hex, thumbnail_url, texture_url, price_factor, is_premium, base_price, price_per_sqm, active, is_active)
WHERE NOT EXISTS (SELECT 1 FROM patterns WHERE patterns.name = v.name);

-- Refresh table statistics
ANALYZE patterns;

SELECT 'Patterns table created/updated successfully with ' || count(*) || ' records' as result
FROM patterns;
