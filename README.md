# Papertrail

A small Markdown notes app built with React and TypeScript. It is a student project for practicing React, Zustand, Markdown, and testing.

## Live demo

https://markdown-notes-app-ashy.vercel.app/

## Features

- Create, edit, delete, and search notes
- Organize notes with tags and pin important ones
- Edit Markdown with a live preview and formatting tools
- Import notes from JSON or Markdown files, and export a JSON backup or a Markdown note
- Save notes and theme preference in the browser
- Switch between light and dark themes

## Run locally

You'll need Node.js and npm installed.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite in your terminal.

## Tests and production build

```bash
npm test
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## Deploy to Vercel

1. Push the project to a GitHub repository.
2. In Vercel, select **Add New → Project** and import the repository.
3. Use the Vite preset, build command `npm run build`, and output directory `dist`.
4. Select **Deploy**.

## Tech stack

React, TypeScript, Vite, Tailwind CSS, Zustand, `react-markdown`, Vitest, and React Testing Library.
