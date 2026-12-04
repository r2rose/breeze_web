# Breeze

Breeze is a personal diary page builder and discovery feed built with React, Vite, Node.js, Express, and MySQL. Logged-in users can create and switch between diary pages, arrange and resize canvas blocks, and explore diary pages in the feed.

## Features

- **Session Authentication:** Account registration, login, logout, and session persistence until logout or browser close.
- **Protected Routes:** Editing and account-specific views stay protected behind authentication before login.
- **Diary Pages & Canvas Blocks:** Create diary pages and add or edit blocks on an interactive canvas:
  - Text notes
  - Frames (`polaroid`, `classic`, `dashed`, `film`)
  - Images
  - Color palettes (with one-click hex copy)
  - Sticker grids
  - Links
  - Profile cards (displaying the signed-in user's name and handle)
- **Feed & Search:** Browse and search diary pages and creators.
- **Landing & About Pages:** Public informational pages styled with CSS and Tailwind CSS theme tokens.

## Coming in Later Updates

- Public/private diary page visibility toggles
- Profile navigation block on the canvas (hidden for this sprint)
- Social interactions such as likes, follows, and comments
- Additional media and interactive extras (such as audio/video blocks)

## Tech Stack

- **Frontend:** React, Vite, React Router, JavaScript, CSS (`theme.css` tokens & utility classes)
- **Backend:** Node.js, Express, service and DAO layers, session middleware
- **Database:** MySQL (users, diary pages, and canvas components)

## Getting Started

### 1. Backend Setup

1. Install dependencies and configure your `.env` file with your MySQL connection and session secret.
2. Run the SQL schema in MySQL to create the required tables (`users`, `pages`, `components`, etc.).
3. Start the backend server.

### 2. Frontend Setup

1. Install frontend dependencies (`npm install`).
2. Set `VITE_API_BASE` in your frontend `.env` if your backend runs on a different host/port (or leave blank to use relative paths).
3. Start the Vite dev server (`npm run dev`).
