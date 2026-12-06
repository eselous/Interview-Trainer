# Interview-Trainer

A web app that helps you practice job interviews. Enter the position you are applying for and the AI (Google Gemini) asks you interview questions, scores your answers and gives you feedback.

## Features

- Questions tailored to any job position, with no repeats within a session
- Rounds of 5 questions, each answer scored 1–10 with strengths and suggestions
- An overall evaluation at the end of every round
- History of your attempts with a score chart

## Getting started

**Requirements:** [Node.js](https://nodejs.org) 20 or newer (LTS version) and a Gemini API key – free at https://aistudio.google.com/apikey

```
npm install
cp .env.example .env      # on Windows: copy .env.example .env
# fill in GEMINI_API_KEY in .env
npm start
```

Then open http://localhost:3000.

For development with automatic restarts, use `npm run dev`.

### Settings in `.env`

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | your API key (required) |
| `GEMINI_MODEL` | any Gemini model your key has access to (default `gemini-3.5-flash-lite`) |
| `PORT` | server port (default `3000`) |

On startup the server checks the key and the model and prints any problem to the terminal (e.g. invalid key, unknown model, rate limit exceeded).

The `data.sqlite` database is created automatically on first run.

## Tech stack

- Backend: Node.js, Express, better-sqlite3
- AI: Google Gemini (`@google/generative-ai`)
- Frontend: plain HTML, CSS and JavaScript, Chart.js
