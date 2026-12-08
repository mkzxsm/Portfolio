# Maksym Martynyshyn — Portfolio

Portfolio website of Maksym Martynyshyn, Junior Full-Stack Web Developer & Cybersecurity Student.

## 🚀 Tech Stack

- **Framework:** [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Bundler:** [Vite](https://vite.dev/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Deployment:** self-hosted on [Coolify](https://coolify.io/) (Docker)

## 🛠️ Local Development

Install dependencies:
```bash
npm install
```

Start the development server:
```bash
npm run dev
```

Build for production:
```bash
npm run build
```

Preview production build:
```bash
npm run preview
```

## 📦 Deployment (Coolify)

The app is built with the included `Dockerfile`. In production, `server.ts` (run with plain Node 24) serves the built `dist/` and the Notion-backed endpoints `/api/projects` and `/api/skills`.

In Coolify:
- **Build Pack:** Dockerfile
- **Port:** `3000`
- **Environment variables:** `NOTION_API_KEY`, `NOTION_DATABASE_ID`, `NOTION_SKILLS_DATABASE_ID`

Run the production server locally:
```bash
npm run build
node --env-file=.env server.ts
```
