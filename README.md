# SLAMFORCE 3D 🤼‍♂️ (WWE Legends Edition)

SLAMFORCE 3D is a high-fidelity, 3D-style wrestling game designed for modern web browsers. Leveraging **Three.js** for WebGL physics and rendering, and **GSAP** for skeletal joint animation and cinematic viewport motions, it mimics the high-end look and feel of games rendered in Unreal Engine or Blender.

## 🚀 Key Features

* **3D Humanoid Rigging & Animations:** Procedural joints controller playing fluid walk-cycles, punch combos, acrobatic kicks, grapples, and submissions.
* **Realistic PBR Visuals:** Real-time Physically Based Rendering (PBR) sweat shaders on skin, glossy leather boots, and reflective metallic details.
* **Visual Legend Highlights:** Signature accessories modeled programmatically (John Cena's backward baseball cap and neon wristbands, The Rock's elbow pads and tribal tattoo sleeve, The Undertaker's trench coat straps, long hair, and signature cowboy hat).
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

1. **JOHN CENA**
   * *Bio:* 16-time World Champion. Known for his legendary strength, hustle, loyalty, and respect.
   * *Stats:* Power: 92 | Speed: 75 | Agility: 70
   * *Special Move:* Attitude Adjustment
   * *Aesthetics:* Denim shorts, neon green wristbands, silver dog tags, and green backward baseball cap.
2. **THE ROCK**
   * *Bio:* The Most Electrifying Man in Sports Entertainment. Delivers high-octane rock bottoms.
   * *Stats:* Power: 88 | Speed: 85 | Agility: 80
   * *Special Move:* Rock Bottom
   * *Aesthetics:* Black trunks with golden bull emblem, black elbow pads, right shoulder tribal tattoo sleeve, and cocked eyebrow.
3. **THE UNDERTAKER**
   * *Bio:* The Phenom. A mythical force of dark powers. Delivers devastating tombstone piledrivers.
   * *Stats:* Power: 95 | Speed: 55 | Agility: 60
   * *Special Move:* Tombstone Piledriver
   * *Aesthetics:* Long dark hair framing pale skin, black cowboy hat, purple glowing wristbands, and black trench coat tank straps.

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
