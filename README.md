# Daylight Task Manager

A responsive React task manager for keeping everyday work organized. Tasks are saved in your browser's local storage; no account or backend is required.

## Features

- Add, edit, complete, and delete tasks
- Filter tasks by all, active, or completed
- Search task names and categories
- Add categories, priorities, and due dates
- Sort by recently added, due date, or priority
- Toggle between light and dark themes
- Responsive layout, validation, and helpful empty states

## Run locally

Requirements: Node.js 18 or later and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To create a production build, run:

```sh
npm run build
```

## Data and privacy

Tasks and theme preference are stored in this browser using `localStorage`. They are not synchronized between browsers or devices. Clearing browser storage removes saved tasks.
