-- Create a function to get table column information
-- This allows querying information_schema via RPC
CREATE OR REPLACE FUNCTION get_table_columns(
  table_name_param text,
  schema_name_param text DEFAULT 'public'
)
RETURNS TABLE (
  column_name text,
  data_type text,
  is_nullable text
) 
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    column_name::text,
    data_type::text,
    is_nullable::text
  FROM information_schema.columns
  WHERE table_name = table_name_param
    AND table_schema = schema_name_param
  ORDER BY ordinal_position;
$$;
