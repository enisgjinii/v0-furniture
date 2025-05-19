import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// TEMPORARY - Set to true to bypass auth checks for testing
const BYPASS_AUTH = true;

export async function middleware(request: NextRequest) {
  // Determine required role based on the route
  const isAdminRoute = request.nextUrl.pathname.startsWith('/admin')
  const isOperatorRoute = request.nextUrl.pathname.startsWith('/operator')
  
  console.log("[Middleware] Checking route:", request.nextUrl.pathname);
  console.log("[Middleware] Route type - Admin:", isAdminRoute, "Operator:", isOperatorRoute);
  
  // TEMPORARY - Skip all checks when testing
  if (BYPASS_AUTH) {
    console.log("[Middleware] BYPASSING AUTH CHECK FOR TESTING");
    return NextResponse.next();
  }
  
  // Skip middleware for non-protected routes
  if (!isAdminRoute && !isOperatorRoute) {
    return NextResponse.next()
  }

  // Get auth cookie
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  // Correctly identify Supabase auth cookie - they have project-specific names
  const projectRef = supabaseUrl.match(/([^.]+)\.supabase\.co/)?.[1] || '';
  
  // Find the Supabase auth token
  let authToken = null;
  
  // Log all cookies for debugging
  const allCookies = request.cookies.getAll();
  console.log("[Middleware] All cookie names:", allCookies.map(c => c.name).join(', '));
  
  // Check for supabase auth cookies in all possible formats
  // Format 1: sb-{project-ref}-auth-token
  const projectSpecificCookie = `sb-${projectRef}-auth-token`;
  const authCookie = request.cookies.get(projectSpecificCookie)?.value;
  
  if (authCookie) {
    console.log(`[Middleware] Found project-specific auth cookie: ${projectSpecificCookie}`);
    authToken = authCookie;
  } else {
    // Try other potential formats
    console.log("[Middleware] Checking alternate cookie formats");
    
    // Format 2: project-specific access token without sb- prefix
    const accessTokenCookie = request.cookies.get(`${projectRef}-access-token`)?.value;
    if (accessTokenCookie) {
      console.log(`[Middleware] Found access token cookie: ${projectRef}-access-token`);
      authToken = accessTokenCookie;
    } else {
      // Format 3: Generic sb-auth-token (legacy)
      const legacyCookie = request.cookies.get('sb-auth-token')?.value;
      if (legacyCookie) {
        console.log("[Middleware] Found legacy auth cookie: sb-auth-token");
        authToken = legacyCookie;
      } else {
        // Format 4: Any cookie containing auth
        for (const cookie of allCookies) {
          if (cookie.name.includes('auth') || cookie.name.includes('access')) {
            console.log(`[Middleware] Found potential auth cookie: ${cookie.name}`);
            authToken = cookie.value;
            break;
          }
        }
      }
    }
  }
  
  console.log("[Middleware] Auth token exists:", !!authToken);
  
  if (!authToken) {
    // No auth cookie found, redirect to login
    console.log("[Middleware] Redirecting - no auth token found");
    return NextResponse.redirect(new URL('/', request.url))
  }
  
  try {
    // Validate the session by calling Supabase directly
    console.log("[Middleware] Validating Supabase session with token");
    const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'apikey': supabaseKey
      }
    })
    
    if (!response.ok) {
      // Invalid session, redirect to login
      console.log("[Middleware] Redirecting - invalid session response:", response.status);
      return NextResponse.redirect(new URL('/', request.url))
    }
    
    // Get user data
    const userData = await response.json()
    console.log("[Middleware] User ID:", userData.id);
    console.log("[Middleware] User app_metadata:", JSON.stringify(userData.app_metadata));
    
    // Check if the user has admin privileges in app_metadata (legacy method)
    const isAdminLegacy = userData.app_metadata?.is_admin === true
    console.log("[Middleware] Legacy admin check:", isAdminLegacy);
    
    // For admin routes, legacy admin access is sufficient
    if (isAdminRoute && isAdminLegacy) {
      // User is an admin via legacy method, allow access to admin routes
      console.log("[Middleware] Access granted via legacy admin");
      return NextResponse.next()
    }
    
    // For operator routes, legacy admin is still sufficient
    if (isOperatorRoute && isAdminLegacy) {
      // User is an admin via legacy method, allow access to operator routes as well
      console.log("[Middleware] Access granted to operator route via legacy admin");
      return NextResponse.next()
    }
    
    // If not admin by legacy method, check role-based system
    const userId = userData.id
    
    // Try the new multi-role system first (using role_assignments)
    console.log("[Middleware] Checking multi-role system");
    
    try {
      // Use the user_has_role RPC function if available
      const rpcResponse = await fetch(
        `${supabaseUrl}/rest/v1/rpc/has_role_fixed`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseKey,
            'Authorization': `Bearer ${authToken}`,
            'Prefer': 'return=representation'
          },
          body: JSON.stringify({
            in_user_id: userId,
            in_role_name: isAdminRoute ? 'admin' : (isOperatorRoute ? 'operator' : '')
          })
        }
      );
      
      // If the RPC call succeeds, use its result
      if (rpcResponse.ok) {
        const hasRole = await rpcResponse.json();
        console.log(`[Middleware] RPC has_role_fixed result:`, hasRole);
        
        if (hasRole === true) {
          console.log("[Middleware] Access granted via RPC role check");
          return NextResponse.next();
        }
        
        // Special case: for operator routes, check for admin role too
        if (isOperatorRoute) {
          const adminRpcResponse = await fetch(
            `${supabaseUrl}/rest/v1/rpc/has_role_fixed`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'apikey': supabaseKey,
                'Authorization': `Bearer ${authToken}`,
                'Prefer': 'return=representation'
              },
              body: JSON.stringify({
                in_user_id: userId,
                in_role_name: 'admin'
              })
            }
          );
          
          if (adminRpcResponse.ok) {
            const hasAdminRole = await adminRpcResponse.json();
            if (hasAdminRole === true) {
              console.log("[Middleware] Operator access granted via admin role");
              return NextResponse.next();
            }
          }
        }
      }
    } catch (rpcError) {
      console.log("[Middleware] RPC function failed, falling back to manual check:", rpcError);
    }
    
    // Manual check - fetch role assignments directly
    console.log("[Middleware] Checking direct role assignments");
    const assignmentsResponse = await fetch(
      `${supabaseUrl}/rest/v1/role_assignments?user_id=eq.${userId}&select=role_id`,
      {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${authToken}`
        }
      }
    );
    
    if (assignmentsResponse.ok) {
      const assignments = await assignmentsResponse.json();
      console.log("[Middleware] Role assignments:", JSON.stringify(assignments));
      
      if (assignments.length > 0) {
        // User has role assignments, get the role details
        const roleIds = assignments.map((a: any) => a.role_id);
        
        const rolesResponse = await fetch(
          `${supabaseUrl}/rest/v1/user_roles?id=in.(${roleIds.join(',')})&select=name`,
          {
            headers: {
              'apikey': supabaseKey,
              'Authorization': `Bearer ${authToken}`
            }
          }
        );
        
        if (rolesResponse.ok) {
          const roles = await rolesResponse.json();
          console.log("[Middleware] Roles:", JSON.stringify(roles));
          
          const roleNames = roles.map((r: any) => r.name);
          
          if (isAdminRoute && roleNames.includes('admin')) {
            console.log("[Middleware] Admin access granted via role assignments");
            return NextResponse.next();
          }
          
          if (isOperatorRoute && (roleNames.includes('operator') || roleNames.includes('admin'))) {
            console.log("[Middleware] Operator access granted via role assignments");
            return NextResponse.next();
          }
        }
      }
    }
    
    // Fallback to legacy profile role (single role) if multi-role failed
    console.log("[Middleware] Fallback to legacy single-role system");
    
    // Fetch the user's profile with role information
    console.log("[Middleware] Fetching profile for role check");
    const profileResponse = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${userId}&select=role_id`, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${authToken}`
      }
    })
    
    if (!profileResponse.ok) {
      console.log("[Middleware] Redirecting - profile fetch failed");
      return NextResponse.redirect(new URL('/', request.url))
    }
    
    const profileData = await profileResponse.json()
    console.log("[Middleware] Profile data:", JSON.stringify(profileData));
    
    if (!profileData.length || !profileData[0].role_id) {
      // No profile or role found
      console.log("[Middleware] Redirecting - no profile or role_id");
      return NextResponse.redirect(new URL('/', request.url))
    }
    
    // Get the role details
    console.log("[Middleware] Fetching role details");
    const roleResponse = await fetch(
      `${supabaseUrl}/rest/v1/user_roles?id=eq.${profileData[0].role_id}&select=name`, {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${authToken}`
        }
      }
    )
    
    if (!roleResponse.ok) {
      console.log("[Middleware] Redirecting - role fetch failed");
      return NextResponse.redirect(new URL('/', request.url))
    }
    
    const roleData = await roleResponse.json()
    console.log("[Middleware] Role data:", JSON.stringify(roleData));
    
    if (roleData.length === 0) {
      console.log("[Middleware] Redirecting - no role data");
      return NextResponse.redirect(new URL('/', request.url))
    }
    
    const userRole = roleData[0].name
    console.log("[Middleware] User role:", userRole);
    
    // For admin routes, user must have admin role (or legacy admin, which we already checked)
    if (isAdminRoute && userRole !== 'admin') {
      console.log("[Middleware] Redirecting - not admin role");
      return NextResponse.redirect(new URL('/', request.url))
    }
    
    // For operator routes, user can have admin or operator role (or legacy admin, which we already checked)
    if (isOperatorRoute && userRole !== 'admin' && userRole !== 'operator') {
      console.log("[Middleware] Redirecting - not operator or admin role");
      return NextResponse.redirect(new URL('/', request.url))
    }
    
    // User has appropriate role for the requested route, allow access
    console.log("[Middleware] Access granted via legacy role check");
    return NextResponse.next()
  } catch (error) {
    console.error('[Middleware] Error in middleware:', error)
    // On error, redirect to home for safety
    return NextResponse.redirect(new URL('/', request.url))
  }
}

// Apply this middleware to admin and operator routes
export const config = {
  matcher: [
    '/admin/:path*',
    '/operator/:path*'
  ],
} 