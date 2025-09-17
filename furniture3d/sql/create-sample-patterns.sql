-- Create sample patterns with both category and finishType columns
INSERT INTO patterns (name, category, finishType, color_hex, thumbnail_url, price_factor)
VALUES 
  ('Oak Natural', 'solid-wood', 'wood', '#D4BE9C', NULL, 1.8),
  ('Walnut Classic', 'solid-wood', 'wood', '#5C4033', NULL, 2.0),
  ('White Marble', 'premium-decor', 'marble', '#F5F5F5', NULL, 2.2),
  ('Concrete Grey', 'premium-decor', 'concrete', '#808080', NULL, 1.5),
  ('Black Matte', 'premium-decor', 'matte', '#222222', NULL, 1.3),
  ('White Gloss', 'premium-decor', 'glossy', '#FFFFFF', NULL, 1.4);
