# SLAMFORCE 3D 🥊 (Legendary Boxers & Stadium Crowd Edition)

SLAMFORCE 3D is a high-fidelity, 3D-style combat game designed for modern web browsers. Leveraging **Three.js** for WebGL physics and rendering, and **GSAP** for skeletal joint animation and cinematic viewport motions, it mimics the high-end look and feel of games rendered in Unreal Engine or Blender.

## 🚀 Key Features

* **3D Humanoid Rigging & Boxing Stances:** Fighters stand in classic Orthodox (left-shoulder forward) or Southpaw guard stances, protecting their chins with hands up.
* **Tyson-Style Bob & Weave:** Procedural idle animations bob boxers up and down while weaving their chest and head side-to-side in a dynamic weight-shifting rhythm.
* **Step-Shuffle Gaits:** Standard robotic walk cycles are replaced with sliding step-shuffles, keeping hands raised in guard positions.
* **Snapping Jabs & Heavy Crosses:** Jabs snap straight out using the lead hand, while heavy punches drive a powerful rear-hand Cross punch with full torso rotation and hip pivot.
* **Launching Uppercut Knockouts:** Grapples trigger a cinematic uppercut. The attacker ducks low, winds up, and strikes vertically, launching the opponent in slow-motion to crash flat on their back.
* **Animated 3D Stadium Audience:** Over 180 low-poly spectators sit in three rising tiers surrounding the ring. They bob ambiently, jump out of their seats, and wave their arms dynamically based on fight impact intensities.
* **Dynamic Boxer Chant Popups:** Every 9 seconds, the crowd chants your chosen boxer's name, spawning 3D text billboards (e.g. *"TYSON! TYSON!"*, *"ALI! ALI!"*, *"GO ROCKY!"*) floating in space above the seating tiers.
* **Photo-Realistic Face Textures:** Direct faces of legendary boxers (Mike Tyson, Muhammad Ali, Rocky Balboa) generated via AI texture mapping, loaded dynamically onto 3D head spheres using Three.js `TextureLoader`.
* **Procedural Sound FX & Murmurs (Web Audio API):** Low-latency synthesized sound effects, including:
  * **Ambient Murmur:** Quiet background crowd roar looping throughout the match.
  * **Cheering Roars:** Swelling bandpass filtered noise bursts triggering on strikes.
  * **Clangs & Hums:** Metallic rings on blocks and pitch-sliding sawtooth sweeps on counters.
  * **Ring Bells & Referee Beeps:** Multi-harmonic gong bell chords and count beeps.
* **Tactile Keyboard Dashboard:** Persistent glassmorphic keyboard at the bottom of the HUD that physically presses down, highlights in cyan, and glows in real-time as you press keys.
* **Pulsing Hit Vignette:** Red vignette overlay flashes on screen damage, pulsing dynamically to reflect hit impact.
* **Career Level Progression:** Match points saved in `localStorage` to unlock Level 2 (Medium) and Level 3 (Hard) AI profiles.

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
   * *Aesthetics:* Face tattoo texture, plain black trunks, black boots, black wrist tape, and red boxing gloves.
2. **MUHAMMAD ALI**
   * *Bio:* The Greatest. Floats like a butterfly, stings like a bee with blinding jab speed.
   * *Stats:* Power: 80 | Speed: 95 | Agility: 98
   * *Special Move:* Phantom Right Blow
   * *Aesthetics:* Iconic Ali face texture, white trunks with black side stripes, white boxing boots, white wrist tape, and red boxing gloves.
3. **ROCKY BALBOA**
   * *Bio:* The Italian Stallion. Unbreakable stamina, infinite heart, and a lethal uppercut.
   * *Stats:* Power: 86 | Speed: 65 | Agility: 75
   * *Special Move:* Stallion Uppercut
   * *Aesthetics:* Bruised Sylvester Stallone face texture, blue trunks with red side stripes, white boxing boots, red wrist tape, and red boxing gloves.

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
