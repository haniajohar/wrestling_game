// Wrestler Definitions and Configurations - Authentic WWE Superstars Edition
export const WRESTLERS = {
  john_cena: {
    id: 'john_cena',
    name: 'JOHN CENA',
    shortName: 'CENA',
    description: 'The 16-Time World Champion & Cenation Leader. Relentless hustle, loyalty, and unmatched ring power.',
    colorTheme: '#00e640', // Cenation Green
    glowColor: '#00e640',
    stats: {
      power: 90,
      speed: 85,
      agility: 80,
    },
    specialMove: 'ATTITUDE ADJUSTMENT',
    visuals: {
      heightScale: 1.12,
      widthScale: 1.22,
      skinColor: '#e0b896', // Cena skin tone
      skinRoughness: 0.22, // Sweaty specular
      skinMetalness: 0.05,
      faceTexturePath: '/cena_face.jpg',
      bodyTexturePath: '/cena_body.jpg',
      tightsColor: '#1d3557', // Denim ring jorts
      bootsColor: '#111111', // Black ring boots
      armorColor: '#00e640', // Green Cenation wristbands
      wristColor: '#00e640',
      elbowColor: '#1d3557',
      kneeColor: '#111111',
      hairColor: '#3a2d1d',
      emissiveAccent: '#00e640',
    },
    combat: {
      punchDamage: 8,
      kickDamage: 12,
      slamDamage: 25,
      specialDamage: 38,
      speedMultiplier: 1.05,
      punchCooldown: 280,
      kickCooldown: 500,
      grappleCooldown: 1100,
    }
  },
  the_rock: {
    id: 'the_rock',
    name: 'THE ROCK',
    shortName: 'ROCK',
    description: 'The Great One, The People\'s Champion. The most electrifying man in sports entertainment.',
    colorTheme: '#ffd700', // Gold / Black
    glowColor: '#ffd700',
    stats: {
      power: 94,
      speed: 90,
      agility: 86,
    },
    specialMove: 'ROCK BOTTOM',
    visuals: {
      heightScale: 1.18, // Tall and imposing
      widthScale: 1.25,
      skinColor: '#bd8f69', // The Rock skin tone
      skinRoughness: 0.18, // Sweaty specular
      skinMetalness: 0.05,
      faceTexturePath: '/rock_face.jpg',
      bodyTexturePath: '/rock_body.jpg',
      tightsColor: '#111111', // Iconic black trunks with bull logo
      bootsColor: '#111111', // Black wrestling boots
      armorColor: '#111111', // Black wrist tape & elbow pad
      wristColor: '#111111',
      elbowColor: '#111111',
      kneeColor: '#111111',
      hairColor: '#000000',
      emissiveAccent: '#ffd700',
    },
    combat: {
      punchDamage: 9,
      kickDamage: 14,
      slamDamage: 27,
      specialDamage: 40,
      speedMultiplier: 1.12,
      punchCooldown: 250,
      kickCooldown: 460,
      grappleCooldown: 1050,
    }
  },
  roman_reigns: {
    id: 'roman_reigns',
    name: 'ROMAN REIGNS',
    shortName: 'ROMAN',
    description: 'The Tribal Chief & Head of the Table. Imposing physical force, devastating Superman punches, and bone-crushing spears.',
    colorTheme: '#ff3333', // Bloodline Red
    glowColor: '#ff3333',
    stats: {
      power: 98,
      speed: 82,
      agility: 76,
    },
    specialMove: 'SPEAR & SUPERMAN PUNCH',
    visuals: {
      heightScale: 1.20,
      widthScale: 1.26,
      skinColor: '#ba8c65', // Roman skin tone
      skinRoughness: 0.2, // Sweaty specular
      skinMetalness: 0.05,
      faceTexturePath: '/reigns_face.jpg',
      bodyTexturePath: '/reigns_body.jpg',
      tightsColor: '#0f0f14', // Black tactical combat ring cargo pants
      bootsColor: '#0c0c10', // Black combat boots
      armorColor: '#111111', // Black gauntlet
      wristColor: '#1a1a24',
      elbowColor: '#111111',
      kneeColor: '#111111',
      hairColor: '#08080a',
      emissiveAccent: '#ff3333',
    },
    combat: {
      punchDamage: 10,
      kickDamage: 15,
      slamDamage: 29,
      specialDamage: 42,
      speedMultiplier: 0.98,
      punchCooldown: 300,
      kickCooldown: 520,
      grappleCooldown: 1150,
    }
  }
};
