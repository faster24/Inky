<img src="public/Logo.svg" alt="Inky, an ink drop with a friendly face" width="96" />

# Inky

An AI study assistant. Upload your course documents, then chat with an AI tutor that answers from them, and generate flashcards and quizzes from the same material.

It uses **RAG (Retrieval-Augmented Generation)**: documents are split into chunks, embedded with a local HuggingFace model, and stored in MongoDB Atlas Vector Search. When you ask a question, the most relevant chunks are retrieved and sent together with your question to the AI you picked: Claude Code, Codex or Gemini CLI signed in on your computer, or an AI provider through its API.

Inky is free and open source ([MIT](LICENSE)). It runs on your own computer, for one person, with your own AI subscription or API key. There is no sign-in and there are no daily limits.

An interactive diagram of the pipeline is in [`docs/rag-flow.html`](docs/rag-flow.html). Open it in a browser.

## Features

- Opens straight away: one person, no accounts and no sign-in
- Upload and manage study documents (PDF, Markdown, text)
- An AI tutor chat that answers from your documents, with Markdown and LaTeX math rendering
- Flashcards generated from documents
- Quizzes: generate, take, and review them
- Answers with Claude Code, Codex, Gemini CLI or your own API key (OpenAI, Anthropic, Google Gemini or OpenRouter), picked in Settings
- Light and dark themes

## Tech stack

| Layer     | Tech |
|-----------|------|
| Frontend  | React 19, TypeScript, Vite 7, Tailwind CSS 4, shadcn/ui (Radix), React Router 7, Axios |
| Backend   | FastAPI, LangChain, sentence-transformers (`all-MiniLM-L6-v2`) |
| Data      | MongoDB Atlas Vector Search (cloud, or local via Docker), Redis (cache) |
| AI        | Claude Code, Codex or Gemini CLI on your subscription, or any LiteLLM provider |

## Repository layout

```
inky/
├── src/                  # React frontend
│   ├── pages/            # Dashboard, Documents, ChatAgent, Flashcard, MyQuizzes, QuizTake, ...
│   ├── components/       # Layouts, sidebar, theme, shadcn/ui components
│   ├── services/         # Axios API clients (instance.ts is shared by all of them)
│   └── types/, lib/, hooks/
├── docs/rag-flow.html    # RAG pipeline diagram
├── start.sh              # Runs the backend and frontend together
└── nerd-RAG-backend/     # FastAPI backend (separate git repo, cloned into this folder)
```

> The backend has its own repository: <https://github.com/faster24/inky-backend>. This repo's `.gitignore` excludes it, so you clone it into this folder yourself (step 1).

---

## Installation

### Prerequisites

| Tool | Version | Used for |
|------|---------|----------|
| Git | any | Cloning the repos |
| Node.js | 20.19+ or 22.12+ (required by Vite 7) | Frontend |
| Python | 3.10+ | Backend |
| Docker | any recent version | Local MongoDB and Redis (recommended) |
| Claude Code, Codex or Gemini CLI | any recent version | The AI. One is enough, or none if you use an API key. See [step 8](#8-pick-the-ai) |

The first backend start downloads the embedding model (about 90 MB), so you need internet access the first time.

### 1. Clone both repositories

```bash
git clone https://github.com/faster24/inky.git inky
cd inky
git clone https://github.com/faster24/inky-backend.git nerd-RAG-backend
```

The folder name must be exactly `nerd-RAG-backend`, because `start.sh` looks for it.

### 2. Start MongoDB (with Vector Search)

Pick one option.

**Option A: local MongoDB in Docker (recommended for development)**

The `mongodb-atlas-local` image includes Atlas Vector Search, which plain `mongo` images don't have.

```bash
docker run -d --name studybuddy-mongo \
  -p 127.0.0.1:27018:27017 \
  mongodb/mongodb-atlas-local:8.0
```

Connection string: `mongodb://localhost:27018/?directConnection=true`

`start.sh` starts this container automatically on later runs, as long as it is named `studybuddy-mongo`. To use a different name, set the `MONGO_CONTAINER` environment variable.

**Option B: MongoDB Atlas (cloud)**

Create a free cluster at <https://www.mongodb.com/atlas>, add a database user, allow your IP address, and copy the `mongodb+srv://...` connection string.

You don't need to create the vector search index by hand in either case. The backend creates or updates it on startup.

### 3. Start Redis

```bash
docker run -d --name studybuddy-redis -p 127.0.0.1:6379:6379 redis:7-alpine
```

Later runs only need `docker start studybuddy-redis`.

### 4. Configure the backend

```bash
cd nerd-RAG-backend
cp .env.example .env
```

Edit `nerd-RAG-backend/.env`. These are the values to set:

| Variable | Value |
|----------|-------|
| `MONGODB_URI` | The connection string from step 2 |
| `INTEGRATIONS_KEY` | Output of `venv/bin/python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`, once the dependencies below are installed. It encrypts the API key you add in Settings and your Google connection. Everything else works without it. |
| `ALLOWED_ORIGINS_STR` | The addresses you open the frontend at. The default is right unless you change ports |

Install the dependencies:

```bash
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cd ..
```

### 5. Configure the frontend

```bash
cp .env-example .env
```

Set `.env` (in the project root) to:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_API_PREFIX=/api/v1
```

- In development, Vite proxies `VITE_API_PREFIX` to the origin in `VITE_API_BASE_URL`, so you won't get CORS errors.
- In a production build, requests go to `VITE_API_BASE_URL + VITE_API_PREFIX`.

Install the dependencies:

```bash
npm install
```

### 6. Run the app

**Everything at once** (Linux and macOS):

```bash
./start.sh            # add --install to force reinstalling dependencies
```

This starts the MongoDB container, the backend on <http://localhost:8000>, and the frontend on <http://localhost:5173>. Output lines are prefixed `[backend]` or `[frontend]`. Ctrl+C stops both.

**Or in two terminals:**

```bash
# Terminal 1: backend
cd nerd-RAG-backend && source venv/bin/activate && python manage.py

# Terminal 2: frontend
npm run dev
```

### 7. First use

1. Open <http://localhost:5173>. There is nothing to sign in to.
2. Go to **Settings → AI**, pick what should answer, and press **Test**.
3. Upload a document on the **Documents** page, wait until its status shows it's ready, then use **Chat**, **Flashcards**, or **Quizzes**.

If your database has several accounts, from a version that had sign-in, Inky first asks which one is yours. The others stay as they are, and you can switch in Settings.

The API docs (Swagger) are at <http://localhost:8000/docs>.

---

### 8. Pick the AI

In **Settings → AI**. All of Inky's AI features use the one you pick, including looking for events in your mail if Gmail is connected.

| Choice | Set it up |
|---|---|
| Claude Code | Install it, then run `claude auth login` in a terminal |
| Codex | Install it, then run `codex login` |
| Gemini CLI | Install it, then run `gemini` and follow its steps |
| API key | Add the provider, model and key in **Settings → AI**. Needs `INTEGRATIONS_KEY` (step 4) |
| Set up in `.env` | `LLM_MODE=api`, with the `LLM_MODEL_*` names and the provider's key variable in the backend's `.env` |

- Until you pick one, Inky uses your saved API key, then `LLM_MODE=api` if it's set, then the first tool it finds, in the order above.
- If the one you picked can't answer, Inky tells you why. It never sends your text to another AI by itself.
- `AI_DAILY_SPEND_CAP_USD` (default 5) stops `LLM_MODE=api` for the day once it has cost that much. It doesn't count the other choices.
- Inky runs the tools with everything but answering switched off, and without your personal settings for them. The backend's README has two checks to rerun after you upgrade one.
- **Gemini CLI:** [Google's terms](https://geminicli.com/docs/tos-privacy) forbid other software from using its sign-in to reach Google's service directly, and Google can suspend accounts over it. Inky runs Google's own tool, but we can't promise Google sees that as allowed. A Gemini API key avoids the question. Google asks people not to send personal data on the unpaid API tier, so don't use that one with Gmail connected.

### 9. Don't put it online

There is no sign-in, so whoever can reach Inky can read everything in it, your connected mail included. The backend therefore only answers the computer it runs on, and refuses requests from other websites. Don't forward its ports, run `vite --host`, or put it behind a tunnel or reverse proxy.

This also means Inky doesn't open on your phone or another computer.

### 10. Connect Gmail and Google Classroom (optional)

Without these steps, both cards on the Integrations page say they aren't set up.

1. In [Google Cloud](https://console.cloud.google.com/), create a project and turn on the **Gmail API** and the **Google Classroom API**.
2. In **Google Auth Platform → Data Access**, add these permissions:

   | Service | Permissions |
   |---|---|
   | Gmail | `gmail.readonly`, `gmail.modify` |
   | Classroom | `classroom.courses.readonly`, `classroom.coursework.me.readonly`, `classroom.announcements.readonly`, `openid`, `email` |

3. In **Audience**, add your Google address as a test user.
4. In **Clients**, create a **Web application** client with the return address `http://localhost:5173/integrations/callback`.
5. Put the client ID and secret in the backend's `.env`, and set `INTEGRATIONS_KEY` if you haven't yet (step 4). Restart the backend.

Good to know:

- While the Google project is in testing, you have to reconnect every 7 days.
- A school can block Inky for its accounts. Then the school's administrator has to allow the app first.
- Inky only reads Classroom. New homework is copied every 30 minutes while Inky is open, or when you press the refresh button.

## Scripts

Frontend (project root):

| Command | Does |
|---------|------|
| `npm run dev` | Dev server with hot reload (port 5173) |
| `npm run build` | Type-checks, then builds to `dist/` |
| `npm run preview` | Serves the built `dist/` locally |
| `npm run lint` | Runs ESLint |

Backend (`nerd-RAG-backend/`, with the venv active):

| Command | Does |
|---------|------|
| `python manage.py` | Runs the API (port 8000) |
| `pytest` | Runs the tests |
| `docker-compose up --build` | Runs the API and Redis in Docker. MongoDB still comes from `MONGODB_URI`. |
| `python scripts/cli_lockdown.py` | Checks that the AI tools can only answer. Run it after upgrading one |
| `python scripts/rechunk_documents.py` | Re-chunks stored documents |
| `python scripts/re_embed_questions.py` | Re-embeds quiz questions |

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `start.sh` prints `nerd-RAG-backend/.env not found` | Do step 4 |
| `Warning: MongoDB container 'studybuddy-mongo' not found` | Do step 2A, or ignore it if you use Atlas |
| Chat returns nothing, or "index not found" errors | Plain MongoDB has no vector search. Use `mongodb-atlas-local` or Atlas. |
| Every API call fails with 404 | Check that `VITE_API_PREFIX=/api/v1` is set in the root `.env`, then restart `npm run dev` |
| "Inky doesn't take requests from other websites" | Add the address you open the frontend at to `ALLOWED_ORIGINS_STR` |
| "Inky only answers on this computer" | Open it as `localhost`, on the computer it runs on |
| An AI tool "isn't signed in", though it works in your terminal | Its sign-in may have expired, or be in the system keychain. Run its sign-in command again and press **Test** |
| Redis connection refused | `docker start studybuddy-redis` |

## License

[MIT](LICENSE)
