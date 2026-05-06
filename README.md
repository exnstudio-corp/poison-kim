# KIM POISON IVY — KPC Platform
## EXN Studio · exn-studio.netlify.app

---

## Project Structure

```
kpc-project/
├── index.html          ← Homepage (Hero, Blog, Game CTA, About)
├── game.html           ← Toxin Mixer game page
├── club.html           ← KPC Membership card generator
├── netlify.toml        ← Netlify config + headers
├── robots.txt          ← SEO
├── sitemap.xml         ← SEO
├── README.md           ← This file
└── assets/
    ├── css/
    │   └── style.css   ← Full design system
    ├── js/
    │   ├── main.js     ← Homepage logic (navbar, blog, modals, toasts)
    │   ├── game.js     ← Toxin Mixer game engine (match-3, canvas, audio)
    │   └── club.js     ← Membership card system (download, share, lock)
    ├── images/         ← ⚠ ADD YOUR IMAGE FILES HERE
    └── audio/          ← ⚠ ADD YOUR AUDIO FILES HERE (optional)
```

---

## ⚠ Assets You Need to Add

### images/ folder

| Filename              | Description                                   | Used In         |
|-----------------------|-----------------------------------------------|-----------------|
| `logo-kpc.png`        | KPC circular logo / emblem                    | Navbar, Footer, About, Card |
| `logo-poison-ivy.png` | Main hero image — Poison Ivy Kim artwork      | Hero section    |
| `blog-1.jpg`          | Blog card 1 image — toxin/lab themed          | Blog            |
| `blog-2.jpg`          | Blog card 2 image — membership/club themed    | Blog            |
| `blog-3.jpg`          | Blog card 3 image — brand/creative themed     | Blog            |
| `og-image.png`        | Open Graph / social share image (1200×630px)  | Meta tags       |
| `favicon.ico`         | Site favicon                                  | Browser tab     |

> All images have graceful fallbacks if missing — the site won't break.
> Logo fallback shows "KPC" text. Hero fallback shows a glowing circle.
> Blog card fallbacks show "[IMG_0X]" placeholder text.

### audio/ folder (optional)

The game uses Web Audio API (synthesized sounds) by default — **no audio files needed**.
If you want to add custom audio files, place them here:

| Filename     | Used For                     |
|--------------|------------------------------|
| `match.ogg`  | Tile match sound             |
| `tap.ogg`    | Tile click/tap sound         |
| `win.ogg`    | Round win sound              |
| `loss.ogg`   | Round loss sound             |

To use custom audio files, update the SFX object in `assets/js/game.js`.

---

## Design System

| Token         | Value       |
|---------------|-------------|
| Background    | `#0a0a0a`   |
| Surface       | `#111111`   |
| Accent        | `#00ff9d`   |
| Text primary  | `#eaeaea`   |
| Text secondary| `#888888`   |
| Border        | `#1f1f1f`   |

**Fonts:** Orbitron (display) · Rajdhani (body) · Share Tech Mono (code/mono)

---

## Features

### Game — Toxin Mixer
- 8×8 canvas-based match-3 grid
- 6 toxin types with unique colors and symbols
- Click-to-select + adjacent swap mechanics
- Match detection (horizontal & vertical, 3+ tiles)
- Gravity system — tiles fall, new tiles spawn from top
- Chain reaction detection with score multipliers
- 30-second timer per round, 5 rounds total
- Web Audio API synthesized SFX (no files needed)
- Particle effects on match
- localStorage progress tracking (score, wins, matches)
- Unlock system: 5 wins → KPC Club unlocked

### KPC Club — Membership Card
- Locked until 5 game wins
- Custom member name input
- Auto-generated unique member ID (KPC-XXXX-XXXX-XXXX)
- Photo upload (max 500KB, client-side only)
- Download card as PNG via html2canvas
- Share via clipboard link copy
- Regenerate member ID button

### General
- Sticky navbar with scroll shrink + active section detection
- Mobile hamburger menu with slide panel
- Blog cards with inline "Read more" expand
- Privacy Policy + Terms of Service modals
- Toast notification system (no alert())
- Scroll-triggered reveal animations
- Full SEO: meta tags, Open Graph, JSON-LD, sitemap, robots.txt
- Netlify-ready with headers config

---

## Deploy to Netlify

1. Drag the `kpc-project/` folder into Netlify's deploy UI, OR
2. Connect your GitHub repo and point build to root with no build command.

The `netlify.toml` handles:
- Redirects (SPA fallback)
- Security headers
- Cache-Control for assets

---

## localStorage Keys

| Key                | Description               |
|--------------------|---------------------------|
| `kpc_wins`         | Total game wins           |
| `kpc_highscore`    | All-time high score       |
| `kpc_total_matches`| Total tiles matched       |
| `kpc_unlocked`     | `'1'` when club unlocked  |
| `kpc_member_id`    | Generated member ID       |
| `kpc_member_name`  | Saved member name         |

---

*Created by EXN Studio · Toxic Brilliance. Engineered to Infect.*
