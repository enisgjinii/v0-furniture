-- Let's try a simple insert without ON CONFLICT
-- First check if patterns table exists
SELECT EXISTS (
   SELECT FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name = 'patterns'
);

-- If the table exists, let's see its structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'patterns' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Try to insert one simple record
INSERT INTO patterns (name, category) 
VALUES ('Test Oak', 'solid-wood');

-- Check what's in the table
SELECT * FROM patterns LIMIT 5;
