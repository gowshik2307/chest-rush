# CHEST RUSH — 2.5D Multiplayer Arcade Board Game

**CHEST RUSH** is a browser-based 2.5D multiplayer arcade party board game built with the **MERN stack**, **Three.js / React Three Fiber**, **Socket.IO**, **Framer Motion**, and **Howler.js**.

Players race across a winding 50-square 2.5D board, trigger special power-up squares every 5th tile, battle rivals using Cannons, Blasters, Tar Barrels, and Medicine, and race to claim the randomly spawning Treasure Chest first.

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Three.js, React Three Fiber (`@react-three/fiber` + `@react-three/drei`), Framer Motion, Socket.IO Client, Howler.js
- **Backend:** Node.js, Express.js, Socket.IO, MongoDB + Mongoose, JWT (`jsonwebtoken`), Google OAuth 2.0 (`google-auth-library`)
- **Shared Core Engine:** Pure ES Module game rules (`shared/`) used identically by both the authoritative backend server and offline bot mode.

---

## Project Structure

```text
CHEST-RUSH/
├── frontend/
│   ├── public/audio/          # Original synthesized retro arcade WAV SFX & BGM
│   └── src/
│       ├── assets/            # Howler.js SoundManager
│       ├── components/        # HUD, AuthModal, TargetModal, VictoryModal, Navbar
│       ├── context/           # AuthContext, SettingsContext, MultiplayerContext
│       ├── game/              # Offline local game loop hook (useOfflineGame)
│       ├── pages/             # Landing, FriendsLobby, BotsSetup, Game, Profile, Settings, HowToPlay
│       ├── scenes/            # 2.5D R3F Board3D, Character3D, Chest3D, Dice3D, PowerUpEffects3D
│       ├── services/          # REST API & Socket.IO client
│       └── styles/            # Tailwind + arcade CSS
├── backend/
│   ├── server.js              # HTTP + Socket.IO server entry point
│   ├── src/
│   │   ├── app.js             # Express app & API routing
│   │   ├── config/            # Environment & MongoDB connection
│   │   ├── controllers/       # Auth, Profile, Room controllers
│   │   ├── game-engine/       # Authoritative RoomManager & server bot scheduler
│   │   ├── middleware/        # JWT auth & error handling
│   │   ├── models/            # Mongoose schemas (User, GameRoom, MatchHistory)
│   │   ├── routes/            # Express route definitions
│   │   ├── services/          # User & match persistence service
│   │   ├── sockets/           # Authoritative Socket.IO event handlers
│   │   └── utils/             # Room code & ID generators
│   └── tests/                 # Automated game engine & multiplayer Socket.IO tests
├── shared/
│   ├── constants/             # 50-square board coordinates, power-ups, avatars, events
│   └── game-rules/            # Dice, movement, combat, chest spawning, bot AI, state engine
├── .env.example
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** `v20+` (tested on `v26.14.0`)
- **npm** `v10+`
- **MongoDB Atlas** cluster (optional for offline/in-memory testing; required for persistent profiles & match history)
- **Google Cloud OAuth 2.0 Client** (optional; Guest Mode works without Google credentials)

---

## Installation Instructions

1. **Extract the archive** and navigate into the project directory:
   ```bash
   cd CHEST-RUSH
   ```

2. **Install Backend Dependencies:**
   ```bash
   cd backend
   npm install
   ```

3. **Install Frontend Dependencies:**
   ```bash
   cd ../frontend
   npm install
   ```

---

## Environment Variable Configuration

1. Copy `.env.example` to `backend/.env`:
   ```bash
   cp .env.example backend/.env
   ```

2. Edit `backend/.env` with your credentials:
   ```env
   PORT=5000
   NODE_ENV=development
   FRONTEND_URL=http://localhost:5173
   MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/chest-rush?retryWrites=true&w=majority
   JWT_SECRET=your-long-random-secret-key
   GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
   ```

### MongoDB Atlas Setup
1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow network access (`0.0.0.0/0` for cloud hosting or your local IP).
3. Copy the Node.js connection string into `MONGODB_URI`.

### Google OAuth 2.0 Setup
1. Open [Google Cloud Console](https://console.cloud.google.com/) -> **APIs & Services** -> **Credentials**.
2. Create an **OAuth 2.0 Client ID** (Web application).
3. Add Authorized JavaScript origin: `http://localhost:5173` (and your Vercel URL in production).
4. Add Authorized redirect URI: `http://localhost:5000/api/auth/google/callback` (and your Render/Railway backend callback URL in production).
5. Copy the Client ID and Client Secret into `backend/.env`.

> **Note:** If `MONGODB_URI` or Google OAuth credentials are not configured yet, the backend automatically starts with in-memory user/room storage and Guest Mode remains fully playable.

---

## Running Locally

### Start the Backend Server
```bash
cd backend
npm run dev
```
The Express API and Socket.IO server run on `http://localhost:5000`.

### Start the Frontend App
In a second terminal:
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

### Run Automated Tests
```bash
cd backend
npm test
```

---

## How to Play

### Offline Mode (Play With Bots)
1. Click **PLAY WITH BOTS** from the arcade landing page.
2. Enter your display name, pick an avatar, choose 1–3 AI opponents, and select **Easy**, **Medium**, or **Hard** difficulty.
3. Click **START OFFLINE MATCH** — works completely offline using the shared game engine.

### Online Multiplayer (Play With Friends)
1. Ensure both backend and frontend are running.
2. Click **PLAY WITH FRIENDS**.
3. **Create a Room:** Click **CREATE ROOM** to generate a 6-character code (e.g. `CR7X92`), copy it, optionally fill empty slots with bots, and start when at least 2 participants are ready.
4. **Join a Room:** Enter your friend's code, click **JOIN ROOM**, and click **READY UP**.

---

## Deployment

### Backend (Render or Railway)
1. Deploy the repository root (or set root directory to `CHEST-RUSH` so `backend/` can access `shared/`).
2. Build Command: `npm --prefix backend install`
3. Start Command: `npm --prefix backend start`
4. Set environment variables (`MONGODB_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `FRONTEND_URL`, `PORT`).

### Frontend (Vercel)
1. Connect the repository in Vercel with Root Directory set to `frontend` (or keep monorepo access to `../shared`).
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Set Vercel Environment Variables:
   - `VITE_API_URL=https://your-backend-url.onrender.com`
   - `VITE_SOCKET_URL=https://your-backend-url.onrender.com`

---

## Troubleshooting

- **Google Sign-In button disabled:** Verify `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set in `backend/.env` and restart the backend.
- **Socket.IO connection errors in production:** Confirm `FRONTEND_URL` on the backend matches your exact Vercel origin (`https://your-app.vercel.app`) without a trailing slash, and `VITE_SOCKET_URL` is set on the frontend.
- **No audio playing:** Browsers block autoplay until the first click; click any button or the **Roll Dice** button to unlock Web Audio.
