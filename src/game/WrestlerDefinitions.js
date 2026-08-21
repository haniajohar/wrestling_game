// Wrestler/Boxer Definitions and Configurations - Real Boxers Edition
export const WRESTLERS = {
  mike_tyson: {
    id: 'mike_tyson',
    name: 'MIKE TYSON',
    shortName: 'TYSON',
    description: 'The Baddest Man on the Planet. Devastating speed, raw power, and lethal hook punches.',
    colorTheme: '#ffaa00', // Gold/orange
    glowColor: '#ffaa00',
    stats: {
      power: 98,
      speed: 75,
      agility: 65,
    },
    specialMove: 'IRON HOOK KNOCKOUT',
    visuals: {
      heightScale: 1.08,
      widthScale: 1.25,
      skinColor: '#af8b68', // Tyson skin tone
      skinRoughness: 0.22, // Sweaty specular
      skinMetalness: 0.05,
      faceTexturePath: '/tyson_face.jpg', // Projected face texture
      bodyTexturePath: '/tyson_body.jpg',
      tightsColor: '#111111', // Black boxing trunks
      bootsColor: '#111111', // Black boots
      armorColor: '#cc1111', // Red boxing gloves
      armorRoughness: 0.25,
      armorMetalness: 0.2, 
      hairColor: '#000000',
      emissiveAccent: '#000000',
    },
    combat: {
      punchDamage: 9,
      kickDamage: 12,
      slamDamage: 24,
      specialDamage: 38,
      speedMultiplier: 0.95,
      punchCooldown: 300,
      kickCooldown: 550,
      grappleCooldown: 1200,
    }
  },
  muhammad_ali: {
    id: 'muhammad_ali',
    name: 'MUHAMMAD ALI',
    shortName: 'ALI',
    description: 'The Greatest. Floats like a butterfly, stings like a bee with blinding jab speed.',
    colorTheme: '#00ffff', // Cyan/White
    glowColor: '#00ffff',
    stats: {
      power: 80,
      speed: 95,
      agility: 98,
    },
    specialMove: 'PHANTOM RIGHT BLOW',
    visuals: {
      heightScale: 1.20, // Tall and lean
      widthScale: 1.05,
      skinColor: '#b08f70', // Ali skin tone
      skinRoughness: 0.18, // Sweaty specular
      skinMetalness: 0.05,
      faceTexturePath: '/ali_face.jpg', // Projected face texture
      bodyTexturePath: '/ali_body.jpg',
      tightsColor: '#f1f2f6', // White boxing trunks
      bootsColor: '#f1f2f6', // White boots
      armorColor: '#cc1111', // Red boxing gloves
      armorRoughness: 0.25,
      armorMetalness: 0.2,
      hairColor: '#0c0c0d',
      emissiveAccent: '#00ffff', // Glowing cyan highlights
    },
    combat: {
      punchDamage: 5,
      kickDamage: 9,
      slamDamage: 20,
      specialDamage: 32,
      speedMultiplier: 1.25,
      punchCooldown: 200,
      kickCooldown: 400,
      grappleCooldown: 1000,
    }
  },
  rocky_balboa: {
    id: 'rocky_balboa',
    name: 'ROCKY BALBOA',
    shortName: 'ROCKY',
    description: 'The Italian Stallion. Unbreakable stamina, infinite heart, and a lethal uppercut.',
    colorTheme: '#ff3333', // Red
    glowColor: '#ff3333',
    stats: {
      power: 86,
      speed: 65,
      agility: 75,
    },
    specialMove: 'STALLION UPPERCUT',
    visuals: {
      heightScale: 1.15,
      widthScale: 1.15,
      skinColor: '#e5bda0', // Rocky skin tone
      skinRoughness: 0.2, // Sweaty specular
      skinMetalness: 0.05,
      faceTexturePath: '/rocky_face.jpg', // Projected face texture
      bodyTexturePath: '/rocky_body.jpg',
      tightsColor: '#0a3d91', // Blue trunks
      bootsColor: '#f1f2f6', // White boots
      armorColor: '#cc1111', // Red boxing gloves
      armorRoughness: 0.25,
      armorMetalness: 0.2,
      hairColor: '#251b14',
      emissiveAccent: '#ff3333', // Glowing red highlights
    },
    combat: {
      punchDamage: 7,
      kickDamage: 10,
      slamDamage: 22,
      specialDamage: 34,
      speedMultiplier: 0.90,
      punchCooldown: 350,
      kickCooldown: 650,
      grappleCooldown: 1300,
    }
  }
};
