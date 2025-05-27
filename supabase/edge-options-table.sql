-- Create edge_options table
CREATE TABLE IF NOT EXISTS public.edge_options (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price_per_meter NUMERIC(10, 2) NOT NULL,
    compatible_materials TEXT[] DEFAULT '{}',
    images JSONB DEFAULT '[]',
    thumbnail_url TEXT,
    active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Add RLS policies
ALTER TABLE public.edge_options ENABLE ROW LEVEL SECURITY;

-- Drop existing read policies
DROP POLICY IF EXISTS "Anyone can read active edge options" ON public.edge_options;
DROP POLICY IF EXISTS "Admins can read all edge options" ON public.edge_options;

-- Create comprehensive read policy for edge options
CREATE POLICY "Read edge options based on role and status" 
ON public.edge_options 
FOR SELECT 
USING ((active = true) OR user_has_role('admin'::text) OR user_has_role('operator'::text));

-- Only admins can insert edge options
CREATE POLICY "Only admins can insert edge options" 
ON public.edge_options 
FOR INSERT 
WITH CHECK (
    auth.jwt() ? 'app_metadata' AND 
    auth.jwt()->>'app_metadata'::text ? 'is_admin'
);

-- Only admins can update edge options
CREATE POLICY "Only admins can update edge options" 
ON public.edge_options 
FOR UPDATE 
USING (
    auth.jwt() ? 'app_metadata' AND 
    auth.jwt()->>'app_metadata'::text ? 'is_admin'
);

-- Only admins can delete edge options
CREATE POLICY "Only admins can delete edge options" 
ON public.edge_options 
FOR DELETE 
USING (
    auth.jwt() ? 'app_metadata' AND 
    auth.jwt()->>'app_metadata'::text ? 'is_admin'
);

-- Create a trigger function to set updated_at on updates
CREATE OR REPLACE FUNCTION public.handle_edge_options_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a trigger to update updated_at on row updates
CREATE TRIGGER set_edge_options_updated_at
BEFORE UPDATE ON public.edge_options
FOR EACH ROW
EXECUTE FUNCTION public.handle_edge_options_updated_at();

-- Create a function for logging changes to edge options
CREATE OR REPLACE FUNCTION public.log_edge_option_changes()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.product_change_logs (
        table_name,
        record_id,
        action,
        old_data,
        new_data,
        changed_by
    ) VALUES (
        'edge_options',
        CASE
            WHEN TG_OP = 'DELETE' THEN OLD.id
            ELSE NEW.id
        END,
        TG_OP,
        CASE 
            WHEN TG_OP = 'DELETE' THEN row_to_json(OLD)
            WHEN TG_OP = 'UPDATE' THEN row_to_json(OLD)
            ELSE NULL
        END,
        CASE
            WHEN TG_OP = 'DELETE' THEN NULL
            ELSE row_to_json(NEW)
        END,
        CASE
            WHEN TG_OP = 'DELETE' THEN auth.uid()
            ELSE NEW.created_by
        END
    );
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers for insert, update, and delete operations
CREATE TRIGGER log_edge_option_insert
AFTER INSERT ON public.edge_options
FOR EACH ROW
EXECUTE FUNCTION public.log_edge_option_changes();

CREATE TRIGGER log_edge_option_update
AFTER UPDATE ON public.edge_options
FOR EACH ROW
EXECUTE FUNCTION public.log_edge_option_changes();

CREATE TRIGGER log_edge_option_delete
AFTER DELETE ON public.edge_options
FOR EACH ROW
EXECUTE FUNCTION public.log_edge_option_changes();
