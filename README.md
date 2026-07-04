# Online Bingo Website

A simple static bingo website that can be deployed to Vercel, Netlify, GitHub Pages, or any basic web host.

## Features

- Host game screen with random number caller
- Manual number calling
- Undo and reset game
- Master board for numbers 1–75
- Player bingo card generator
- Automatic bingo detection
- Printable cards, up to 50 cards
- Dark/light mode
- Mobile-friendly layout

## How to run locally

Open `index.html` in your browser.

## How to deploy to Vercel

1. Create a new GitHub repository.
2. Upload all files in this folder: `index.html`, `styles.css`, `app.js`, and `README.md`.
3. Go to Vercel.
4. Choose **Add New Project**.
5. Import the GitHub repository.
6. Keep the default settings.
7. Click **Deploy**.

## Important note

This version is static. It works online once hosted, but players are not synced to one live room automatically. The host can use the Host Game screen and players can use their own card screens. Firebase can be added later for live multiplayer room syncing.
