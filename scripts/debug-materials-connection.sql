-- Debug script to check materials connection and patterns table
-- This will help us understand what's in the database

-- 1. Check if patterns table exists and its structure
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'patterns' 
ORDER BY ordinal_position;

-- 2. Count total patterns
SELECT COUNT(*) as total_patterns FROM patterns;

-- 3. Show sample patterns data
SELECT 
    id,
    name,
    category,
    finish_type,
    price_factor,
    active,
    created_at
FROM patterns 
ORDER BY created_at DESC 
LIMIT 10;

-- 4. Check unique categories
SELECT DISTINCT category, COUNT(*) as count
FROM patterns 
GROUP BY category
ORDER BY count DESC;

-- 5. Check unique finish types
SELECT DISTINCT finish_type, COUNT(*) as count
FROM patterns 
GROUP BY finish_type
ORDER BY count DESC;

-- 6. Check active vs inactive patterns
SELECT 
    active,
    COUNT(*) as count,
    AVG(price_factor) as avg_price_factor
FROM patterns 
GROUP BY active;

-- 7. Show any patterns with missing required fields
SELECT 
    id,
    name,
    category,
    finish_type,
    price_factor,
    CASE 
        WHEN name IS NULL OR name = '' THEN 'Missing name'
        WHEN category IS NULL OR category = '' THEN 'Missing category'
        WHEN finish_type IS NULL OR finish_type = '' THEN 'Missing finish_type'
        WHEN price_factor IS NULL THEN 'Missing price_factor'
        ELSE 'OK'
    END as status
FROM patterns
WHERE name IS NULL OR name = '' 
   OR category IS NULL OR category = ''
   OR finish_type IS NULL OR finish_type = ''
   OR price_factor IS NULL;
