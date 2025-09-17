-- Update existing categories to ensure they have proper structure for image uploads
-- Images should be uploaded through the admin interface following the pattern:
-- categories/[category-id]/[timestamp]-[filename]

UPDATE categories 
SET 
  name = 'Medium Density Fiberboard',
  description = 'High-quality engineered wood product made from wood fibers, wax, and resin'
WHERE abbreviation = 'MDF';

UPDATE categories 
SET 
  name = 'Particle Board',
  description = 'Engineered wood product made from wood chips, sawmill shavings, and synthetic resin'
WHERE abbreviation = 'PB';

-- Ensure all categories have proper full names
UPDATE categories 
SET name = 'Plywood'
WHERE abbreviation = 'PL' AND name != 'Plywood';

UPDATE categories 
SET name = 'Hardwood'
WHERE abbreviation = 'HW' AND name != 'Hardwood';

UPDATE categories 
SET name = 'Softwood'
WHERE abbreviation = 'SW' AND name != 'Softwood';

-- Note: Images should be uploaded through the admin interface at /admin/categories
-- Each category can be edited to add images which will be stored in the pattern:
-- categories/[category-id]/[timestamp]-[filename]
