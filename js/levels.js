// Three playable levels: Sector A (Lab), Sector B (Robotics Bay), Sector C (Central Control Room)
window.LEVELS = [
  {
    id: 1,
    name: 'SECTOR A // CONTAINMENT LAB',
    width: 1200,
    height: 720,
    playerStart: { x: 90, y: 360 },
    objectives: [
      'Hack the Security Terminal (E) to unlock the Sector Exit',
      'Evade or destroy facility defences',
      'Reach the unlocked Exit Door'
    ],
    obstacles: [
      // Outer walls are handled by canvas bounds (padding 24)
      { x: 240, y: 120, w: 40, h: 190, type: 'wall' },
      { x: 240, y: 410, w: 40, h: 190, type: 'wall' },
      { x: 480, y: 220, w: 180, h: 40, type: 'crate' },
      { x: 480, y: 460, w: 180, h: 40, type: 'crate' },
      { x: 800, y: 100, w: 40, h: 210, type: 'wall' },
      { x: 800, y: 410, w: 40, h: 210, type: 'wall' },
      { x: 960, y: 290, w: 50, h: 140, type: 'crate' }
    ],
    movingBarriers: [
      { x: 350, y: 280, w: 24, h: 110, minY: 160, maxY: 450, speed: 95, dir: 1 }
    ],
    electricTraps: [
      { x: 690, y: 160, w: 70, h: 70, active: true, timer: 0 }
    ],
    doors: [
      { x: 1140, y: 300, w: 36, h: 120, locked: true, id: 'exit-1' }
    ],
    accessCards: [
      { x: 420, y: 360, label: 'KEYCARD-A', collected: false }
    ],
    terminals: [
      { x: 640, y: 360, label: 'DOOR OVERRIDE NODE', unlocks: 'exit-1', hacked: false }
    ],
    cameras: [
      { x: 320, y: 70, angle: 0.9, sweep: 0.65, speed: 1.1, range: 210 },
      { x: 760, y: 650, angle: -1.8, sweep: 0.7, speed: 1.3, range: 220 }
    ],
    turrets: [
      { x: 560, y: 110, range: 260, fireRate: 1.4 },
      { x: 560, y: 610, range: 260, fireRate: 1.4 }
    ],
    enemies: [
      { x: 400, y: 160, type: 'patrol' },
      { x: 400, y: 560, type: 'patrol' },
      { x: 900, y: 200, type: 'drone' },
      { x: 900, y: 520, type: 'drone' }
    ],
    energyCells: [
      { x: 170, y: 120 },
      { x: 170, y: 600 },
      { x: 570, y: 360 },
      { x: 890, y: 360 }
    ],
    waves: [
      { trigger: 'alert', enemies: [{ x: 1050, y: 120, type: 'drone' }, { x: 1050, y: 600, type: 'drone' }] }
    ]
  },
  {
    id: 2,
    name: 'SECTOR B // ROBOTICS & WEAPONS BAY',
    width: 1200,
    height: 720,
    playerStart: { x: 80, y: 620 },
    objectives: [
      'Hack both Security Nodes (A & B) to unseal the Blast Door',
      'Survive automated defence turrets & patrol waves',
      'Proceed to the Central Control Room'
    ],
    obstacles: [
      { x: 200, y: 180, w: 40, h: 360, type: 'wall' },
      { x: 420, y: 80, w: 40, h: 240, type: 'wall' },
      { x: 420, y: 420, w: 40, h: 220, type: 'wall' },
      { x: 640, y: 260, w: 160, h: 40, type: 'crate' },
      { x: 640, y: 420, w: 160, h: 40, type: 'crate' },
      { x: 900, y: 140, w: 40, h: 180, type: 'wall' },
      { x: 900, y: 400, w: 40, h: 180, type: 'wall' }
    ],
    movingBarriers: [
      { x: 560, y: 200, w: 24, h: 100, minY: 120, maxY: 480, speed: 125, dir: 1 }
    ],
    electricTraps: [
      { x: 300, y: 260, w: 65, h: 65, active: true, timer: 0 },
      { x: 800, y: 340, w: 65, h: 65, active: false, timer: 1.1 }
    ],
    doors: [
      { x: 1140, y: 300, w: 36, h: 120, locked: true, id: 'exit-2', requiredNodes: 2 }
    ],
    terminals: [
      { x: 310, y: 130, label: 'SECURITY NODE A', unlocks: 'exit-2', hacked: false },
      { x: 720, y: 580, label: 'SECURITY NODE B', unlocks: 'exit-2', hacked: false }
    ],
    cameras: [
      { x: 250, y: 360, angle: 0, sweep: 0.9, speed: 1.4, range: 230 },
      { x: 620, y: 80, angle: 1.57, sweep: 0.8, speed: 1.2, range: 230 },
      { x: 1020, y: 640, angle: -2.2, sweep: 0.7, speed: 1.5, range: 220 }
    ],
    turrets: [
      { x: 520, y: 140, range: 280, fireRate: 1.15 },
      { x: 520, y: 580, range: 280, fireRate: 1.15 },
      { x: 1040, y: 160, range: 270, fireRate: 1.2 }
    ],
    enemies: [
      { x: 320, y: 480, type: 'patrol' },
      { x: 560, y: 360, type: 'heavy' },
      { x: 820, y: 180, type: 'drone' },
      { x: 820, y: 540, type: 'drone' },
      { x: 1030, y: 360, type: 'patrol' }
    ],
    energyCells: [
      { x: 130, y: 130 },
      { x: 320, y: 360 },
      { x: 720, y: 140 },
      { x: 720, y: 340 },
      { x: 1040, y: 560 }
    ],
    waves: [
      { trigger: 'alert', enemies: [{ x: 1080, y: 100, type: 'drone' }, { x: 1080, y: 620, type: 'heavy' }] }
    ]
  },
  {
    id: 3,
    name: 'SECTOR C // CENTRAL CONTROL ROOM',
    isControlRoom: true,
    width: 1200,
    height: 720,
    playerStart: { x: 90, y: 360 },
    objectives: [
      'Destroy the Boss Robot: AEGIS-OMEGA',
      'Hack the Master Defence Shutdown Terminal (E)',
      'Complete Facility Defence Shutdown'
    ],
    obstacles: [
      { x: 260, y: 160, w: 50, h: 120, type: 'crate' },
      { x: 260, y: 440, w: 50, h: 120, type: 'crate' },
      { x: 560, y: 120, w: 80, h: 40, type: 'crate' },
      { x: 560, y: 560, w: 80, h: 40, type: 'crate' },
      { x: 860, y: 180, w: 50, h: 100, type: 'crate' },
      { x: 860, y: 440, w: 50, h: 100, type: 'crate' }
    ],
    doors: [],
    terminals: [
      { x: 1090, y: 360, label: 'MASTER DEFENCE SHUTDOWN', unlocks: 'victory', hacked: false, requiresBossDead: true }
    ],
    cameras: [
      { x: 400, y: 60, angle: 1.57, sweep: 0.75, speed: 1.4, range: 210 },
      { x: 400, y: 660, angle: -1.57, sweep: 0.75, speed: 1.4, range: 210 }
    ],
    turrets: [
      { x: 1080, y: 100, range: 300, fireRate: 1.3 },
      { x: 1080, y: 620, range: 300, fireRate: 1.3 }
    ],
    enemies: [
      { x: 480, y: 240, type: 'drone' },
      { x: 480, y: 480, type: 'drone' }
    ],
    boss: {
      x: 780,
      y: 360,
      hp: 550,
      maxHp: 550
    },
    energyCells: [
      { x: 180, y: 120 },
      { x: 180, y: 600 },
      { x: 600, y: 360 },
      { x: 960, y: 140 },
      { x: 960, y: 580 }
    ],
    waves: [
      { trigger: 'bossHalf', enemies: [{ x: 1100, y: 200, type: 'drone' }, { x: 1100, y: 520, type: 'heavy' }] }
    ]
  }
];
