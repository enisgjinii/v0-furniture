# Environment Variables Setup Guide

## Required Supabase Environment Variables

Your application needs these environment variables to connect to Supabase:

### 1. NEXT_PUBLIC_SUPABASE_URL
- **Description**: Your Supabase project URL
- **Format**: `https://your-project-id.supabase.co`
- **Where to find**: Supabase Dashboard → Settings → API

### 2. NEXT_PUBLIC_SUPABASE_ANON_KEY
- **Description**: Your Supabase anonymous/public key
- **Format**: Long string starting with `eyJ...`
- **Where to find**: Supabase Dashboard → Settings → API

### 3. SUPABASE_SERVICE_ROLE_KEY
- **Description**: Your Supabase service role key (for admin operations)
- **Format**: Long string starting with `eyJ...`
- **Where to find**: Supabase Dashboard → Settings → API
- **⚠️ Warning**: Keep this secret! Never expose in client-side code.

## How to Set Up Environment Variables

### Option 1: Create .env.local file (Recommended for development)

Create a file called `.env.local` in your project root:

\`\`\`bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
\`\`\`

### Option 2: Set in Vercel (For production deployment)

1. Go to your Vercel project dashboard
2. Navigate to Settings → Environment Variables
3. Add each variable with its corresponding value

### Option 3: Set in your deployment platform

Follow your platform's documentation for setting environment variables.

## Getting Your Supabase Keys

1. **Go to Supabase Dashboard**: https://supabase.com/dashboard
2. **Select your project** (or create a new one)
3. **Navigate to Settings → API**
4. **Copy the values**:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - anon/public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - service_role key → `SUPABASE_SERVICE_ROLE_KEY`

## Creating a New Supabase Project

If you don't have a Supabase project yet:

1. Go to https://supabase.com
2. Sign up/Sign in
3. Click "New Project"
4. Choose your organization
5. Fill in project details:
   - Name: `furniture-builder`
   - Database Password: (choose a strong password)
   - Region: (choose closest to your users)
6. Click "Create new project"
7. Wait for setup to complete (2-3 minutes)
8. Get your API keys from Settings → API

## Database Setup

After setting up environment variables, you'll need to create the database tables:

1. Run the table creation scripts
2. Set up Row Level Security (RLS)
3. Insert sample data

## Verification

After setting up environment variables, run:

\`\`\`bash
npm run check-env
\`\`\`

You should see:
- ✅ All required Supabase environment variables are present!
- 🚀 Your application should be ready to deploy.
