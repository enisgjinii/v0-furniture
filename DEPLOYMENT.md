# Deployment Guide

This furniture builder application can be deployed in two modes:

## 1. Demo Mode (No Database Required)
The application will work out of the box using mock data. Perfect for:
- Previews and demonstrations
- Development without database setup
- Quick deployments

## 2. Full Mode (With Supabase Database)
For production use with real data persistence.

### Required Environment Variables:
\`\`\`bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
\`\`\`

### Deployment Platforms:

#### Vercel (Recommended)
1. Connect your GitHub repository
2. Add environment variables in project settings
3. Deploy automatically

#### Netlify
1. Connect your repository
2. Set build command: `npm run build`
3. Set publish directory: `.next`
4. Add environment variables

#### Other Platforms
- Build command: `npm run build`
- Start command: `npm start`
- Node.js version: 18+

### Features Available:

#### Demo Mode:
- ✅ 3D Furniture Builder
- ✅ Material Selection
- ✅ Pattern Customization
- ✅ Local Storage (temporary)
- ❌ User Authentication
- ❌ Persistent Data Storage
- ❌ Admin Dashboard

#### Full Mode:
- ✅ All Demo Mode features
- ✅ User Authentication (Google OAuth)
- ✅ Persistent Data Storage
- ✅ Admin Dashboard
- ✅ Order Management
- ✅ User Projects

### Database Setup (Optional):
If you want full functionality, set up Supabase:
1. Create a Supabase project
2. Run the SQL scripts in the `/scripts` folder
3. Add environment variables
4. Redeploy

The application will automatically detect if Supabase is configured and switch modes accordingly.
\`\`\`

Finally, let's create a simple build verification script:
