// Wrestler Definitions and Configurations - Real WWE Legends Edition
export const WRESTLERS = {
  john_cena: {
    id: 'john_cena',
    name: 'JOHN CENA',
    shortName: 'CENA',
    description: '16-time World Champion. Known for his legendary strength, hustle, loyalty, and respect.',
    colorTheme: '#00ff00', // Neon green
    glowColor: '#00ff00',
    stats: {
      power: 92,
      speed: 75,
      agility: 70,
    },
    specialMove: 'ATTITUDE ADJUSTMENT',
    visuals: {
      heightScale: 1.15,
      widthScale: 1.2,
      skinColor: '#e8c39e',
      skinRoughness: 0.22, // Sweaty skin
      skinMetalness: 0.05,
      tightsColor: '#1d3557', // Denim blue shorts
      bootsColor: '#2b2b2b', // Dark boots
      armorColor: '#00ff00', // Green wristbands/accessories
      armorRoughness: 0.8,
      armorMetalness: 0.1,
      hairColor: '#4a3728', // Brown hair
      emissiveAccent: '#00ff00', // Green glowing cap/wristbands highlights
    },
    combat: {
      punchDamage: 7,
      kickDamage: 11,
      slamDamage: 24,
      specialDamage: 36,
      speedMultiplier: 0.95,
      punchCooldown: 320,
      kickCooldown: 600,
      grappleCooldown: 1300,
    }
  },
  the_rock: {
    id: 'the_rock',
    name: 'THE ROCK',
    shortName: 'THE ROCK',
    description: 'The Most Electrifying Man in Sports Entertainment. Delivers high-octane rock bottoms.',
    colorTheme: '#ffaa00', // Gold/orange
    glowColor: '#ffaa00',
    stats: {
      power: 88,
      speed: 85,
      agility: 80,
    },
    specialMove: 'ROCK BOTTOM',
    visuals: {
      heightScale: 1.18,
      widthScale: 1.15,
      skinColor: '#af8b68', // Tanned skin
      skinRoughness: 0.18, // Extra sweaty specular reflection
      skinMetalness: 0.05,
      tightsColor: '#111111', // Black trunks
      bootsColor: '#111111',
      armorColor: '#ffaa00', // Gold bull emblem trim
      armorRoughness: 0.1,
      armorMetalness: 0.9, // Metallic gold trim
      hairColor: '#000000', // Bald/short dark hair
      emissiveAccent: '#000000',
    },
    combat: {
      punchDamage: 6,
      kickDamage: 10,
      slamDamage: 22,
      specialDamage: 34,
      speedMultiplier: 1.05,
      punchCooldown: 280,
      kickCooldown: 500,
      grappleCooldown: 1200,
    }
  },
  undertaker: {
    id: 'undertaker',
    name: 'THE UNDERTAKER',
    shortName: 'UNDERTAKER',
    description: 'The Phenom. A mythical force of dark powers. Delivers devastating, tombstone piledrivers.',
    colorTheme: '#8a2be2', // Purple / Deadman color
    glowColor: '#8a2be2',
    stats: {
      power: 95,
      speed: 55,
      agility: 60,
    },
    specialMove: 'TOMBSTONE PILEDRIVER',
    visuals: {
      heightScale: 1.28, // Tallest wrestler
      widthScale: 1.1,
      skinColor: '#d3c3b3', // Pale skin
      skinRoughness: 0.3,
      skinMetalness: 0.0,
      tightsColor: '#0c0c0d', // Pitch black tights
      bootsColor: '#000000',
      armorColor: '#8a2be2', // Purple metallic cuffs/trim
      armorRoughness: 0.1,
      armorMetalness: 0.85, // Purple metallic arm cuffed plates
      hairColor: '#1a1a1a', // Long dark hair
      emissiveAccent: '#8a2be2', // Purple eerie emissive glow
    },
    combat: {
      punchDamage: 8,
      kickDamage: 12,
      slamDamage: 26,
      specialDamage: 40,
      speedMultiplier: 0.85,
      punchCooldown: 380,
      kickCooldown: 700,
      grappleCooldown: 1500,
    }
  }
};
