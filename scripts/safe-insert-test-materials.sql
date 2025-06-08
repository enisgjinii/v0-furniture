-- First, let's check if the patterns table exists and what columns it has
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'patterns' AND table_schema = 'public'
ORDER BY ordinal_position;
