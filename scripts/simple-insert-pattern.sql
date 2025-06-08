-- Insert a simple pattern without using the color column
INSERT INTO patterns (
    name, 
    category, 
    finish_type, 
    price_factor, 
    description
) VALUES (
    'Simple Test Pattern', 
    'solid-wood', 
    'solid', 
    1.2, 
    'A test pattern inserted via SQL'
);

-- Check if it was inserted
SELECT * FROM patterns WHERE name = 'Simple Test Pattern';
