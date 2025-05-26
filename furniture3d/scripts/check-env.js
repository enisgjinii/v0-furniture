// Simple script to check if the environment variables are set correctly
const fs = require('fs');
const path = require('path');

function checkEnvFile(filePath) {
  try {
    const exists = fs.existsSync(filePath);
    if (!exists) {
      console.log(`❌ ${filePath} does not exist`);
      return false;
    }
    
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    
    let hasSupabaseUrl = false;
    let hasSupabaseAnonKey = false;
    
    for (const line of lines) {
      if (line.startsWith('NEXT_PUBLIC_SUPABASE_URL=')) {
        hasSupabaseUrl = true;
        const url = line.replace('NEXT_PUBLIC_SUPABASE_URL=', '').trim();
        if (!url || url.length < 10) {
          console.log(`❌ NEXT_PUBLIC_SUPABASE_URL in ${filePath} has an invalid value: ${url}`);
        } else {
          console.log(`✅ NEXT_PUBLIC_SUPABASE_URL in ${filePath} is set: ${url}`);
        }
      }
      
      if (line.startsWith('NEXT_PUBLIC_SUPABASE_ANON_KEY=')) {
        hasSupabaseAnonKey = true;
        const key = line.replace('NEXT_PUBLIC_SUPABASE_ANON_KEY=', '').trim();
        if (!key || key.length < 20) {
          console.log(`❌ NEXT_PUBLIC_SUPABASE_ANON_KEY in ${filePath} has an invalid value (too short)`);
        } else {
          console.log(`✅ NEXT_PUBLIC_SUPABASE_ANON_KEY in ${filePath} is set (value hidden)`);
        }
      }
    }
    
    if (!hasSupabaseUrl) {
      console.log(`❌ NEXT_PUBLIC_SUPABASE_URL not found in ${filePath}`);
    }
    
    if (!hasSupabaseAnonKey) {
      console.log(`❌ NEXT_PUBLIC_SUPABASE_ANON_KEY not found in ${filePath}`);
    }
    
    return hasSupabaseUrl && hasSupabaseAnonKey;
  } catch (error) {
    console.error(`Error checking ${filePath}:`, error.message);
    return false;
  }
}

// Check both .env and .env.local
const rootDir = path.resolve(__dirname, '..');
const envPath = path.join(rootDir, '.env');
const envLocalPath = path.join(rootDir, '.env.local');

console.log('Checking environment variables for Supabase authentication...');
const envExists = checkEnvFile(envPath);
const envLocalExists = checkEnvFile(envLocalPath);

if (!envExists && !envLocalExists) {
  console.log('\n❌ No valid environment variables found. Please set up your Supabase credentials.');
  console.log('Create a .env.local file with the following:');
  console.log(`
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
  `);
} else {
  console.log('\n✅ Environment files exist!');
  
  // Check if Next.js can access the variables
  console.log('\nTip: In Next.js, you may need to restart your development server for changes to take effect.');
  console.log('If sign-up/sign-in still doesn\'t work, try running:');
  console.log('npm run dev');
  console.log('or');
  console.log('pnpm dev');
}

console.log('\nNote: For production, make sure to add these variables to your deployment platform as well.');
