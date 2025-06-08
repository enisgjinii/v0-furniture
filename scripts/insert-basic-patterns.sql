-- Insert some basic test patterns
INSERT INTO patterns (name, category, color, finish_type, price_factor) VALUES
('Oak Wood', 'solid-wood', '#D2B48C', 'solid', 1.2),
('Pine Wood', 'solid-wood', '#F5DEB3', 'solid', 0.8),
('Birch Plywood', 'plywood', '#F5F5DC', 'solid', 1.0),
('MDF Board', 'mdf', '#FFFFFF', 'solid', 0.6),
('Walnut Wood', 'solid-wood', '#8B4513', 'solid', 2.0)
ON CONFLICT (name) DO NOTHING;

-- Check what we inserted
SELECT * FROM patterns ORDER BY name;
