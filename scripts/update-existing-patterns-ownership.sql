-- Update existing patterns to be owned by current user (for testing)

DO $$
DECLARE
    current_user_id UUID;
    updated_count INTEGER;
BEGIN
    -- Get current user ID
    current_user_id := auth.uid();
    
    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'No authenticated user found';
    END IF;
    
    -- Update patterns that don't have a created_by or have NULL created_by
    UPDATE patterns 
    SET created_by = current_user_id,
        updated_at = NOW()
    WHERE created_by IS NULL OR created_by != current_user_id;
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    
    RAISE NOTICE 'Updated % patterns to be owned by current user: %', updated_count, current_user_id;
    
    -- Show current pattern ownership
    RAISE NOTICE 'Current pattern ownership:';
    FOR rec IN 
        SELECT name, created_by, 
               CASE WHEN created_by = current_user_id THEN 'YOURS' ELSE 'OTHER' END as ownership
        FROM patterns 
        ORDER BY name
    LOOP
        RAISE NOTICE 'Pattern: % - Owner: % (%)', rec.name, rec.created_by, rec.ownership;
    END LOOP;
END $$;
