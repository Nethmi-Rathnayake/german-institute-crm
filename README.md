# German Institute CRM

A CRM for a German language institute, with two kinds of user: students and admins.
It includes a public website in English and German (homepage, levels, about, contact,
FAQ and help), registration and login.

- **Students** see their profile, their German level and progress, and their payments,
  for which they upload bank slips.
- **Admins** manage students, review payments and set each student's level and progress.

Built with Next.js (App Router), React, TypeScript, Tailwind CSS, next-intl and Supabase.

## Getting started

1. Set up Supabase as described in [`supabase/README.md`](supabase/README.md).
2. Copy `.env.example` to `.env.local` and fill in the two values.
3. Install and run:

```bash
npm install
npm run dev        # http://localhost:3000
```

## Commands

```bash
npm run dev        # development server
npm run build      # production build
npm run start      # serve the production build
npm run lint       # ESLint
npx tsc --noEmit   # type check
```

Guidance on the architecture and the project's rules is in [`CLAUDE.md`](CLAUDE.md).
