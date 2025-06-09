-- Add missing columns to patterns table
-- This script adds columns that are expected by the application but may be missing

-- First, let's check what columns exist and add missing ones
DO $$ 
BEGIN
    -- Add active column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'active') THEN
        ALTER TABLE patterns ADD COLUMN active BOOLEAN DEFAULT true;
        RAISE NOTICE 'Added active column to patterns table';
    END IF;

    -- Add base_price column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'base_price') THEN
        ALTER TABLE patterns ADD COLUMN base_price DECIMAL(10,2) DEFAULT 0;
        RAISE NOTICE 'Added base_price column to patterns table';
    END IF;

    -- Add price_per_sqm column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'price_per_sqm') THEN
        ALTER TABLE patterns ADD COLUMN price_per_sqm DECIMAL(10,2) DEFAULT 0;
        RAISE NOTICE 'Added price_per_sqm column to patterns table';
    END IF;

    -- Add images column if it doesn't exist (JSONB array)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'images') THEN
        ALTER TABLE patterns ADD COLUMN images JSONB DEFAULT '[]'::jsonb;
        RAISE NOTICE 'Added images column to patterns table';
    END IF;

    -- Add available_dimensions column if it doesn't exist (JSONB array)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'available_dimensions') THEN
        ALTER TABLE patterns ADD COLUMN available_dimensions JSONB DEFAULT '[{"width": 2440, "height": 1220, "thickness": 18}]'::jsonb;
        RAISE NOTICE 'Added available_dimensions column to patterns table';
    END IF;

    -- Add wait_time_days column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'patterns' AND column_name = 'wait_time_days') THEN
        ALTER TABLE patterns ADD COLUMN wait_time_days INTEGER DEFAULT 5;
        RAISE NOTICE 'Added wait_time_days column to patterns table';
    END IF;

    -- Update existing records to have active = true if they're null
    UPDATE patterns SET active = true WHERE active IS NULL;
    
    RAISE NOTICE 'Successfully updated patterns table schema';
END $$;

-- Create an index on the active column for better performance
CREATE INDEX IF NOT EXISTS idx_patterns_active ON patterns(active);

-- Show the current structure
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'patterns' 
ORDER BY ordinal_position;
