import { getSupabaseClient } from "@/utils/supabase-client"

export interface UserRole {
  id: string;
  name: string;
  description: string;
  permissions: Record<string, boolean>;
}

export interface RoleAssignment {
  id: string;
  user_id: string;
  role_id: string;
  assigned_by: string;
  assigned_at: string;
  notes?: string;
}

/**
 * Check if the current user has a specific role
 */
export async function hasRole(roleName: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()
    
    // First check the user's session
    const { data: { session }, error } = await supabase.auth.getSession()
    
    if (error || !session) {
      return false
    }
    
    // Special case for admin role - check app_metadata for backward compatibility
    if (roleName === 'admin' && session.user.app_metadata?.is_admin === true) {
      return true
    }
    
    // Use the FIXED database function to check for the role
    // This uses has_role_fixed instead of user_has_role to avoid the ambiguous column error
    const { data, error: fnError } = await supabase.rpc('has_role_fixed', {
      in_user_id: session.user.id,
      in_role_name: roleName
    })
    
    if (fnError) {
      console.error("Error checking user role:", fnError.message || fnError)
      
      // Fallback to legacy method if the function fails
      return fallbackRoleCheck(session.user.id, roleName)
    }
    
    return !!data
  } catch (error) {
    // Log the error message if available, otherwise log the error object
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error("Error checking user role:", errorMessage, error);
    return false
  }
}

/**
 * Check if the current user has any of the specified roles (at least one)
 */
export async function hasAnyRole(roleNames: string[]): Promise<boolean> {
  for (const roleName of roleNames) {
    if (await hasRole(roleName)) {
      return true
    }
  }
  
  return false
}

/**
 * Legacy method to check for a role in the profiles table
 * Used as fallback if the RPC function isn't available
 */
async function fallbackRoleCheck(userId: string, roleName: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()
    
    // Special case for admin role check
    if (roleName === 'admin') {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role_id')
        .eq('id', userId)
      .single()
    
    if (profileError || !profile?.role_id) {
      return false
    }
    
    const { data: role, error: roleError } = await supabase
      .from('user_roles')
      .select('name')
      .eq('id', profile.role_id)
      .single()
    
      return role?.name === 'admin'
    }
    
    // Check for role assignments
    const { data: assignments, error: assignmentError } = await supabase
      .from('role_assignments')
      .select('role_id')
      .eq('user_id', userId)
    
    if (assignmentError || !assignments?.length) {
      return false
    }
    
    const roleIds = assignments.map(a => a.role_id)
    
    // Get the roles with matching IDs
    const { data: roles, error: rolesError } = await supabase
      .from('user_roles')
      .select('name')
      .in('id', roleIds)
    
    if (rolesError || !roles?.length) {
      return false
    }
    
    return roles.some(r => r.name === roleName)
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error("Error in fallback role check:", errorMessage, error);
    return false
  }
}

/**
 * Check if the current user has a specific permission
 */
export async function hasPermission(permission: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()
    
    // First check the user's session
    const { data: { session }, error } = await supabase.auth.getSession()
    
    if (error || !session) {
      return false
    }
    
    // Special case for admin role - admins have all permissions
    if (session.user.app_metadata?.is_admin === true) {
      return true
    }
    
    // Call the user_has_permission function
    const { data, error: permError } = await supabase.rpc('user_has_permission', {
      user_id: session.user.id,
      permission: permission
    })
    
    if (permError) {
      console.error("Error checking permission:", permError)
      
      // Fallback: check all user roles manually
      const userRoles = await getUserRoles()
      if (!userRoles.length) return false
      
      // Check if any role has the permission
      return userRoles.some(role => role.permissions[permission] === true)
    }
    
    return !!data
  } catch (error) {
    console.error("Error checking user permission:", error)
    return false
  }
}

/**
 * Get all of the current user's assigned roles
 */
export async function getUserRoles(): Promise<UserRole[]> {
  try {
    const supabase = getSupabaseClient()
    
    // Get the user's session
    const { data: { session }, error } = await supabase.auth.getSession()
    
    if (error || !session) {
      return []
    }
    
    // Special case for admin role - check app_metadata for backward compatibility
    if (session.user.app_metadata?.is_admin === true) {
      // Get the admin role and add it
      const { data: adminRole } = await supabase
        .from('user_roles')
        .select('id, name, description, permissions')
        .eq('name', 'admin')
        .single()
        
      const roles = adminRole ? [adminRole as UserRole] : []
      
      // Still get any other assigned roles
      const { data: assignments } = await supabase
        .from('role_assignments')
        .select('role_id')
        .eq('user_id', session.user.id)
      
      if (assignments?.length) {
        const roleIds = assignments.map(a => a.role_id)
        
        // Get the roles with matching IDs
        const { data: otherRoles } = await supabase
          .from('user_roles')
          .select('id, name, description, permissions')
          .in('id', roleIds)
          .neq('name', 'admin') // Exclude admin role as we've already added it
        
        if (otherRoles?.length) {
          roles.push(...otherRoles as UserRole[])
        }
      }
      
      return roles
    }
    
    // Try using the database function with the fixed version
    const { data: roleData, error: fnError } = await supabase.rpc('get_user_roles', {
      p_user_id: session.user.id  // Note: This matches our updated function parameter name
    })
    
    if (!fnError && roleData) {
      return roleData as UserRole[]
    }
    
    // Fallback: get roles from role_assignments
    const { data: assignments, error: assignmentError } = await supabase
      .from('role_assignments')
      .select('role_id')
      .eq('user_id', session.user.id)
    
    if (assignmentError || !assignments?.length) {
      // Legacy: check profile for a single role
      const { data: profile } = await supabase
        .from('profiles')
      .select('role_id')
      .eq('id', session.user.id)
      .single()
    
      if (profile?.role_id) {
        const { data: role } = await supabase
          .from('user_roles')
          .select('id, name, description, permissions')
          .eq('id', profile.role_id)
          .single()
        
        return role ? [role as UserRole] : []
      }
      
      return []
    }
    
    const roleIds = assignments.map(a => a.role_id)
    
    // Get the roles with matching IDs
    const { data: roles, error: rolesError } = await supabase
      .from('user_roles')
      .select('id, name, description, permissions')
      .in('id', roleIds)
    
    if (rolesError || !roles?.length) {
      return []
    }
    
    return roles as UserRole[]
  } catch (error) {
    console.error("Error getting user roles:", error)
    return []
  }
}

/**
 * Get the primary role for UI purposes - admin > operator > user
 * This is useful when we need to show a single role in the UI
 */
export async function getPrimaryUserRole(): Promise<UserRole | null> {
  const roles = await getUserRoles()
  if (!roles.length) return null
  
  // Priority order: admin > operator > custom roles > user
  const adminRole = roles.find(role => role.name === 'admin')
  if (adminRole) return adminRole
  
  const operatorRole = roles.find(role => role.name === 'operator')
  if (operatorRole) return operatorRole
  
  // Return any other role that's not 'user'
  const otherRole = roles.find(role => role.name !== 'user')
  if (otherRole) return otherRole
  
  // Return the first role (likely 'user')
  return roles[0]
}

/**
 * Get a list of all available roles (admin only)
 */
export async function getAllRoles(): Promise<UserRole[]> {
  try {
    const supabase = getSupabaseClient()
    
    // Check if the user is an admin
    const isAdmin = await hasRole('admin')
    
    if (!isAdmin) {
      throw new Error("Only administrators can view all roles")
    }
    
    // Get all roles
    const { data: roles, error } = await supabase
      .from('user_roles')
      .select('id, name, description, permissions')
      .order('name')
    
    if (error) {
      throw error
    }
    
    return roles as UserRole[]
  } catch (error) {
    console.error("Error getting all roles:", error)
    return []
  }
}

/**
 * Add a role to a user (admin only)
 */
export async function addRoleToUser(userId: string, roleName: string, notes?: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()
    
    // Check if the current user is an admin
    const isAdmin = await hasRole('admin')
    
    if (!isAdmin) {
      throw new Error("Only administrators can assign roles")
    }
    
    // Get the current user's ID for the audit log
    const { data: { session } } = await supabase.auth.getSession()
    const currentUserId = session?.user?.id
    
    if (!currentUserId) {
      throw new Error("User not authenticated")
    }
    
    // Call the assign_role_to_user function
    const { data, error } = await supabase.rpc('assign_role_to_user', {
      target_user_id: userId,
      role_name: roleName,
      assigning_user_id: currentUserId,
      assignment_notes: notes
    })
    
    if (error) {
      throw error
    }
    
    return !!data
  } catch (error) {
    console.error("Error adding role to user:", error)
    return false
  }
}

/**
 * Remove a role from a user (admin only)
 */
export async function removeRoleFromUser(userId: string, roleName: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()
    
    // Check if the current user is an admin
    const isAdmin = await hasRole('admin')
    
    if (!isAdmin) {
      throw new Error("Only administrators can remove roles")
    }
    
    // Get the current user's ID for the audit log
    const { data: { session } } = await supabase.auth.getSession()
    const currentUserId = session?.user?.id
    
    if (!currentUserId) {
      throw new Error("User not authenticated")
    }
    
    // Call the remove_role_from_user function
    const { data, error } = await supabase.rpc('remove_role_from_user', {
      target_user_id: userId,
      role_name: roleName,
      removing_user_id: currentUserId
    })
    
    if (error) {
      throw error
    }
    
    return !!data
  } catch (error) {
    console.error("Error removing role from user:", error)
    return false
  }
}

/**
 * Migrate users from the single-role to multi-role system (admin only)
 */
export async function migrateToMultiRoleSystem(): Promise<number> {
  try {
    const supabase = getSupabaseClient()
    
    // Check if the current user is an admin
    const isAdmin = await hasRole('admin')
    
    if (!isAdmin) {
      throw new Error("Only administrators can perform system migrations")
    }
    
    // Get the current user's ID
    const { data: { session } } = await supabase.auth.getSession()
    const currentUserId = session?.user?.id
    
    if (!currentUserId) {
      throw new Error("User not authenticated")
    }
    
    // Call the migration function
    const { data, error } = await supabase.rpc('migrate_user_to_multi_role', {
      admin_user_id: currentUserId
    })
    
    if (error) {
      throw error
    }
    
    return data as number
  } catch (error) {
    console.error("Error migrating to multi-role system:", error)
    return 0
  }
}

/**
 * Get all users with their assigned roles (admin only)
 */
export async function getUsersWithRoles(): Promise<{
  id: string;
  email?: string;
  full_name?: string;
  roles: { name: string; id: string }[];
}[]> {
  try {
    const supabase = getSupabaseClient()
    
    // Check if the user is an admin
    const isAdmin = await hasRole('admin')
    
    if (!isAdmin) {
      throw new Error("Only administrators can view user roles")
    }
    
    // Get all profiles
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select(`id, full_name`)
    
    if (profileError || !profiles) {
      throw profileError || new Error("Failed to fetch profiles")
    }
    
    // Get all roles first (this is more efficient)
    const { data: roles, error: rolesError } = await supabase
      .from('user_roles')
      .select('id, name')
    
    if (rolesError) {
      console.error("Error fetching roles:", rolesError.message || rolesError)
      throw rolesError || new Error("Failed to fetch roles")
    }
    
    // Create a map of role IDs to role names for easy lookup
    const roleMap = (roles || []).reduce((map, role) => {
      map[role.id] = { id: role.id, name: role.name }
      return map
    }, {} as Record<string, { id: string; name: string }>)

    // Initialize user roles map with empty arrays for all profiles
    const userRolesMap = new Map<string, { id: string; name: string }[]>()
    for (const profile of profiles) {
      userRolesMap.set(profile.id, [])
    }
    
    try {
      // Get all role assignments
      const { data: assignments, error: assignmentsError } = await supabase
        .from('role_assignments')
        .select(`user_id, role_id`)
      
      if (assignmentsError) {
        console.error("Error fetching role assignments:", assignmentsError.message || assignmentsError)
        // Continue execution with what we have, don't throw
      } else if (assignments) {
        // Process role assignments if we have them
        for (const assignment of assignments) {
          const userRoles = userRolesMap.get(assignment.user_id) || []
          if (roleMap[assignment.role_id]) {
            userRoles.push(roleMap[assignment.role_id])
            userRolesMap.set(assignment.user_id, userRoles)
          }
        }
      }
    } catch (assignmentError) {
      // Just log the error and continue with the profiles
      console.error("Error processing role assignments:", 
        assignmentError instanceof Error ? assignmentError.message : assignmentError)
    }
    
    // Format the results
    return profiles.map(profile => ({
      id: profile.id,
      full_name: profile.full_name,
      roles: userRolesMap.get(profile.id) || []
    }))
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error("Error getting users with roles:", errorMessage, error)
    return []
  }
} 