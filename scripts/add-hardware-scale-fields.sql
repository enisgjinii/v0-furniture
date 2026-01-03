-- Add scale fields to hardware_components table for 3D model scaling

-- Add scale columns if they don't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='hardware_components' AND column_name='scale_x') THEN
        ALTER TABLE hardware_components ADD COLUMN scale_x numeric DEFAULT 1.0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='hardware_components' AND column_name='scale_y') THEN
        ALTER TABLE hardware_components ADD COLUMN scale_y numeric DEFAULT 1.0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='hardware_components' AND column_name='scale_z') THEN
        ALTER TABLE hardware_components ADD COLUMN scale_z numeric DEFAULT 1.0;
    END IF;
END $$;

-- Verify the new columns
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'hardware_components' 
  AND column_name IN ('scale_x', 'scale_y', 'scale_z')
ORDER BY column_name;
