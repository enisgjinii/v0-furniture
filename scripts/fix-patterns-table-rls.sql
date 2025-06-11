-- Fix RLS policies for patterns table to avoid user_id ambiguity

-- First, check if patterns table exists and has proper structure
DO $$
BEGIN
    -- Check if patterns table exists
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'patterns') THEN
        RAISE NOTICE 'Creating patterns table...';
        
        CREATE TABLE patterns (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            category VARCHAR(100) DEFAULT 'wood',
            finish_type VARCHAR(100) DEFAULT 'natural',
            price_factor DECIMAL(10,2) DEFAULT 1.0,
            base_price DECIMAL(10,2) NOT NULL DEFAULT 0,
            price_per_sqm DECIMAL(10,2) NOT NULL DEFAULT 0,
            thumbnail_url TEXT,
            images JSONB DEFAULT '[]'::jsonb,
            available_dimensions JSONB DEFAULT '[{"width": 2440, "height": 1220, "thickness": 18}]'::jsonb,
            wait_time_days INTEGER DEFAULT 5,
            active BOOLEAN DEFAULT true,
            user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        
        -- Create indexes
        CREATE INDEX IF NOT EXISTS idx_patterns_category ON patterns(category);
        CREATE INDEX IF NOT EXISTS idx_patterns_active ON patterns(active);
        CREATE INDEX IF NOT EXISTS idx_patterns_user_id ON patterns(user_id);
        CREATE INDEX IF NOT EXISTS idx_patterns_name ON patterns(name);
        
        RAISE NOTICE 'Patterns table created successfully';
    ELSE
        RAISE NOTICE 'Patterns table already exists';
        
        -- Add user_id column if it doesn't exist
        IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'patterns' AND column_name = 'user_id') THEN
            ALTER TABLE patterns ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
            CREATE INDEX IF NOT EXISTS idx_patterns_user_id ON patterns(user_id);
            RAISE NOTICE 'Added user_id column to patterns table';
        END IF;
    END IF;
END $$;

-- Drop existing RLS policies to avoid conflicts
DROP POLICY IF EXISTS "patterns_select_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_insert_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_update_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_delete_policy" ON patterns;

-- Enable RLS
ALTER TABLE patterns ENABLE ROW LEVEL SECURITY;

-- Create clear, non-ambiguous RLS policies
CREATE POLICY "patterns_select_policy" ON patterns
    FOR SELECT
    USING (
        active = true OR 
        auth.uid() = patterns.user_id OR
        EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid() 
            AND ur.role IN ('admin', 'operator')
        )
    );

CREATE POLICY "patterns_insert_policy" ON patterns
    FOR INSERT
    WITH CHECK (
        auth.uid() IS NOT NULL AND
        (
            auth.uid() = patterns.user_id OR
            EXISTS (
                SELECT 1 FROM user_roles ur 
                WHERE ur.user_id = auth.uid() 
                AND ur.role = 'admin'
            )
        )
    );

CREATE POLICY "patterns_update_policy" ON patterns
    FOR UPDATE
    USING (
        auth.uid() = patterns.user_id OR
        EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid() 
            AND ur.role IN ('admin', 'operator')
        )
    )
    WITH CHECK (
        auth.uid() = patterns.user_id OR
        EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid() 
            AND ur.role IN ('admin', 'operator')
        )
    );

CREATE POLICY "patterns_delete_policy" ON patterns
    FOR DELETE
    USING (
        auth.uid() = patterns.user_id OR
        EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid() 
            AND ur.role = 'admin'
        )
    );

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON patterns TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;

-- Create or update the updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_patterns_updated_at ON patterns;
CREATE TRIGGER update_patterns_updated_at
    BEFORE UPDATE ON patterns
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Verify the setup
DO $$
BEGIN
    RAISE NOTICE 'Patterns table RLS policies have been updated successfully';
    RAISE NOTICE 'Table structure: %', (
        SELECT string_agg(column_name || ' ' || data_type, ', ')
        FROM information_schema.columns 
        WHERE table_name = 'patterns'
        ORDER BY ordinal_position
    );
END $$;
