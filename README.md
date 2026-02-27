# VoteFlash

Monorepo MVP pour VoteFlash:
- `backend`: API NestJS (REST + WebSocket) + Prisma/PostgreSQL
- `frontend`: React (Vite) mobile-first

## Démarrage

### 1) Backend
```bash
cd backend
copy .env.example .env
npm install
npm run prisma:generate
npm run prisma:push
npm run start:dev
```

API: `http://localhost:3000`

### 2) Frontend
```bash
cd frontend
npm install
npm run dev
```

App: `http://localhost:5173`

## Flux Organisateur -> Participant
- L'organisateur cree un evenement avec: nom, date, lieu, activation sondage et/ou questions anonymes.
- Le backend genere un `shortCode`, un lien court `/join/{shortCode}` et un QR code.
- Le participant scanne le QR code (ou ouvre le lien) et arrive directement sur l'interface participant de l'evenement.

Option API URL frontend:
```bash
# .env (frontend)
VITE_API_URL=http://localhost:3000
```

## Couleurs
- Bleu: `#0B5ED7`
- Noir: `#111111`
- Blanc: `#FFFFFF`
- Vert: `#16A34A`
- Rouge: `#DC2626`

## Deploiement

### Backend sur Render
1. Creer un **Web Service** Render connecte a ce repo.
2. Configurer:
   - `Root Directory`: `backend`
   - `Build Command`: `npm install && npm run prisma:generate && npm run build`
   - `Start Command`: `npm run start:prod`
3. Variables d'environnement Render:
   - `DATABASE_URL` = URL PostgreSQL Render
   - `FRONTEND_PUBLIC_URL` = URL Vercel frontend (ex: `https://voteflash.vercel.app`)
   - `NODE_ENV` = `production`
4. Apres creation de la base, executer une fois:
   - `npm run prisma:push`
   Tu peux le faire en Render Shell ou en ajoutant temporairement au Build Command.

### Frontend sur Vercel
1. Importer le repo dans Vercel.
2. Configurer:
   - `Root Directory`: `frontend`
   - `Build Command`: `npm run build`
   - `Output Directory`: `dist`
3. Variable d'environnement Vercel:
   - `VITE_API_URL` = URL Render backend (ex: `https://voteflash-api.onrender.com`)
4. Le fichier `frontend/vercel.json` gere la redirection SPA pour les routes React.
