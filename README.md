# Interview-Trainer
Program that asks you questions depending which job/position you are applying to and scoring your answers

## Spustenie

**Potrebuješ:** [Node.js](https://nodejs.org) 20 alebo novší (verzia LTS) a Gemini API kľúč – zadarmo na https://aistudio.google.com/apikey

```
npm install
cp .env.example .env      # na Windows: copy .env.example .env
# do .env doplň GEMINI_API_KEY
npm start
```
Potom otvor http://localhost:3000.

### Nastavenia v `.env`
| Premenná | Popis |
|---|---|
| `GEMINI_API_KEY` | tvoj kľúč (povinné) |
| `GEMINI_MODEL` | ľubovoľný Gemini model, ku ktorému má tvoj kľúč prístup (predvolený `gemini-3.5-flash-lite`) |
| `PORT` | port servera (predvolený `3000`) |

Po štarte server overí kľúč aj model a prípadnú chybu vypíše do terminálu (napr. neplatný kľúč, neexistujúci model, prekročený limit).

Databáza `data.sqlite` sa vytvorí automaticky pri prvom spustení.
