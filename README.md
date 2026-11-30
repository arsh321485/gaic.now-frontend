# gaic.now website

Vue 3 frontend for the gaic.now marketing site and clickable prototype. This repository is the website only. The Node chat backend is not part of this app.

## Pages

| Route | What it is |
| --- | --- |
| `/` | Country landing page, world map, sign-up sheet |
| `/welcome` | After sign-up: installed, Teams, Google Chat, pending, cancelled, error |
| `/cards` | Every card, for every region, in Slack, Teams and Google Chat |
| `/dataflows` | Data-flow diagrams |
| `/prototype` | Clickable prototype. Sign-up on the website opens this with the choices you made |

## Run

```bash
npm install
npm run dev
```

Open http://localhost:5173

```bash
npm run build
npm run preview
```
