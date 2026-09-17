# SLAMFORCE 3D 🥊 (Championship Boxing Edition)

SLAMFORCE 3D is a high-fidelity, photorealistic 3D championship boxing game built for modern web browsers. Powered by **Three.js** for real-time WebGL rendering and **GSAP** for dynamic combat animations, time dilation, and cinematic cameras, it delivers the visceral impact, lightning-fast footwork, and authentic presentation of world title boxing.

---

## 🌟 Real Boxing Champions Roster

* **Muhammad Ali ("The Greatest"):**
  * **Attire & Stance:** Authentic orthodox stance, red Everlast gloves, classic white Everlast satin trunks with black stripe, white leather boxing boots.
  * **Signature Knockout:** **PHANTOM RIGHT & ANCHOR PUNCH** – Rapid multi-punch combination culminating in the lightning-fast phantom right hand that sends opponents crashing to the canvas!
  * **Style:** High agility and unmatched footwork speed ("Float like a butterfly, sting like a bee").
* **Rocky Balboa ("The Italian Stallion"):**
  * **Attire & Stance:** Southpaw/inside boxing stance, red Everlast gloves, royal blue satin trunks with red waistband and "BALBOA" insignia, striped ring socks, white boxing boots.
  * **Signature Knockout:** **STALLION HOOK & OVERHAND RIGHT** – Devastating inside body hooks finished with a thunderous looping overhand right.
  * **Style:** Iron chin, high punch power, and relentless inside pressure.
* **Mike Tyson ("Iron Mike" / "The Baddest Man on the Planet" - Career Unlock):**
  * **Attire & Stance:** Iconic peek-a-boo tight guard stance, red Everlast gloves, sleek black trunks, black boxing boots, authentic facial tribal tattoo.
  * **Signature Knockout:** **DYNAMITE HOOK KNOCKOUT** – Explosive slipping entry followed by a brutal right hook to the body and left hook to the jaw.
  * **Unlock Threshold:** Unlocked automatically when you earn **10,000 career points**!

---

## 🎮 Game Modes

* **🥊 1-Player Mode (vs AI):**
  * Choose your champion and battle escalating AI difficulty levels (Easy, Medium, Hard).
  * AI adapts dynamically: slips jabs, executes counter-punches, breaks guards with clinch uppercuts, and weaves in combinations.
* **👥 2-Player Versus Mode (Local):**
  * Play head-to-head with a friend on the same keyboard!
  * Player 1 controls the left boxer; Player 2 controls the right boxer.
  * Full two-player combat support: jabs, hooks, counter-blocks, clinch finishers, and referee count mash escapes.

---

## 🚀 Hyper-Realistic 3D Character & Arena Features

* **True 3D Articulated Animated Boxers:**
  * Fully articulated 3D character rigs with independent bone hierarchy: Root/Pelvis, Spine, Muscular Chest, Neck, 3D Head, Shoulders, Elbows, Wrists, Hips, Knees, and Boots.
  * **Beveled Anatomical Sculpting:** Muscular heavyweight pectorals and 6-pack abdominal walls built with smooth beveled `ExtrudeGeometry` contours catching specular rim lighting and sweat sheen.
  * **Championship Facial Likeness:** Curved frontal 3D head plates with high-definition likenesses of Muhammad Ali, Rocky Balboa, and Mike Tyson (featuring signature tribal face tattoo).
  * **Authentic 3D Boxing Gear:**
    * Volumetric glossy leather boxing gloves with distinct thumb pods, wrist collars, and athletic white wrist wrap tape.
    * Flared satin boxing shorts with gold championship waistband medallions and lateral racing stripes.
    * High-top lace-up boxing boots with white rubber traction soles resting firmly on the canvas floor and striped ring socks.
  * **60FPS Procedural Boxing Animations:**
    * Sinusoidal rhythm bounce and boxer footwork shuffle.
    * Chest expansion breathing and head slip pendulum bob-and-weave.
    * Kinetic snapping jabs (J key), sweeping power hooks (K key), double-arm peek-a-boo defense (I key), and full 3D knockdown collapse.
* **Championship Boxing Ring & Arena Authenticity:**
  * High-resolution **WORLD BOXING CHAMPIONSHIP ★ HEAVYWEIGHT TITLE BOUT ★** canvas mat with concentric championship ring markings.
  * Designated **RED CORNER** and **BLUE CORNER** canvas floor markings.
  * Authentic 3D padded turnbuckles with official corner colors (Red corner, Blue corner, and Neutral White pads) angled toward ring center.
* **Real-Time Sweat Particle Physics:**
  * Dynamic GPU particle burst system emitting real-time 3D sweat droplets spraying outward in the direction of punch and kick impacts.
  * Heavy strikes and knockout blows trigger ringside audience flash camera flurries and screen vibrations.
* **Enhanced Audio Engine (Web Audio API):**
  * Layered sub-bass punch impact thuds (140Hz -> 45Hz) fused with sharp leather glove snap transients.
  * Authentic triple boxing round bell chimes at the start and end of every round.
  * Spatial crowd murmurs, applause surges, and ringside commentary.
* **Broadcast Round Presentation:**
  * Center-screen dramatic **"ROUND 1 - FIGHT!"** broadcast banner with time dilation zoom and triple bell chimes.
* **Adrenaline Focus Surge (Bullet Time):**
  * 6-hit combo streaks trigger bullet-time Focus Mode with cyan glove energy, slow-motion movement, and double score damage!
* **Referee 10-Count System:**
  * When a boxer is knocked down, hit Spacebar to initiate the referee count. If you are knocked down, mash Spacebar (P1) or Shift / ] (P2) to beat the count before 10!

---

## 🎹 Keyboard Controls

### Player 1 (Left Boxer)
| Key | Action | Boxing Technique |
| :--- | :--- | :--- |
| **A / D** | Footwork / Stalk | Step and pace forward/backward inside the ring ropes. |
| **J** | Jab / Straight | Quick, crisp punches to build combo multipliers. |
| **K** | Power Hook | Heavy overhand blow that pushes back and stuns opponents. |
| **I** | Guard / Block | Tight peek-a-boo defense. Time it precisely as opponent punches to trigger a **Counter Stun**! |
| **L** | Clinch & Finisher | Clinch at close range to unleash your champion's signature knockout combo. |
| **Space** | 10-Count / Escape | Initiate referee count over a downed boxer, or mash rapidly to escape a count. |
| **C** | Camera View | Toggle between **Elevated Broadcast View** and **Boxer POV**. |

### Player 2 (Right Boxer - 2-Player Local Mode)
| Key | Action | Boxing Technique |
| :--- | :--- | :--- |
| **Arrow Left / Right** | Footwork / Stalk | Step and pace forward/backward inside the ring ropes. |
| **U / 4** | Jab / Straight | Quick snapping jab to interrupt opponent moves. |
| **O / 5** | Power Hook | Heavy hook with high damage and pushback. |
| **P / 6** | Guard / Block | Block incoming strikes. Time it on impact to trigger a Counter Stun! |
| **Enter / [** | Clinch & Finisher | Execute close-range clinch slam knockout combo. |
| **Shift / ]** | 10-Count / Escape | Initiate referee count or mash rapidly to kick out before 3! |

---

## 🛠️ Technology Stack

* **Three.js:** Real-time WebGL PBR rendering, dynamic multi-point spotlights, soft shadows, turnbuckle pads, and canvas texture shaders.
* **GSAP (GreenSock):** Smooth combat timelines, punch lunges, torso tilts, impact shakes, and cinematic time dilation.
* **Web Audio API:** Zero-dependency procedural synthesis for glove impacts, round bells, crowd cheers, murmurs, and referee counts.
* **Vite:** Next-generation frontend build tooling.
