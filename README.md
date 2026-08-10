# SLAMFORCE 3D 🤼‍♂️

SLAMFORCE 3D is a high-fidelity, 3D-style wrestling game designed for modern web browsers. Leveraging **Three.js** for WebGL physics and rendering, and **GSAP** for skeletal joint animation and cinematic viewport motions, it mimics the high-end look and feel of games rendered in Unreal Engine or Blender.

## 🚀 Key Features

* **3D Humanoid Rigging & Animations:** Procedural joints controller playing fluid walk-cycles, punch combos, acrobatic kicks, grapples, and submissions.
* **Realistic PBR Visuals:** Real-time Physically Based Rendering (PBR) sweat shaders on skin, glossy leather boots, and reflective metallic armor plates.
* **Volumetric & Atmospheric Lighting:** Smoky, dark arena with overhead spot beams, colored stage glows, and dynamic crowd camera flashes.
* **Cinematic Camera System:** Action-tracking viewport that zooms in, slows down time (0.15x timescale), and shakes the screen on heavy grapple impacts.
* **Subway Surfers-style Score Popups:** Floating point counters projecting from 3D contact spots on impact, including combo multipliers.
* **Career Level Progression:** Persisted points in `localStorage` that unlock Level 2 (Medium) and Level 3 (Hard) AI profiles.
* **Referee Pin & Submission Cycle:** Downed pinning animations followed by a dramatic 1-2-3 referee overlay counting down the win/loss state, complete with a Spacebar kickout mash-meter.
* **HUD Laptop Keyboard Helper:** A persistent, elegant glassmorphic keyboard dashboard built directly into the footer of the match HUD to guide users on which laptop keys execute moves in real-time.

---

## 🎹 Keyboard Controls

| Key | Action | Details |
| :--- | :--- | :--- |
| **A / D** | Move Left / Right | Move your wrestler back and forth across the ring. |
| **J** | Light Strike | Fast jab. Link strikes together to increase combo multiplier! |
| **K** | Heavy Strike | Mid-air dropkick. Deals high damage and pushes the opponent back. |
| **I** | Guard Block | Reduces damage by 75%. Block *exactly* as opponent strikes to trigger a **Counter Stun**! |
| **L** | Grapple / Special | Grab opponent at close range to execute your wrestler's signature slam. |
| **Space** | Pin / Kickout | Hold to Pin down a fallen opponent, or mash rapidly to Kickout of an opponent's pin. |

---

## 👥 Wrestler Bios

1. **THE COLOSSUS (Titan class)**
   * *Bio:* A mountain of titanium muscle dressed in golden chrome armor.
   * *Stats:* Power: 95 | Speed: 45 | Agility: 35
   * *Special Move:* Tectonic Powerbomb
2. **APEX (Cyber class)**
   * *Bio:* Synthetically enhanced combat unit with glowing neon cyan circuitry and visor.
   * *Stats:* Power: 70 | Speed: 85 | Agility: 90
   * *Special Move:* Cybernetic Chokeslam
3. **VIPER (Luchador class)**
   * *Bio:* Flamboyant masked Luchador in red and silver reflective fabrics.
   * *Stats:* Power: 55 | Speed: 95 | Agility: 95
   * *Special Move:* Hurricane Suplex

---

## 🛠️ Technology Stack

* **Renderer:** Three.js (WebGL, PBR, Fog, Custom Volumetric Cones, PCFSoftShadowMap)
* **Animations:** GSAP (GreenSock Animation Platform)
* **Tooling:** Vite 5 (Fast ESM development server and Rollup bundler)
* **UI/UX:** Vanilla CSS Glassmorphism (`backdrop-filter`) & Semantic HTML5 overlays

---

## 📦 Getting Started

### Prerequisites

Ensure you have [Node.js](https://nodejs.org/) installed (v20+ recommended).

### Installation

1. Install npm dependencies:
   ```bash
   npm install
   ```

2. Start the local development server:
   ```bash
   npm run dev
   ```
   Open your browser and navigate to the displayed URL (usually `http://localhost:5173`).

### Production Build

To compile and minify the assets into the `/dist` directory for production hosting:
```bash
npm run build
```
To preview the compiled production build locally:
```bash
npm run preview
```

---

## 🔧 Patch Notes (v1.0.1)

* **HUD Health Metrics:** Fixed health bar updates where hits and special grapples called `updateHealthBars()` without parameters, causing HUD health elements to break or hide. They now pass full wrestler states.
* **AI Movement Sign Correction:** Fixed a bug where the AI moved backward (away from the player) during chasing and pinning states. Sign directions on X-axis velocity updates are now correctly aligned with their face-to-face coordinate orientations.
* **AI Action Evaluations:** Corrected condition parsing `!this.opponent.state !== 'blocking'` inside the AI auto-block reaction loop.
