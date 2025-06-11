-- Insert sample data for testing
-- Run this after setting up tables and policies

-- Insert sample patterns
INSERT INTO patterns (name, description, category, color_hex, finish_type, price_factor) VALUES
    ('Oak Natural', 'Natural oak wood finish', 'solid-wood', '#D2B48C', 'natural', 1.2),
    ('Pine Stained', 'Stained pine wood', 'solid-wood', '#8B4513', 'stained', 1.0),
    ('White Laminate', 'Clean white laminate finish', 'laminate', '#FFFFFF', 'laminate', 0.8),
    ('Black Laminate', 'Sleek black laminate finish', 'laminate', '#000000', 'laminate', 0.8),
    ('Walnut Dark', 'Dark walnut wood finish', 'solid-wood', '#654321', 'natural', 1.5),
    ('Maple Light', 'Light maple wood finish', 'solid-wood', '#F5DEB3', 'natural', 1.3)
ON CONFLICT DO NOTHING;

-- Insert sample edge options
INSERT INTO edge_options (name, description, price_per_meter) VALUES
    ('PVC Edge Banding', 'Standard PVC edge banding', 2.5),
    ('Wood Veneer Edge', 'Real wood veneer edge banding', 5.0),
    ('ABS Edge Banding', 'Durable ABS edge banding', 3.0),
    ('No Edge', 'No edge treatment', 0.0)
ON CONFLICT DO NOTHING;

-- Insert sample hardware components
INSERT INTO hardware_components (name, description, category, price) VALUES
    ('Blum Hinge', 'High-quality cabinet hinge', 'hinges', 12.50),
    ('Soft Close Drawer Slide', 'Full extension soft close slide', 'slides', 25.00),
    ('Cabinet Handle', 'Modern cabinet handle', 'handles', 8.00),
    ('Shelf Pin', 'Adjustable shelf support pin', 'supports', 0.50),
    ('Magnetic Catch', 'Door magnetic catch', 'catches', 3.00)
ON CONFLICT DO NOTHING;
