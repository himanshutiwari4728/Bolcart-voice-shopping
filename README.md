# BolCart — Voice Shopping Assistant Prototype

A GitHub-ready, Docker-ready prototype demonstrating a voice-first shopping list for local Indian grocery stores.

## Start with one command (Docker)

Requirements: Docker Desktop or Docker Engine with the Compose plugin.

```bash
docker compose up --build
```

Then open **http://localhost:3000**. The container serves the actual BolCart app (`index.html`) through Nginx, not a default server landing page.

To stop it:

```bash
docker compose down
```

No `.env` file, API key, OpenAI key, Google key, or paid service is required to start and view the main screen. `.env.example` is included as a configuration template for future extensions.

## Run locally without Docker

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## What works in this prototype

- Customer and shopkeeper views in one browser app.
- Browser speech recognition where supported, with English (India), Hindi and Gujarati language choices.
- Text-entry and sample-order fallbacks if speech recognition is unavailable.
- Basic extraction of common grocery products and quantities.
- Review/remove items, submit an order, and update its status in the shopkeeper dashboard.
- Text-to-speech read-back where supported.
- Demo orders persist in browser `localStorage`.

## GitHub Pages deployment

1. Create a repository, e.g. `bolcart-voice-shopping`.
2. Upload the project files to the repository root.
3. Open **Settings → Pages**.
4. Select **Deploy from a branch**, then `main` and `/ (root)`.
5. Save and open the published HTTPS URL.

## Important prototype limitations

- Speech recognition support and accuracy vary by browser, device, language and network. The browser may send speech to its configured recognition provider; review its current privacy terms before using it with real customer data.
- The grocery parser is a small rule-based demo for a limited vocabulary. It is not a full multilingual AI model and may misread products or quantities. Always review the list before submitting.
- Orders are stored only in the same browser/device using `localStorage`. They do not sync between different phones or computers.
- No login, payment, inventory, delivery, cloud database or real notifications are included.

## Dependencies and fallback plan

The Docker image uses Nginx to serve static files. It does not require credentials or an external AI service. Voice features use browser capabilities when available; if unavailable, the user can use the text box or sample order. For a future production version, compare speech providers on language accuracy, latency, cost per minute and data retention. Keep provider credentials on a backend, never in browser code, and retain a typed fallback.

## Suggested pilot

Start with 2–3 friendly local shops and 20–30 volunteer customers. Track list correction rate, time to create an order, successful completion, repeat usage and shopkeeper feedback. Test Hindi, Gujarati, Hinglish and realistic background noise with consent.

## Project structure

- `index.html` — customer and shopkeeper screens
- `styles.css` — responsive user interface
- `app.js` — speech input, parsing, list and order logic
- `Dockerfile` — Nginx image definition
- `docker-compose.yml` — one-command local startup on port 3000
- `.env.example` — optional future configuration template
- `.dockerignore` — excludes unnecessary build-context files
- `pitch_deck.pdf` — text-first pitch deck
