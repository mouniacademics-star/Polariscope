// Five hand-crafted adventure realms for Polaris Quest.
window.LEVELS = [
  {
    id: 1,
    name: "Whispering Meadows",
    difficulty: "Beginner",
    description: "Guided scaffolds, simple glass bridges, and your first polariscope.",
    biome: "meadow",
    width: 1920,
    height: 620,
    skyTop: "#1e3a5f",
    skyBottom: "#7dd3fc",
    hillFar: "#256d5b",
    hillNear: "#1b5446",
    groundTop: "#4ade80",
    groundBody: "#5b3a29",
    ambient: "pollen",
    spawn: { x: 80, y: 430 },
    portal: { x: 1790, y: 310 },
    platforms: [
      { x: 0, y: 500, w: 520, h: 140 },
      { x: 590, y: 455, w: 180, h: 28, type: "bridge" },
      { x: 830, y: 400, w: 170, h: 32 },
      { x: 1050, y: 470, w: 260, h: 160 },
      { x: 1360, y: 420, w: 170, h: 28, type: "bridge" },
      { x: 1660, y: 380, w: 260, h: 240 },
      // Elevated secret ledge
      { x: 240, y: 385, w: 130, h: 24 },
      { x: 960, y: 290, w: 140, h: 24 }
    ],
    plasterStations: [
      { x: 1170, y: 470 }
    ],
    tutorials: [
      { x: 150, y: 430, text: "A / D to move · Space to jump" },
      { x: 680, y: 385, text: "Hold Shift / Right-Click & aim Mouse to solidify bridge" },
      { x: 1170, y: 380, text: "Press F / Left-Click at Lime Station" },
      { x: 1790, y: 225, text: "Enter Portal with the Golden Key" }
    ],
    hazards: [
      { x: 520, y: 590, w: 530, h: 40, type: "spikes" }
    ],
    coins: [
      [190, 455], [270, 345], [310, 345], [430, 455],
      [645, 415], [705, 415], [885, 360], [935, 360],
      [1130, 430], [1180, 430], [1230, 430], [1720, 340]
    ],
    gems: [
      [300, 315],
      [1030, 240]
    ],
    keys: [
      [1030, 245]
    ],
    enemies: [
      { x: 350, y: 470, type: "slime", minX: 250, maxX: 480, speed: 70 },
      { x: 1160, y: 440, type: "slime", minX: 1070, maxX: 1270, speed: 85 }
    ]
  },

  {
    id: 2,
    name: "Amber Canyon",
    difficulty: "Moderate",
    description: "Multiple optical nodes, 2s crumbling planks, and drying lime plaster.",
    biome: "canyon",
    width: 2150,
    height: 640,
    skyTop: "#451a3e",
    skyBottom: "#f59e0b",
    hillFar: "#9a3412",
    hillNear: "#7c2d12",
    groundTop: "#fb923c",
    groundBody: "#5c2416",
    ambient: "dust",
    spawn: { x: 70, y: 430 },
    portal: { x: 2020, y: 240 },
    platforms: [
      { x: 0, y: 500, w: 360, h: 160 },
      { x: 430, y: 440, w: 150, h: 28, type: "unstable" },
      { x: 650, y: 380, w: 160, h: 28, type: "bridge" },
      { x: 880, y: 420, w: 140, h: 28, type: "moving", moveX: 80, speed: 1.6 },
      { x: 960, y: 470, w: 280, h: 180 },
      { x: 1020, y: 330, w: 160, h: 24, type: "bridge" },
      { x: 1320, y: 410, w: 150, h: 28, type: "moving", moveY: 90, speed: 1.8 },
      { x: 1550, y: 360, w: 240, h: 28, type: "bridge" },
      { x: 1870, y: 310, w: 280, h: 340 },
      // High bonus ledge
      { x: 480, y: 270, w: 120, h: 24, type: "unstable" }
    ],
    plasterStations: [
      { x: 240, y: 500 },
      { x: 1140, y: 470 },
      { x: 1960, y: 310 }
    ],
    tutorials: [
      { x: 505, y: 380, text: "Unstable! Crumble in 2.0s" },
      { x: 1095, y: 270, text: "Align Polariscope nodes to solidify bridges" },
      { x: 1140, y: 395, text: "Activate drying Lime Plaster stations" }
    ],
    hazards: [
      { x: 360, y: 590, w: 600, h: 50, type: "spikes" },
      { x: 1060, y: 452, w: 72, h: 18, type: "spikes" },
      { x: 1240, y: 590, w: 630, h: 50, type: "spikes" }
    ],
    coins: [
      [180, 455], [240, 455], [485, 395], [535, 395],
      [710, 335], [1000, 430], [1200, 430], [1065, 290],
      [1115, 290], [1610, 315], [1670, 315], [1730, 315]
    ],
    gems: [
      [540, 225],
      [1680, 275]
    ],
    keys: [
      [1090, 285]
    ],
    enemies: [
      { x: 240, y: 470, type: "slime", minX: 140, maxX: 330, speed: 85 },
      { x: 760, y: 250, type: "bat", minX: 620, maxX: 900, speed: 110, floatY: 22 },
      { x: 1620, y: 330, type: "slime", minX: 1565, maxX: 1755, speed: 95 },
      { x: 1420, y: 230, type: "bat", minX: 1300, maxX: 1560, speed: 120, floatY: 28 }
    ]
  },

  {
    id: 3,
    name: "Frostpeak Spire",
    difficulty: "Challenging",
    description: "Interconnected polariscopes, icy ledges, and 4 complex bridges.",
    biome: "frost",
    width: 2200,
    height: 680,
    skyTop: "#0f172a",
    skyBottom: "#bae6fd",
    hillFar: "#475569",
    hillNear: "#334155",
    groundTop: "#e0f2fe",
    groundBody: "#386890",
    ambient: "snow",
    spawn: { x: 80, y: 470 },
    portal: { x: 2050, y: 180 },
    platforms: [
      { x: 0, y: 540, w: 360, h: 160, type: "ice" },
      { x: 430, y: 480, w: 180, h: 28, type: "bridge" },
      { x: 690, y: 410, w: 170, h: 28, type: "unstable" },
      { x: 930, y: 340, w: 200, h: 28, type: "bridge" },
      { x: 1200, y: 430, w: 150, h: 28, type: "moving", moveX: 110, speed: 1.7 },
      { x: 1450, y: 370, w: 210, h: 28, type: "bridge" },
      { x: 1720, y: 300, w: 150, h: 28, type: "moving", moveY: 75, speed: 1.9 },
      { x: 1930, y: 250, w: 270, h: 440, type: "ice" },
      // Key sanctuary
      { x: 960, y: 215, w: 140, h: 24, type: "bridge" }
    ],
    plasterStations: [
      { x: 250, y: 540 },
      { x: 1030, y: 340 },
      { x: 1555, y: 370 },
      { x: 2000, y: 250 }
    ],
    tutorials: [
      { x: 520, y: 420, text: "Interconnected optical bridges" },
      { x: 1030, y: 150, text: "Tune exact polarization angle" },
      { x: 1555, y: 305, text: "Link all 4 mosaic nodes" }
    ],
    hazards: [
      { x: 360, y: 630, w: 1570, h: 50, type: "spikes" },
      { x: 1525, y: 352, w: 54, h: 18, type: "spikes" }
    ],
    coins: [
      [180, 495], [260, 495], [490, 435], [550, 435],
      [750, 365], [810, 365], [990, 295], [1070, 295],
      [1485, 325], [1615, 325], [1985, 205]
    ],
    gems: [
      [780, 310],
      [1550, 260],
      [1030, 170]
    ],
    keys: [
      [1030, 175]
    ],
    enemies: [
      { x: 500, y: 450, type: "beetle", minX: 440, maxX: 590, speed: 80 },
      { x: 1020, y: 310, type: "beetle", minX: 940, maxX: 1110, speed: 95 },
      { x: 1290, y: 240, type: "bat", minX: 1180, maxX: 1420, speed: 125, floatY: 24 },
      { x: 1620, y: 340, type: "beetle", minX: 1585, maxX: 1645, speed: 60 }
    ]
  },

  {
    id: 4,
    name: "Ember Cavern",
    difficulty: "Intense",
    description: "60s countdown over lava pits with unstable scaffolds and plaster.",
    biome: "ember",
    timeLimit: 60,
    width: 2350,
    height: 660,
    skyTop: "#1a0505",
    skyBottom: "#7f1d1d",
    hillFar: "#450a0a",
    hillNear: "#2d0606",
    groundTop: "#f97316",
    groundBody: "#291815",
    ambient: "ember",
    spawn: { x: 80, y: 450 },
    portal: { x: 2200, y: 290 },
    platforms: [
      { x: 0, y: 520, w: 320, h: 160 },
      { x: 390, y: 465, w: 140, h: 28, type: "moving", moveX: 90, speed: 1.9 },
      { x: 640, y: 410, w: 220, h: 28, type: "bridge" },
      { x: 930, y: 345, w: 150, h: 28, type: "unstable" },
      { x: 1150, y: 455, w: 260, h: 220 },
      { x: 1200, y: 295, w: 150, h: 24, type: "bridge" },
      { x: 1490, y: 410, w: 160, h: 28, type: "moving", moveX: 120, speed: 2.0 },
      { x: 1790, y: 360, w: 210, h: 28, type: "unstable" },
      { x: 2070, y: 360, w: 280, h: 310 }
    ],
    plasterStations: [
      { x: 210, y: 520 },
      { x: 1310, y: 455 },
      { x: 2130, y: 360 }
    ],
    tutorials: [
      { x: 180, y: 430, text: "60s Timer! Move fast across the Ember Cavern" },
      { x: 750, y: 345, text: "Align lens before plaster hardens" },
      { x: 1895, y: 295, text: "Unstable scaffold — keep moving!" }
    ],
    hazards: [
      { x: 320, y: 605, w: 830, h: 55, type: "lava" },
      { x: 1410, y: 605, w: 660, h: 55, type: "lava" }
    ],
    coins: [
      [180, 475], [240, 475], [700, 365], [770, 365],
      [980, 300], [1030, 300], [1230, 415], [1330, 415],
      [1250, 250], [1300, 250], [1845, 315], [1925, 315]
    ],
    gems: [
      [1005, 240],
      [1275, 225],
      [1895, 250]
    ],
    keys: [
      [1005, 300],
      [1275, 250]
    ],
    enemies: [
      { x: 740, y: 380, type: "wisp", minX: 660, maxX: 840, speed: 105, floatY: 16 },
      { x: 1270, y: 425, type: "wisp", minX: 1170, maxX: 1380, speed: 115, floatY: 14 },
      { x: 1580, y: 260, type: "bat", minX: 1450, maxX: 1750, speed: 130, floatY: 26 },
      { x: 1890, y: 330, type: "wisp", minX: 1810, maxX: 1975, speed: 110, floatY: 14 }
    ]
  },

  {
    id: 5,
    name: "Polaris Citadel",
    difficulty: "Master",
    description: "Final 90s trial: 4 mosaic stations, 2 keys, and disappearing paths.",
    biome: "citadel",
    timeLimit: 90,
    width: 2520,
    height: 680,
    skyTop: "#090422",
    skyBottom: "#312e81",
    hillFar: "#1e1b4b",
    hillNear: "#17143b",
    groundTop: "#a5b4fc",
    groundBody: "#1e293b",
    ambient: "stars",
    spawn: { x: 80, y: 460 },
    portal: { x: 2370, y: 200 },
    platforms: [
      { x: 0, y: 530, w: 300, h: 170 },
      { x: 380, y: 470, w: 150, h: 28, type: "bridge" },
      { x: 610, y: 405, w: 150, h: 28, type: "moving", moveX: 110, speed: 2.0 },
      { x: 890, y: 345, w: 200, h: 28, type: "unstable" },
      { x: 930, y: 215, w: 140, h: 24, type: "bridge" },
      { x: 1170, y: 430, w: 150, h: 28, type: "moving", moveY: 95, speed: 2.1 },
      { x: 1410, y: 380, w: 260, h: 28, type: "bridge" },
      { x: 1750, y: 325, w: 160, h: 28, type: "moving", moveX: 120, speed: 2.1 },
      { x: 2060, y: 270, w: 150, h: 28, type: "bridge" },
      { x: 2260, y: 270, w: 260, h: 420 },
      // Second key spire
      { x: 1475, y: 235, w: 130, h: 24, type: "unstable" }
    ],
    plasterStations: [
      { x: 220, y: 530 },
      { x: 990, y: 345 },
      { x: 1540, y: 380 },
      { x: 2320, y: 270 }
    ],
    tutorials: [
      { x: 160, y: 440, text: "Finale: Activate the Polaris Mosaic Network!" },
      { x: 1540, y: 315, text: "Verify all bridges & collect 2 Golden Keys" },
      { x: 2135, y: 205, text: "Final Stress-Line Lock before the Portal" }
    ],
    hazards: [
      { x: 300, y: 630, w: 1960, h: 50, type: "spikes" },
      { x: 1510, y: 362, w: 60, h: 18, type: "spikes" }
    ],
    coins: [
      [180, 485], [440, 425], [490, 425], [950, 300],
      [1020, 300], [1445, 335], [1625, 335], [2110, 225],
      [2160, 225], [2315, 225]
    ],
    gems: [
      [995, 170],
      [1540, 185],
      [2130, 175]
    ],
    keys: [
      [995, 175],
      [1540, 195]
    ],
    enemies: [
      { x: 455, y: 440, type: "sentinel", minX: 390, maxX: 515, speed: 85 },
      { x: 990, y: 315, type: "sentinel", minX: 905, maxX: 1070, speed: 105 },
      { x: 1280, y: 240, type: "bat", minX: 1140, maxX: 1400, speed: 135, floatY: 28 },
      { x: 1620, y: 350, type: "sentinel", minX: 1580, maxX: 1655, speed: 65 },
      { x: 1890, y: 200, type: "wisp", minX: 1740, maxX: 2020, speed: 125, floatY: 22 }
    ]
  }
];
