const GAME_CONFIG = {
    canvasWidth: 520,
    canvasHeight: 740,
    roadLeft: 60,
    roadRight: 460,
    roadWidth: 400,
    laneCount: 4,
    laneCenters: [110, 210, 310, 410],
    playerWidth: 48,
    playerHeight: 85,
    playerMinX: 68,
    playerMaxX: 404,
    playerMinY: 180,
    playerMaxY: 625,
    playerStartY: 580,
    fixedTickMs: 1000 / 60,
    nearMissMargin: 28,
    comboDurationSec: 3.6
};

const CARS = [
    {
        id: "apex-gtr",
        name: "APEX GT-R",
        tagline: "Precision Balanced Twin-Turbo",
        cost: 0,
        primaryColor: "#ff2d3b",
        secondaryColor: "#1a1f29",
        stripeColor: "#ffffff",
        glowColor: "#ff4d5a",
        speedBonus: 1.0,
        handling: 1.0,
        nitroCapacity: 100,
        nitroRegen: 6.5,
        startingShield: 0,
        stats: { speed: 82, handling: 84, nitro: 80, armor: 55 }
    },
    {
        id: "neon-viper",
        name: "NEON VIPER",
        tagline: "Razor Cornering & Rapid Nitro",
        cost: 0,
        primaryColor: "#00e5ff",
        secondaryColor: "#0c1824",
        stripeColor: "#a5f3fc",
        glowColor: "#22d3ee",
        speedBonus: 0.96,
        handling: 1.24,
        nitroCapacity: 115,
        nitroRegen: 9.5,
        startingShield: 0,
        stats: { speed: 78, handling: 96, nitro: 95, armor: 50 }
    },
    {
        id: "phantom-v12",
        name: "PHANTOM V12",
        tagline: "Hyper-Velocity Straight-Line Beast",
        cost: 600,
        primaryColor: "#f59e0b",
        secondaryColor: "#141418",
        stripeColor: "#fde68a",
        glowColor: "#fbbf24",
        speedBonus: 1.15,
        handling: 0.98,
        nitroCapacity: 130,
        nitroRegen: 7.5,
        startingShield: 0,
        stats: { speed: 98, handling: 79, nitro: 90, armor: 60 }
    },
    {
        id: "titan-enforcer",
        name: "TITAN PRO-X",
        tagline: "Armored Interceptor (+1 Start Shield)",
        cost: 1400,
        primaryColor: "#a855f7",
        secondaryColor: "#1e1b2e",
        stripeColor: "#f97316",
        glowColor: "#c084fc",
        speedBonus: 1.06,
        handling: 1.04,
        nitroCapacity: 110,
        nitroRegen: 8.0,
        startingShield: 1,
        stats: { speed: 88, handling: 85, nitro: 82, armor: 98 }
    }
];

const BIOMES = [
    {
        id: "dynamic",
        name: "CHAMPIONSHIP",
        subtitle: "Dynamic Biomes Every 1 KM",
        creditMultiplier: 1.15,
        grip: 1.0,
        darkness: 0,
        rain: false
    },
    {
        id: "sunset",
        name: "SUNSET COAST",
        subtitle: "Golden Horizon & Pine Cliffs",
        grassTop: "#1f5f3b",
        grassBottom: "#14422a",
        shoulderColor: "#423a35",
        asphaltTop: "#2b2f38",
        asphaltBottom: "#22252d",
        curbA: "#ff4757",
        curbB: "#f1f5f9",
        laneLine: "#fde68a",
        edgeLine: "#f8fafc",
        ambientTint: "rgba(255, 115, 45, 0.08)",
        creditMultiplier: 1.0,
        grip: 1.0,
        darkness: 0.08,
        rain: false,
        propType: "pine"
    },
    {
        id: "neon",
        name: "NEON METRO",
        subtitle: "Midnight Cyber City & Headlights",
        grassTop: "#0a1020",
        grassBottom: "#0f172a",
        shoulderColor: "#172033",
        asphaltTop: "#141824",
        asphaltBottom: "#0d1018",
        curbA: "#06b6d4",
        curbB: "#ec4899",
        laneLine: "#38bdf8",
        edgeLine: "#22d3ee",
        ambientTint: "rgba(14, 165, 233, 0.06)",
        creditMultiplier: 1.2,
        grip: 1.0,
        darkness: 0.58,
        rain: false,
        propType: "neon"
    },
    {
        id: "storm",
        name: "STORM CANYON",
        subtitle: "Wet Asphalt, Rain & +35% Credits",
        grassTop: "#272320",
        grassBottom: "#1c1917",
        shoulderColor: "#332c27",
        asphaltTop: "#1f2630",
        asphaltBottom: "#171d26",
        curbA: "#f59e0b",
        curbB: "#334155",
        laneLine: "#cbd5e1",
        edgeLine: "#e2e8f0",
        ambientTint: "rgba(56, 189, 248, 0.08)",
        creditMultiplier: 1.35,
        grip: 0.84,
        darkness: 0.34,
        rain: true,
        propType: "rock"
    },
    {
        id: "circuit",
        name: "APEX CIRCUIT",
        subtitle: "Pro Track Curbs & Grandstands",
        grassTop: "#166534",
        grassBottom: "#14532d",
        shoulderColor: "#374151",
        asphaltTop: "#27272a",
        asphaltBottom: "#18181b",
        curbA: "#ef4444",
        curbB: "#ffffff",
        laneLine: "#f8fafc",
        edgeLine: "#ffffff",
        ambientTint: "rgba(255, 255, 255, 0.03)",
        creditMultiplier: 1.25,
        grip: 1.06,
        darkness: 0,
        rain: false,
        propType: "grandstand"
    }
];

const DIFFICULTIES = {
    easy: {
        label: "Cruiser",
        baseSpeed: 5.0,
        maxSpeedBonus: 4.5,
        baseSpawnInterval: 88,
        minSpawnInterval: 44,
        laneChangerChance: 0.12,
        creditMultiplier: 0.9
    },
    medium: {
        label: "Pro",
        baseSpeed: 6.2,
        maxSpeedBonus: 5.8,
        baseSpawnInterval: 70,
        minSpawnInterval: 34,
        laneChangerChance: 0.24,
        creditMultiplier: 1.0
    },
    hard: {
        label: "Extreme",
        baseSpeed: 7.5,
        maxSpeedBonus: 7.2,
        baseSpawnInterval: 54,
        minSpawnInterval: 26,
        laneChangerChance: 0.36,
        creditMultiplier: 1.4
    }
};

const TRAFFIC_ARCHETYPES = [
    {
        type: "sedan",
        width: 48,
        height: 85,
        speedFactor: 0.55,
        colors: ["#3b82f6", "#64748b", "#10b981", "#e2e8f0", "#6366f1"],
        weight: 42
    },
    {
        type: "sports",
        width: 46,
        height: 82,
        speedFactor: 0.72,
        colors: ["#facc15", "#f97316", "#ec4899", "#22d3ee"],
        weight: 26
    },
    {
        type: "truck",
        width: 56,
        height: 132,
        speedFactor: 0.40,
        colors: ["#cbd5e1", "#94a3b8", "#b91c1c", "#1d4ed8"],
        weight: 18
    },
    {
        type: "interceptor",
        width: 48,
        height: 86,
        speedFactor: 0.86,
        colors: ["#1e293b"],
        weight: 14
    }
];

const POWERUP_TYPES = {
    nitro: {
        id: "nitro",
        label: "NITRO +45%",
        color: "#06b6d4",
        glow: "#22d3ee",
        symbol: "N2O"
    },
    shield: {
        id: "shield",
        label: "SHIELD ACTIVE",
        color: "#22c55e",
        glow: "#4ade80",
        symbol: "SHD"
    },
    double: {
        id: "double",
        label: "2X OVERDRIVE",
        color: "#f59e0b",
        glow: "#fbbf24",
        symbol: "2X"
    },
    slowmo: {
        id: "slowmo",
        label: "TIME WARP",
        color: "#a855f7",
        glow: "#c084fc",
        symbol: "SLO"
    }
};
