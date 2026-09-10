// Boxer Definitions and Configurations - Real Boxing Champions Edition
export const WRESTLERS = {
  muhammad_ali: {
    id: 'muhammad_ali',
    name: 'MUHAMMAD ALI',
    shortName: 'ALI',
    nickname: 'THE GREATEST',
    description: '3-Time World Heavyweight Champion. Floats like a butterfly, stings like a bee. Unrivaled footwork, jab speed, and lightning reflexes.',
    colorTheme: '#f59e0b', // Champion Gold
    glowColor: '#fbbf24',
    stats: {
      power: 88,
      speed: 98,
      agility: 96,
    },
    specialMove: 'PHANTOM RIGHT & ANCHOR PUNCH',
    visuals: {
      heightScale: 1.05,
      widthScale: 1.0,
      fullbodyPath: '/ali_fighter.png',
      emissiveAccent: '#fbbf24',
    },
    combat: {
      punchDamage: 9,
      kickDamage: 14,
      slamDamage: 26,
      specialDamage: 40,
      speedMultiplier: 1.18,
      punchCooldown: 220,
      kickCooldown: 420,
      grappleCooldown: 980,
    }
  },
  rocky_balboa: {
    id: 'rocky_balboa',
    name: 'ROCKY BALBOA',
    shortName: 'ROCKY',
    nickname: 'THE ITALIAN STALLION',
    description: 'The Pride of Philadelphia. Unbreakable heart, iron chin, and relentless inside punching power that wears down any opponent.',
    colorTheme: '#3b82f6', // Balboa Royal Blue
    glowColor: '#60a5fa',
    stats: {
      power: 93,
      speed: 85,
      agility: 82,
    },
    specialMove: 'STALLION HOOK & OVERHAND RIGHT',
    visuals: {
      heightScale: 1.02,
      widthScale: 1.02,
      fullbodyPath: '/rocky_fighter.png',
      emissiveAccent: '#3b82f6',
    },
    combat: {
      punchDamage: 11,
      kickDamage: 15,
      slamDamage: 28,
      specialDamage: 42,
      speedMultiplier: 1.02,
      punchCooldown: 260,
      kickCooldown: 480,
      grappleCooldown: 1050,
    }
  },
  mike_tyson: {
    id: 'mike_tyson',
    name: 'MIKE TYSON',
    shortName: 'TYSON',
    nickname: 'THE BADDEST MAN ON THE PLANET',
    description: 'Youngest Heavyweight Champion in boxing history. Ferocious peek-a-boo defense combined with devastating knockout power in both hands.',
    colorTheme: '#ef4444', // Iron Mike Red / Dark Charcoal
    glowColor: '#dc2626',
    stats: {
      power: 99,
      speed: 94,
      agility: 89,
    },
    specialMove: 'DYNAMITE HOOK KNOCKOUT',
    visuals: {
      heightScale: 1.0,
      widthScale: 1.05,
      fullbodyPath: '/tyson_fighter.png',
      emissiveAccent: '#ef4444',
    },
    combat: {
      punchDamage: 13,
      kickDamage: 16,
      slamDamage: 32,
      specialDamage: 48,
      speedMultiplier: 1.10,
      punchCooldown: 240,
      kickCooldown: 450,
      grappleCooldown: 1000,
    }
  }
};
