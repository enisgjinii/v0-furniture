# Edge Options RLS Implementation and Testing Plan

## Implementation Steps

1. **Apply the SQL Migration**
   - Execute the `supabase/edge-options-table.sql` migration using your Supabase CLI or dashboard
   - Verify that the edge_options table is created with the correct schema
   - Verify that RLS policies are properly enabled and applied

2. **Verify the EdgeCreator Component's Functionality**
   - The separate EdgeCreator component has been implemented following the pattern used for hardware components and materials
   - It has detailed logging for better debugging
   - The form correctly validates and submits data to the Supabase database

3. **Test RLS Policies**
   - Ensure non-admin users can only view active edge options but cannot create/edit/delete them
   - Ensure admin users can view all edge options (including inactive ones) and can create/edit/delete them
   - Verify that edge option changes are properly logged in the product_change_logs table

## Testing Scenarios

### Admin User Tests

1. **View All Edge Options**
   - Log in as an admin user
   - Visit the admin/edges page
   - Verify all edge options (including inactive ones) are displayed

2. **Create Edge Option**
   - Click "Add Edge Option" button
   - Fill out the form with valid data
   - Submit the form
   - Verify the edge option is created in the database
   - Verify an entry is added to product_change_logs

3. **Edit Edge Option**
   - Select an existing edge option
   - Modify its properties
   - Save changes
   - Verify changes are saved in the database
   - Verify an entry is added to product_change_logs

4. **Toggle Edge Option Status**
   - Change the active status of an edge option
   - Verify the status is updated in the database
   - Verify an entry is added to product_change_logs

5. **Delete Edge Option**
   - Delete an edge option
   - Verify it is removed from the database
   - Verify an entry is added to product_change_logs

### Non-Admin User Tests

1. **View Edge Options**
   - Log in as a non-admin user
   - Verify only active edge options are visible
   - Verify inactive edge options are not accessible

2. **Create/Edit/Delete Attempts**
   - Attempt to create, edit, or delete an edge option
   - Verify these operations are blocked by RLS policies
   - Verify appropriate error messages are displayed

## Debugging Tips

1. **Check Server Logs**
   - If operations fail, check the server logs for detailed error messages
   - Look for Supabase RLS policy rejection messages

2. **Verify Admin Status**
   - Ensure the admin user has the correct JWT claims (`app_metadata.is_admin`)
   - Check that the `hasRole('admin')` function is correctly detecting admin status

3. **Check Database Directly**
   - Use Supabase SQL editor to query the edge_options table directly
   - Verify data is being stored with the expected schema and values

4. **Verify Trigger Functions**
   - Check that the SECURITY DEFINER functions are working correctly
   - Verify that product_change_logs entries are being created 