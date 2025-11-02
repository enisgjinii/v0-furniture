# Deployment Guide

This document outlines the steps required to deploy the Furniture 3D application to Vercel.

## Prerequisites

- A Vercel account. If you don't have one, sign up at [Vercel](https://vercel.com/).
- The Vercel CLI installed on your local machine. You can install it using npm:

  \`\`\`bash
  npm install -g vercel
  \`\`\`

- A Git repository for your project (e.g., on GitHub, GitLab, or Bitbucket).

## Steps

1. **Prepare Your Project:**

   - Ensure that all dependencies are installed:

     \`\`\`bash
     npm install
     \`\`\`

   - Build the project:

     \`\`\`bash
     npm run build
     \`\`\`

   - Commit all changes to your Git repository:

     \`\`\`bash
     git add .
     git commit -m "Ready for deployment"
     git push origin main
     \`\`\`

2. **Deploy to Vercel:**

   - Open your terminal and navigate to your project directory.

   - Run the Vercel CLI:

     \`\`\`bash
     vercel
     \`\`\`

   - If you're not already logged in, the CLI will prompt you to log in to your Vercel account.

   - The CLI will ask you a series of questions:

     - **Set up and deploy "\<project-directory>"?** Answer `Y` (Yes).
     - **Which scope do you want to deploy to?** Select your Vercel account.
     - **Link to existing project?** Answer `N` (No) if this is a new project, otherwise select the existing project.
     - **What's your project's name?** Enter a name for your project.
     - **Which directory contains your code?** Accept the default (`.`) or specify the correct directory.
     - **Override the Build Command?** Answer `N` (No) unless you have a custom build command.
     - **Override the Install Command?** Answer `N` (No) unless you have a custom install command.
     - **Override the Development Command?** Answer `N` (No) unless you have a custom development command.

   - Vercel will then build and deploy your project. You'll see the deployment URL in the terminal output.

3. **Configure Environment Variables:**

   - In your Vercel project dashboard, navigate to the "Settings" tab, then "Environment Variables".

   - Add the necessary environment variables for your application. This typically includes:

     - `POSTGRES_URL`
     - `POSTGRES_PRISMA_URL`
     - `POSTGRES_URL_NON_POOLING`
     - `POSTGRES_USER`
     - `POSTGRES_PASSWORD`
     - `POSTGRES_DATABASE`
     - `SUPABASE_URL`
     - `SUPABASE_ANON_KEY`
     - `SUPABASE_JWT_SECRET`

   - Make sure to set the correct values for these variables based on your Supabase project settings.

4. **Set Up a Production Database:**

   - Ensure your Supabase project has a production-ready database set up.

   - Configure any necessary database migrations or seed scripts to run during deployment.

5. **Verify Deployment:**

   - Visit the deployment URL provided by Vercel.

   - Test the application thoroughly to ensure that all features are working as expected.

## Additional Tips

- **Continuous Deployment:** Vercel automatically deploys your application whenever you push changes to your Git repository.
- **Preview Deployments:** Vercel creates preview deployments for each pull request, allowing you to test changes before merging them into the main branch.
- **Custom Domains:** You can configure a custom domain for your Vercel project in the project dashboard.

## Troubleshooting

- **Deployment Failed:** Check the Vercel deployment logs for any errors during the build or deployment process.
- **Application Not Working:** Ensure that all environment variables are correctly configured and that your database is properly set up.
- **Assets Not Loading:** Verify that your assets are correctly referenced in your code and that they are being served properly by Vercel.

By following these steps, you should be able to successfully deploy the Furniture 3D application to Vercel.
