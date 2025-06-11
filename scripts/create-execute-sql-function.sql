-- Create a function to execute arbitrary SQL
-- This is needed for the setup script in the system management page
CREATE OR REPLACE FUNCTION execute_sql(sql_query TEXT) RETURNS VOID AS $$
BEGIN
  EXECUTE sql_query;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION execute_sql TO authenticated;
