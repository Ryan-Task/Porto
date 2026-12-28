This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load the Poppins typeface.

## Supabase setup

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` and in the Vercel project settings. Without these public values, the static portfolio still builds, but community and admin features remain unavailable.

Run the SQL files in `supabase/migrations/` in filename order in the Supabase SQL Editor. The admin migration creates the portfolio content tables, comment moderation policies, admin allowlist, and public media bucket. The email MFA migration adds one-time codes and changes admin write policies so a password-only session cannot manage portfolio data.

To create the first admin, set these variables locally in `.env.local`: `SUPABASE_SERVICE_ROLE_KEY`, `PORTFOLIO_ADMIN_EMAIL`, and `PORTFOLIO_ADMIN_PASSWORD`. Use a unique password with at least 12 characters, including lowercase, uppercase, a number, and a symbol. Run `npm run seed:admin` to create or update the Supabase Auth user and allowlist it as an admin.

Set `SUPABASE_SERVICE_ROLE_KEY`, `PORTFOLIO_ADMIN_EMAIL`, and `GMAIL_APP_PASSWORD` in Vercel as server-only environment variables for email verification. Never prefix the service-role key with `NEXT_PUBLIC_` or commit it. The dashboard at `/admin` asks for the account password and then emails a six-digit code to the configured admin email. Codes expire after five minutes, are limited to five verification attempts, and sending is rate-limited.

Portfolio writes, uploads, and comment moderation are restricted by Supabase Row Level Security to admin sessions that have completed email verification. Public clients use only the publishable key. Apply all migrations before running the seeder or using the dashboard.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
