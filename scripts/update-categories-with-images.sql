-- Update existing categories with image URLs
UPDATE categories SET 
  image_url = '/placeholder.svg?height=200&width=200',
  updated_at = NOW()
WHERE abbreviation = 'SW' AND image_url IS NULL;

UPDATE categories SET 
  image_url = '/placeholder.svg?height=200&width=200',
  updated_at = NOW()
WHERE abbreviation = 'PLY' AND image_url IS NULL;

-- Adding specific images for MDF and Particleboard
UPDATE categories SET 
  image_url = '/placeholder.svg?height=200&width=200',
  updated_at = NOW()
WHERE abbreviation = 'MDF' AND image_url IS NULL;

UPDATE categories SET 
  image_url = '/placeholder.svg?height=200&width=200',
  updated_at = NOW()
WHERE abbreviation = 'PB' AND image_url IS NULL;

UPDATE categories SET 
  image_url = '/placeholder.svg?height=200&width=200',
  updated_at = NOW()
WHERE abbreviation = 'LAM' AND image_url IS NULL;

UPDATE categories SET 
  image_url = '/placeholder.svg?height=200&width=200',
  updated_at = NOW()
WHERE abbreviation = 'VEN' AND image_url IS NULL;
