# Environment Setup Guide

This document provides a step-by-step guide to setting up the development environment for the Furniture 3D application.

## Prerequisites

Before you begin, ensure you have the following installed on your system:

- **Node.js:** Version 16 or higher. You can download it from [nodejs.org](https://nodejs.org/).
- **npm:** Node Package Manager, which comes with Node.js.
- **Git:** For version control. You can download it from [git-scm.com](https://git-scm.com/).
- **Vercel CLI:** For deployment. Install it using npm:

  \`\`\`bash
  npm install -g vercel
  \`\`\`

- **Supabase CLI:** For managing your Supabase project. Install it following the instructions on [supabase.com](https://supabase.com/docs/cli/getting-started).

## Steps

1. **Clone the Repository:**

   - Open your terminal and navigate to the directory where you want to store the project.

   - Clone the repository using Git:

     \`\`\`bash
     git clone <repository-url>
     cd <project-directory>
     \`\`\`

2. **Install Dependencies:**

   - Run the following command to install the project dependencies:

     \`\`\`bash
     npm install
     \`\`\`

3. **Set Up Environment Variables:**

   - Create a `.env.local` file in the root of your project.

   - Add the following environment variables to the `.env.local` file:

     \`\`\`
     POSTGRES_URL=<your-postgres-url>
     POSTGRES_PRISMA_URL=<your-postgres-prisma-url>
     POSTGRES_URL_NON_POOLING=<your-postgres-non-pooling-url>
     POSTGRES_USER=<your-postgres-user>
     POSTGRES_PASSWORD=<your-postgres-password>
     POSTGRES_DATABASE=<your-postgres-database>
     NEXT_PUBLIC_SUPABASE_URL=<your-supabase-url>
     NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-anon-key>
     SUPABASE_JWT_SECRET=<your-supabase-jwt-secret>
     \`\`\`

   - Replace the placeholder values with your actual Supabase project settings.

4. **Set Up Supabase:**

   - If you don't have a Supabase project yet, create one at [supabase.com](https://supabase.com/).

   - Initialize Supabase in your project:

     \`\`\`bash
     supabase init
     \`\`\`

   - Link your local project to your Supabase project:

     \`\`\`bash
     supabase link --project-id <your-supabase-project-id>
     \`\`\`

   - Start the Supabase local development environment:

     \`\`\`bash
     supabase start
     \`\`\`

5. **Run Database Migrations:**

   - Apply the database migrations to set up the necessary tables and schemas:

     \`\`\`bash
     npx prisma migrate dev
     \`\`\`

   - This command will create the database tables based on the Prisma schema defined in `prisma/schema.prisma`.

6. **Seed the Database (Optional):**

   - If you want to seed the database with initial data, you can run a seed script:

     \`\`\`bash
     npm run seed
     \`\`\`

   - This command will execute the seed script defined in `prisma/seed.ts`.

7. **Start the Development Server:**

   - Run the following command to start the Next.js development server:

     \`\`\`bash
     npm run dev
     \`\`\`

   - This will start the server at `http://localhost:3000`.

8. **Access the Application:**

   - Open your web browser and navigate to `http://localhost:3000` to access the application.

## Additional Tips

- **Environment Variables:** Make sure to keep your environment variables secure and do not commit them to your Git repository.
- **Supabase CLI:** Use the Supabase CLI to manage your Supabase project, including running migrations, seeding the database, and managing your local development environment.
- **Prisma:** Use Prisma to interact with your database in a type-safe and efficient manner.

By following these steps, you should be able to successfully set up the development environment for the Furniture 3D application.
