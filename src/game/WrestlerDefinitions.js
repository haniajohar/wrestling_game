// Wrestler Definitions and Configurations
export const WRESTLERS = {
  colossus: {
    id: 'colossus',
    name: 'THE COLOSSUS',
    shortName: 'COLOSSUS',
    description: 'A mountain of pure titanium muscle. Delivers devastating, earth-shaking body slams.',
    colorTheme: '#ffd700', // Gold
    glowColor: '#ffd700',
    stats: {
      power: 95,
      speed: 45,
      agility: 35,
    },
    specialMove: 'TECTONIC POWERBOMB',
    visuals: {
      heightScale: 1.25,
      widthScale: 1.35,
      skinColor: '#d6a060',
      skinRoughness: 0.25, // Very sweaty/shiny skin
      skinMetalness: 0.1,
      tightsColor: '#121212',
      bootsColor: '#ffd700',
      armorColor: '#ffd700',
      armorRoughness: 0.1,
      armorMetalness: 0.95, // Golden chrome armor plating
      hairColor: '#000000',
      emissiveAccent: '#000000', // No glow
    },
    combat: {
      punchDamage: 8,
      kickDamage: 12,
      slamDamage: 25,
      specialDamage: 38,
      speedMultiplier: 0.8,
      punchCooldown: 400, // ms
      kickCooldown: 700,
      grappleCooldown: 1500,
    }
  },
  apex: {
    id: 'apex',
    name: 'APEX',
    shortName: 'APEX',
    description: 'Synthetically enhanced cyber-wrestler. Highly agile, striking with lightning neon speed.',
    colorTheme: '#00ffff', // Cyan
    glowColor: '#00ffff',
    stats: {
      power: 70,
      speed: 85,
      agility: 90,
    },
    specialMove: 'CYBERNETIC CHOKESLAM',
    visuals: {
      heightScale: 1.05,
      widthScale: 0.95,
      skinColor: '#e5c1a7',
      skinRoughness: 0.35,
      skinMetalness: 0.05,
      tightsColor: '#10141a',
      bootsColor: '#1a202c',
      armorColor: '#203040',
      armorRoughness: 0.2,
      armorMetalness: 0.85, // Carbon-steel cybernetic plates
      hairColor: '#00ffff', // Neon blue glowing hair
      emissiveAccent: '#00ffff', // Glowing circuitry cyan
      clearcoat: 1.0, // Sleek shiny plastic/fiber finish
      clearcoatRoughness: 0.1,
    },
    combat: {
      punchDamage: 5,
      kickDamage: 10,
      slamDamage: 20,
      specialDamage: 30,
      speedMultiplier: 1.2,
      punchCooldown: 250,
      kickCooldown: 500,
      grappleCooldown: 1200,
    }
  },
  viper: {
    id: 'viper',
    name: 'VIPER',
    shortName: 'VIPER',
    description: 'Flamboyant masked Luchador. Defies gravity with high-flying, acrobatic suplexes.',
    colorTheme: '#ff3333', // Red
    glowColor: '#ff3333',
    stats: {
      power: 55,
      speed: 95,
      agility: 95,
    },
    specialMove: 'HURRICANE SUPLEX',
    visuals: {
      heightScale: 0.95,
      widthScale: 0.9,
      skinColor: '#f3c4a2',
      skinRoughness: 0.2, // Sweaty skin
      skinMetalness: 0.0,
      tightsColor: '#ff3333',
      bootsColor: '#ffffff',
      armorColor: '#e2e8f0', // Shiny silver boots & trim
      armorRoughness: 0.05,
      armorMetalness: 0.9, // Metallic silver luchador trim
      hairColor: '#a8a29e',
      emissiveAccent: '#ff3333', // Subtle red emissive markings on mask
    },
    combat: {
      punchDamage: 4,
      kickDamage: 8,
      slamDamage: 22,
      specialDamage: 28,
      speedMultiplier: 1.3,
      punchCooldown: 200,
      kickCooldown: 400,
      grappleCooldown: 1000,
    }
  }
};
