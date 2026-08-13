# SLAMFORCE 3D 🥊 (Legendary Boxers & Enhanced UI/UX Edition)

SLAMFORCE 3D is a high-fidelity, 3D-style combat game designed for modern web browsers. Leveraging **Three.js** for WebGL physics and rendering, and **GSAP** for skeletal joint animation and cinematic viewport motions, it mimics the high-end look and feel of games rendered in Unreal Engine or Blender.

## 🚀 Key Features

* **3D Humanoid Rigging & Animations:** Procedural joints controller playing fluid walk-cycles, punch combos, heavy swing blows, and submissions.
* **Photo-Realistic Face Textures:** Direct faces of legendary boxers (Mike Tyson, Muhammad Ali, Rocky Balboa) generated via high-end AI texture mapping, copied into the public assets, and loaded dynamically onto the 3D head meshes using Three.js `TextureLoader`.
* **Procedural Sound FX (Web Audio API):** Real-time synthesized audio effects generated directly in the browser. Features punch thuds, heavy dropkick impacts, defensive block clangs, counter electric hums, referee counting beeps, and matching gong bells with zero external audio assets.
* **Dynamic Keyboard Dashboard:** In-game controls keyboard at the bottom of the HUD that physically presses down, lights up in cyan, and glows dynamically in real-time as you press the keys on your laptop keyboard.
* **Smooth Card Stats Animations:** Selecting boxer cards triggers dynamic CSS stats bar expansion transitions (Power, Speed, Agility) moving from 0% with custom cubic-bezier elasticity.
* **Impact Damage Vignette:** Brief red screen vignette pulses dynamically upon taking hits from the opponent, intensifying the combat feedback loop.
* **Realistic PBR Visuals:** Real-time Physically Based Rendering (PBR) sweat shaders on skin, glossy boxing boots, and realistic leather gloves.
* **Visual Boxer Highlights:** Enlarged round glove meshes, custom boxing trunks (plain black trunks for Tyson, black-striped white trunks for Ali, and red/white striped patriotic trunks for Rocky Balboa), and wrist tape wraps.
* **Volumetric & Atmospheric Lighting:** Smoky, dark arena with overhead spot beams, colored stage glows, and dynamic crowd camera flashes.
* **Cinematic Camera System:** Action-tracking viewport that zooms in, slows down time (0.15x timescale), and shakes the screen on heavy punch/grapple impacts.
* **Subway Surfers-style Score Popups:** Floating point counters projecting from 3D contact spots on impact, including combo multipliers.
* **Career Level Progression:** Persisted points in `localStorage` that unlock Level 2 (Medium) and Level 3 (Hard) AI profiles.

---

## 🎹 Keyboard Controls

| Key | Action | Details |
| :--- | :--- | :--- |
| **A / D** | Move Left / Right | Move your boxer back and forth across the ring. |
| **J** | Light Punch | Fast jab. Link punches together to increase combo multiplier! |
| **K** | Heavy Strike | Heavy dropkick/hook swing. Deals high damage and pushes the opponent back. |
| **I** | Guard Block | Reduces damage by 75%. Block *exactly* as opponent strikes to trigger a **Counter Stun**! |
| **L** | Grapple / Special | Grab opponent at close range to execute your boxer's signature knockout blow. |
| **Space** | Pin / Kickout | Hold to Pin down a fallen opponent, or mash rapidly to Kickout of an opponent's pin. |

---

## 👥 Boxer Bios

1. **MIKE TYSON**
   * *Bio:* The Baddest Man on the Planet. Devastating speed, raw power, and lethal hook punches.
   * *Stats:* Power: 98 | Speed: 75 | Agility: 65
   * *Special Move:* Iron Hook Knockout
   * *Aesthetics:* Serious face texture with tattoo, plain black trunks, black boxing boots, black wrist tape, and red boxing gloves.
2. **MUHAMMAD ALI**
   * *Bio:* The Greatest. Floats like a butterfly, stings like a bee with blinding jab speed.
   * *Stats:* Power: 80 | Speed: 95 | Agility: 98
   * *Special Move:* Phantom Right Blow
   * *Aesthetics:* Iconic Ali face texture, white trunks with black side stripes, white boxing boots, white wrist tape, and red boxing gloves.
3. **ROCKY BALBOA**
   * *Bio:* The Italian Stallion. Unbreakable stamina, infinite heart, and a lethal uppercut.
   * *Stats:* Power: 86 | Speed: 65 | Agility: 75
   * *Special Move:* Stallion Uppercut
   * *Aesthetics:* Sylvester Stallone face texture (sweaty & bruised), blue trunks with red side stripes, white boxing boots, red wrist tape, and red boxing gloves.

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
