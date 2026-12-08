const game = {
    playerX: 186,
    playerY: GAME_CONFIG.playerStartY,
    vx: 0,
    vy: 0,
    leanAngle: 0,
    braking: false,

    roadOffset: 0,
    score: 0,
    displayScore: 0,
    bonusScore: 0,
    distanceKm: 0,
    creditsEarned: 0,

    speed: 6,
    maxSpeedReached: 0,
    baseSpeed: 6,
    baseSpawnInterval: 70,

    nitro: 100,
    maxNitro: 100,
    nitroActive: false,
    shields: 0,
    invulnTimer: 0,
    doubleScoreTimer: 0,
    slowMoTimer: 0,

    combo: 1,
    maxCombo: 1,
    comboTimer: 0,
    nearMisses: 0,

    running: false,
    paused: false,
    countdownSec: 0,

    enemies: [],
    pickups: [],
    spawnCounter: 0,
    pickupCounter: 0,

    difficulty: "medium",
    playerName: "Racer",
    car: CARS[0],
    selectedBiomeId: "dynamic",
    activeBiome: BIOMES[1],
    lastStageIndex: 0
};

let animationId = null;
let lastFrameTime = 0;
let tickAccumulator = 0;
let countdownTimerId = null;
let raceEngine = createFallbackRaceEngine();

const keys = {
    left: false,
    right: false,
    up: false,
    down: false,
    nitro: false
};

const touchControls = {
    left: false,
    right: false,
    down: false,
    nitro: false
};

function setTouchControl(name, active) {
    if (Object.prototype.hasOwnProperty.call(touchControls, name)) {
        touchControls[name] = Boolean(active);
    }
}

function getBiomeById(id) {
    return BIOMES.find(function(b) { return b.id === id; }) || BIOMES[1];
}

function resolveActiveBiome() {
    if (game.selectedBiomeId !== "dynamic") {
        return getBiomeById(game.selectedBiomeId);
    }
    const cycleBiomes = BIOMES.filter(function(b) { return b.id !== "dynamic"; });
    const stageIdx = Math.floor(game.distanceKm / 1.0) % cycleBiomes.length;
    if (stageIdx !== game.lastStageIndex && game.distanceKm > 0.1) {
        game.lastStageIndex = stageIdx;
        const nextBiome = cycleBiomes[stageIdx];
        vfx.addPopup(
            GAME_CONFIG.canvasWidth / 2,
            180,
            `ZONE: ${nextBiome.name}`,
            "#38bdf8",
            1.25
        );
        racingAudio.pickup();
    }
    return cycleBiomes[stageIdx];
}

function pickWeightedArchetype() {
    const totalWeight = TRAFFIC_ARCHETYPES.reduce(function(sum, item) {
        return sum + item.weight;
    }, 0);
    let roll = Math.random() * totalWeight;
    for (let i = 0; i < TRAFFIC_ARCHETYPES.length; i += 1) {
        roll -= TRAFFIC_ARCHETYPES[i].weight;
        if (roll <= 0) {
            return TRAFFIC_ARCHETYPES[i];
        }
    }
    return TRAFFIC_ARCHETYPES[0];
}

function isLaneClearNearTop(laneIndex, minClearY) {
    const targetCenter = GAME_CONFIG.laneCenters[laneIndex];
    for (let i = 0; i < game.enemies.length; i += 1) {
        const e = game.enemies[i];
        const eCenter = e.x + e.width / 2;
        if (Math.abs(eCenter - targetCenter) < 62 && e.y < minClearY) {
            return false;
        }
    }
    return true;
}

function createEnemy() {
    // Find lanes clear near top and ensure at least 1 lane remains open across the top band
    const candidateLanes = [];
    let blockedNearTopCount = 0;

    for (let lane = 0; lane < GAME_CONFIG.laneCount; lane += 1) {
        const clear = isLaneClearNearTop(lane, 145);
        if (!clear) {
            blockedNearTopCount += 1;
        } else {
            candidateLanes.push(lane);
        }
    }

    // Always preserve at least 1 open escape corridor
    if (candidateLanes.length <= 1 || blockedNearTopCount >= GAME_CONFIG.laneCount - 1) {
        return;
    }

    const chosenLane = candidateLanes[Math.floor(Math.random() * candidateLanes.length)];
    const arch = pickWeightedArchetype();
    const diff = DIFFICULTIES[game.difficulty] || DIFFICULTIES.medium;
    const laneCenter = GAME_CONFIG.laneCenters[chosenLane];
    const color = arch.colors[Math.floor(Math.random() * arch.colors.length)];

    const willChangeLane = arch.type !== "truck" && Math.random() < diff.laneChangerChance;
    let targetLane = null;
    if (willChangeLane) {
        const offsets = chosenLane === 0 ? [1] : (chosenLane === 3 ? [-1] : [-1, 1]);
        targetLane = chosenLane + offsets[Math.floor(Math.random() * offsets.length)];
    }

    game.enemies.push({
        type: arch.type,
        lane: chosenLane,
        targetLane: targetLane,
        laneChangeSignalTimer: targetLane !== null ? 0.55 + Math.random() * 0.5 : 0,
        laneChanging: false,
        x: laneCenter - arch.width / 2,
        y: -arch.height - 30,
        width: arch.width,
        height: arch.height,
        speedFactor: arch.speedFactor + (Math.random() * 0.08 - 0.04),
        color: color,
        braking: false,
        nearMissed: false
    });
}

function spawnPickup() {
    const lane = Math.floor(Math.random() * GAME_CONFIG.laneCount);
    if (!isLaneClearNearTop(lane, 95)) {
        return;
    }
    const cx = GAME_CONFIG.laneCenters[lane];
    const roll = Math.random();

    if (roll < 0.60) {
        // Spawn a trail of 3 turbo coins
        for (let i = 0; i < 3; i += 1) {
            game.pickups.push({
                kind: "coin",
                x: cx,
                y: -40 - i * 48,
                radius: 14
            });
        }
    } else {
        const powerKeys = ["nitro", "shield", "double", "slowmo"];
        const kind = powerKeys[Math.floor(Math.random() * powerKeys.length)];
        game.pickups.push({
            kind: kind,
            x: cx,
            y: -45,
            radius: 17
        });
    }
}

function checkCollision(enemy) {
    // Use C WebAssembly engine with a tight, fair pro-arcade inset hitbox
    const padX = 5;
    const padY = 6;
    return raceEngine.collides(
        game.playerX,
        game.playerY,
        enemy.x + padX,
        enemy.y + padY,
        Math.max(12, enemy.width - padX * 2),
        Math.max(16, enemy.height - padY * 2)
    );
}

function handleNearMiss(enemy) {
    if (enemy.nearMissed) return;

    const px1 = game.playerX;
    const px2 = game.playerX + GAME_CONFIG.playerWidth;
    const py1 = game.playerY;
    const py2 = game.playerY + GAME_CONFIG.playerHeight;

    const ex1 = enemy.x;
    const ex2 = enemy.x + enemy.width;
    const ey1 = enemy.y;
    const ey2 = enemy.y + enemy.height;

    const verticalOverlap = py1 < ey2 + 6 && py2 > ey1 - 6;
    if (!verticalOverlap) return;

    const horizGap = Math.max(ex1 - px2, px1 - ex2);
    if (horizGap >= 0 && horizGap <= GAME_CONFIG.nearMissMargin) {
        enemy.nearMissed = true;
        game.nearMisses += 1;
        game.combo = Math.min(12, game.combo + 1);
        game.maxCombo = Math.max(game.maxCombo, game.combo);
        game.comboTimer = GAME_CONFIG.comboDurationSec;

        const scoreMult = game.doubleScoreTimer > 0 ? 2 : 1;
        const pts = 120 * game.combo * scoreMult;
        game.bonusScore += pts;
        game.creditsEarned += 5 + game.combo * 2;
        game.nitro = Math.min(game.maxNitro, game.nitro + 18);

        const sparkX = px1 > ex2 ? px1 : px2;
        vfx.spawnSparks(sparkX, game.playerY + 35, "#38bdf8", 10);
        vfx.addPopup(
            game.playerX + GAME_CONFIG.playerWidth / 2,
            game.playerY - 12,
            `NEAR MISS +${pts}`,
            "#38bdf8",
            1.05
        );
        racingAudio.nearMiss(game.combo);
    }
}

function applyPickup(item) {
    if (item.kind === "coin") {
        const mult = game.doubleScoreTimer > 0 ? 2 : 1;
        game.creditsEarned += 10 * mult;
        game.bonusScore += 50 * mult;
        vfx.spawnSparks(item.x, item.y, "#fbbf24", 8);
        vfx.addPopup(item.x, item.y, `+${10 * mult} CR`, "#fbbf24", 0.95);
        racingAudio.coin();
        return;
    }

    const def = POWERUP_TYPES[item.kind];
    if (item.kind === "nitro") {
        game.nitro = Math.min(game.maxNitro, game.nitro + game.maxNitro * 0.45);
    } else if (item.kind === "shield") {
        game.shields = Math.min(3, game.shields + 1);
    } else if (item.kind === "double") {
        game.doubleScoreTimer = 8.0;
    } else if (item.kind === "slowmo") {
        game.slowMoTimer = 6.0;
    }

    vfx.spawnSparks(item.x, item.y, def.glow, 16);
    vfx.addPopup(item.x, item.y, def.label, def.glow, 1.1);
    racingAudio.pickup();
}

function triggerShieldSave(hitEnemy) {
    game.shields -= 1;
    game.invulnTimer = 1.65;
    vfx.triggerShake(9, 0.28);
    vfx.triggerFlash("#4ade80", 0.35);
    vfx.addShockwave(
        game.playerX + GAME_CONFIG.playerWidth / 2,
        game.playerY + GAME_CONFIG.playerHeight / 2,
        "#4ade80",
        210
    );
    vfx.addPopup(
        game.playerX + GAME_CONFIG.playerWidth / 2,
        game.playerY - 18,
        "SHIELD EMP BLAST!",
        "#4ade80",
        1.2
    );
    racingAudio.shieldHit();

    // Blast hit enemy and nearby traffic clear
    const px = game.playerX + GAME_CONFIG.playerWidth / 2;
    const py = game.playerY + GAME_CONFIG.playerHeight / 2;
    game.enemies = game.enemies.filter(function(enemy) {
        if (enemy === hitEnemy) {
            vfx.spawnSparks(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, "#4ade80", 20);
            return false;
        }
        const dx = (enemy.x + enemy.width / 2) - px;
        const dy = (enemy.y + enemy.height / 2) - py;
        if (Math.hypot(dx, dy) < 175) {
            vfx.spawnSparks(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, "#4ade80", 14);
            return false;
        }
        return true;
    });
}

function updateDifficultyAndSpeed(dtSec) {
    const diff = DIFFICULTIES[game.difficulty] || DIFFICULTIES.medium;
    const levelSpeedBonus = Math.min(diff.maxSpeedBonus, raceEngine.speedLevel() * 0.48);
    let targetSpeed = (diff.baseSpeed + levelSpeedBonus) * game.car.speedBonus;

    const wantNitro = (keys.nitro || touchControls.nitro) && game.nitro > 4;
    if (wantNitro) {
        game.nitroActive = true;
        game.nitro = Math.max(0, game.nitro - 26 * dtSec);
        targetSpeed *= 1.48;
    } else {
        game.nitroActive = false;
        game.nitro = Math.min(game.maxNitro, game.nitro + game.car.nitroRegen * dtSec);
    }

    if (keys.down || touchControls.down) {
        game.braking = true;
        targetSpeed *= 0.64;
    } else {
        game.braking = false;
        if (keys.up) {
            targetSpeed *= 1.12;
        }
    }

    if (game.slowMoTimer > 0) {
        targetSpeed *= 0.78;
    }

    game.speed += (targetSpeed - game.speed) * Math.min(1, dtSec * 6.5);
    game.maxSpeedReached = Math.max(game.maxSpeedReached, Math.round(game.speed * 26));
    racingAudio.setSpeed(game.speed, game.nitroActive, game.slowMoTimer > 0);
}

function updatePlayerPhysics(dtFrames, dtSec) {
    const biome = game.activeBiome;
    const steerLeft = keys.left || touchControls.left;
    const steerRight = keys.right || touchControls.right;

    const accel = 1.45 * game.car.handling * (biome.grip || 1.0);
    if (steerLeft && !steerRight) {
        game.vx -= accel * dtFrames;
    } else if (steerRight && !steerLeft) {
        game.vx += accel * dtFrames;
    } else {
        game.vx *= Math.pow(0.76, dtFrames);
    }

    const maxVx = 8.4 * game.car.handling;
    game.vx = Math.max(-maxVx, Math.min(maxVx, game.vx));

    const prevX = game.playerX;
    const prevY = game.playerY;
    game.playerX += game.vx * dtFrames;

    // Clamp inside road edges with soft bounce
    if (game.playerX < GAME_CONFIG.playerMinX) {
        game.playerX = GAME_CONFIG.playerMinX;
        game.vx = 0;
    } else if (game.playerX > GAME_CONFIG.playerMaxX) {
        game.playerX = GAME_CONFIG.playerMaxX;
        game.vx = 0;
    }

    // Vertical throttle/brake positioning
    const targetVy = (keys.up ? -4.2 : 0) + ((keys.down || touchControls.down) ? 4.2 : 0);
    game.vy += (targetVy - game.vy) * Math.min(1, dtSec * 9);
    game.playerY = Math.max(
        GAME_CONFIG.playerMinY,
        Math.min(GAME_CONFIG.playerMaxY, game.playerY + game.vy * dtFrames)
    );

    // Smooth steering tilt angle
    const targetLean = (game.vx / maxVx) * 0.14;
    game.leanAngle += (targetLean - game.leanAngle) * Math.min(1, dtSec * 14);

    // Skid marks on sharp turns or hard braking
    if (Math.abs(game.vx) > 4.6 || (game.braking && game.speed > 6)) {
        vfx.addSkid(prevX + 6, prevY + 72, game.playerX + 6, game.playerY + 72);
        vfx.addSkid(prevX + 42, prevY + 72, game.playerX + 42, game.playerY + 72);
    }

    // Exhaust particles
    const exY = game.playerY + GAME_CONFIG.playerHeight - 2;
    if (game.nitroActive) {
        vfx.spawnNitroFlame(game.playerX + 14, exY, game.car.glowColor);
        vfx.spawnNitroFlame(game.playerX + 34, exY, game.car.glowColor);
    } else {
        vfx.spawnExhaustSmoke(game.playerX + 14, exY);
    }
}

function updateTraffic(dtFrames, dtSec) {
    const slowMoFactor = game.slowMoTimer > 0 ? 0.52 : 1.0;

    for (let i = 0; i < game.enemies.length; i += 1) {
        const enemy = game.enemies[i];
        let relativeSpeed = (game.speed - enemy.speedFactor * game.baseSpeed * 0.55) * slowMoFactor;
        relativeSpeed = Math.max(1.8 * slowMoFactor, relativeSpeed);

        // Avoid overlapping a slower vehicle directly ahead in the same lane
        enemy.braking = false;
        for (let j = 0; j < game.enemies.length; j += 1) {
            if (i === j) continue;
            const other = game.enemies[j];
            if (Math.abs((enemy.x + enemy.width / 2) - (other.x + other.width / 2)) < 52) {
                if (other.y > enemy.y && other.y - (enemy.y + enemy.height) < 35) {
                    enemy.braking = true;
                    relativeSpeed = Math.max(relativeSpeed, game.speed * 0.55);
                }
            }
        }

        enemy.y += relativeSpeed * dtFrames;

        // Lane change AI with blinker warning
        if (enemy.targetLane !== null && enemy.targetLane !== enemy.lane && enemy.y > 40 && enemy.y < 420) {
            if (enemy.laneChangeSignalTimer > 0) {
                enemy.laneChangeSignalTimer -= dtSec;
            } else {
                const targetX = GAME_CONFIG.laneCenters[enemy.targetLane] - enemy.width / 2;
                const dx = targetX - enemy.x;
                if (Math.abs(dx) <= 2.4 * dtFrames) {
                    enemy.x = targetX;
                    enemy.lane = enemy.targetLane;
                    enemy.targetLane = null;
                } else {
                    enemy.x += Math.sign(dx) * 2.4 * dtFrames;
                }
            }
        }
    }

    game.enemies = game.enemies.filter(function(e) {
        return e.y < GAME_CONFIG.canvasHeight + 160;
    });
}

function updatePickups(dtFrames) {
    const px = game.playerX + GAME_CONFIG.playerWidth / 2;
    const py = game.playerY + GAME_CONFIG.playerHeight / 2;

    for (let i = game.pickups.length - 1; i >= 0; i -= 1) {
        const item = game.pickups[i];
        item.y += game.speed * 0.85 * dtFrames;

        // Slight magnetic pull when player is very close
        const dist = Math.hypot(item.x - px, item.y - py);
        if (dist < 72) {
            item.x += ((px - item.x) / Math.max(1, dist)) * 3.5 * dtFrames;
            item.y += ((py - item.y) / Math.max(1, dist)) * 3.5 * dtFrames;
        }

        if (dist < item.radius + 28) {
            applyPickup(item);
            game.pickups.splice(i, 1);
            continue;
        }

        if (item.y > GAME_CONFIG.canvasHeight + 60) {
            game.pickups.splice(i, 1);
        }
    }
}

function updateGame(timestamp) {
    if (!game.running) return;
    if (game.paused) {
        lastFrameTime = timestamp;
        animationId = requestAnimationFrame(updateGame);
        return;
    }

    if (!lastFrameTime) {
        lastFrameTime = timestamp;
    }
    const dtMs = Math.min(45, Math.max(4, timestamp - lastFrameTime));
    lastFrameTime = timestamp;
    const dtFrames = dtMs / GAME_CONFIG.fixedTickMs;
    const dtSec = dtMs / 1000;

    // Timers
    if (game.invulnTimer > 0) game.invulnTimer = Math.max(0, game.invulnTimer - dtSec);
    if (game.doubleScoreTimer > 0) game.doubleScoreTimer = Math.max(0, game.doubleScoreTimer - dtSec);
    if (game.slowMoTimer > 0) game.slowMoTimer = Math.max(0, game.slowMoTimer - dtSec);
    if (game.combo > 1) {
        game.comboTimer -= dtSec;
        if (game.comboTimer <= 0) {
            game.combo = 1;
            game.comboTimer = 0;
        }
    }

    // Active biome & dynamic zone updates
    game.activeBiome = resolveActiveBiome();

    // Fixed-step WASM engine progression
    tickAccumulator += dtMs;
    while (tickAccumulator >= GAME_CONFIG.fixedTickMs) {
        tickAccumulator -= GAME_CONFIG.fixedTickMs;
        game.score = raceEngine.tick();
        game.spawnCounter += 1;
        game.pickupCounter += 1;

        const diff = DIFFICULTIES[game.difficulty] || DIFFICULTIES.medium;
        const wasmInterval = raceEngine.spawnInterval(game.baseSpawnInterval);
        const tunedInterval = Math.max(diff.minSpawnInterval, wasmInterval);

        if (game.spawnCounter >= tunedInterval) {
            createEnemy();
            game.spawnCounter = 0;
        }

        if (game.pickupCounter >= 125) {
            spawnPickup();
            game.pickupCounter = 0;
        }
    }

    updateDifficultyAndSpeed(dtSec);
    updatePlayerPhysics(dtFrames, dtSec);

    game.roadOffset = (game.roadOffset + game.speed * dtFrames) % 200;
    game.distanceKm += (game.speed * dtFrames) * 0.00042;

    const baseScore = Math.floor(game.score / 8) * (game.doubleScoreTimer > 0 ? 2 : 1) * (game.nitroActive ? 1.5 : 1);
    game.displayScore = Math.floor(baseScore + game.bonusScore);

    updateTraffic(dtFrames, dtSec);
    updatePickups(dtFrames);
    vfx.update(dtFrames, game.speed, game.activeBiome.rain);

    // Collisions & Near-Miss Checks
    for (let i = 0; i < game.enemies.length; i += 1) {
        const enemy = game.enemies[i];
        if (game.invulnTimer <= 0 && checkCollision(enemy)) {
            if (game.shields > 0) {
                triggerShieldSave(enemy);
                break;
            } else {
                vfx.spawnExplosion(
                    game.playerX + GAME_CONFIG.playerWidth / 2,
                    game.playerY + GAME_CONFIG.playerHeight / 2
                );
                renderGame(game);
                endGame();
                return;
            }
        } else {
            handleNearMiss(enemy);
        }
    }

    renderGame(game);
    animationId = requestAnimationFrame(updateGame);
}

function togglePause() {
    if (!game.running || game.countdownSec > 0) return;
    game.paused = !game.paused;
    if (game.paused) {
        racingAudio.stop();
    } else {
        racingAudio.start();
        lastFrameTime = performance.now();
    }
    window.dispatchEvent(new CustomEvent("speedrush:pausechange", {
        detail: { paused: game.paused }
    }));
}

function startRacing() {
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.down = false;
    keys.nitro = false;
    touchControls.left = false;
    touchControls.right = false;
    touchControls.down = false;
    touchControls.nitro = false;

    const diff = DIFFICULTIES[game.difficulty] || DIFFICULTIES.medium;
    const profile = getProfile();
    game.car = CARS.find(function(c) { return c.id === profile.selectedCar; }) || CARS[0];
    game.selectedBiomeId = profile.selectedBiome || "dynamic";
    game.lastStageIndex = 0;
    game.activeBiome = game.selectedBiomeId === "dynamic" ? BIOMES[1] : getBiomeById(game.selectedBiomeId);

    game.playerX = 186;
    game.playerY = GAME_CONFIG.playerStartY;
    game.vx = 0;
    game.vy = 0;
    game.leanAngle = 0;
    game.braking = false;

    game.roadOffset = 0;
    game.score = 0;
    game.displayScore = 0;
    game.bonusScore = 0;
    game.distanceKm = 0;
    game.creditsEarned = 0;

    game.baseSpeed = diff.baseSpeed;
    game.baseSpawnInterval = diff.baseSpawnInterval;
    game.speed = diff.baseSpeed * game.car.speedBonus;
    game.maxSpeedReached = Math.round(game.speed * 26);

    game.maxNitro = game.car.nitroCapacity;
    game.nitro = game.car.nitroCapacity * 0.65;
    game.nitroActive = false;
    game.shields = game.car.startingShield;
    game.invulnTimer = 0;
    game.doubleScoreTimer = 0;
    game.slowMoTimer = 0;

    game.combo = 1;
    game.maxCombo = 1;
    game.comboTimer = 0;
    game.nearMisses = 0;

    game.enemies = [];
    game.pickups = [];
    game.spawnCounter = 0;
    game.pickupCounter = 0;
    game.paused = false;

    raceEngine.reset();
    vfx.reset();

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
    if (countdownTimerId !== null) {
        clearInterval(countdownTimerId);
        countdownTimerId = null;
    }

    document.getElementById("gameOverScreen").classList.add("hidden");
    document.getElementById("pauseOverlay").classList.add("hidden");

    // Render initial starting grid frame and run 3-2-1-GO countdown
    renderGame(game);
    game.running = false;
    game.countdownSec = 3;
    window.dispatchEvent(new CustomEvent("speedrush:countdown", { detail: { value: "3" } }));
    racingAudio.countdown(false);

    countdownTimerId = window.setInterval(function() {
        game.countdownSec -= 1;
        if (game.countdownSec > 0) {
            window.dispatchEvent(new CustomEvent("speedrush:countdown", { detail: { value: String(game.countdownSec) } }));
            racingAudio.countdown(false);
        } else if (game.countdownSec === 0) {
            window.dispatchEvent(new CustomEvent("speedrush:countdown", { detail: { value: "GO!" } }));
            racingAudio.countdown(true);

            game.running = true;
            lastFrameTime = performance.now();
            tickAccumulator = 0;
            racingAudio.start();
            racingAudio.setSpeed(game.speed, false, false);
            animationId = requestAnimationFrame(updateGame);
        } else {
            clearInterval(countdownTimerId);
            countdownTimerId = null;
            window.dispatchEvent(new CustomEvent("speedrush:countdown", { detail: { value: "" } }));
        }
    }, 620);
}

function endGame() {
    game.running = false;
    game.paused = false;

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }

    const diff = DIFFICULTIES[game.difficulty] || DIFFICULTIES.medium;
    const distanceBonusCredits = Math.floor(game.distanceKm * 65);
    const totalCredits = Math.round(
        (game.creditsEarned + distanceBonusCredits) *
        diff.creditMultiplier *
        (game.activeBiome.creditMultiplier || 1)
    );
    game.creditsEarned = totalCredits;

    const finalScore = Math.floor(game.displayScore);
    const result = recordRaceScore(game.playerName, finalScore, game.difficulty, {
        carName: game.car.name,
        distanceKm: game.distanceKm,
        creditsEarned: totalCredits,
        nearMisses: game.nearMisses
    });

    racingAudio.crash();
    racingAudio.stop();

    window.dispatchEvent(new CustomEvent("speedrush:gameover", {
        detail: {
            finalScore,
            distanceKm: game.distanceKm,
            nearMisses: game.nearMisses,
            maxCombo: game.maxCombo,
            maxSpeed: game.maxSpeedReached,
            creditsEarned: totalCredits,
            isNewBest: result.isNewBest
        }
    }));
}

function stopRacing() {
    game.running = false;
    game.paused = false;
    game.countdownSec = 0;

    if (countdownTimerId !== null) {
        clearInterval(countdownTimerId);
        countdownTimerId = null;
    }
    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
    racingAudio.stop();
}

document.addEventListener("keydown", function(event) {
    const k = event.key;
    if (k === "ArrowLeft" || k === "a" || k === "A") {
        if (game.running) event.preventDefault();
        keys.left = true;
    } else if (k === "ArrowRight" || k === "d" || k === "D") {
        if (game.running) event.preventDefault();
        keys.right = true;
    } else if (k === "ArrowUp" || k === "w" || k === "W") {
        if (game.running) event.preventDefault();
        keys.up = true;
    } else if (k === "ArrowDown" || k === "s" || k === "S") {
        if (game.running) event.preventDefault();
        keys.down = true;
    } else if (k === " " || k === "Shift") {
        if (game.running) event.preventDefault();
        keys.nitro = true;
    } else if ((k === "p" || k === "P" || k === "Escape") && game.running) {
        event.preventDefault();
        togglePause();
    }
});

document.addEventListener("keyup", function(event) {
    const k = event.key;
    if (k === "ArrowLeft" || k === "a" || k === "A") {
        keys.left = false;
    } else if (k === "ArrowRight" || k === "d" || k === "D") {
        keys.right = false;
    } else if (k === "ArrowUp" || k === "w" || k === "W") {
        keys.up = false;
    } else if (k === "ArrowDown" || k === "s" || k === "S") {
        keys.down = false;
    } else if (k === " " || k === "Shift") {
        keys.nitro = false;
    }
});

window.addEventListener("blur", function() {
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.down = false;
    keys.nitro = false;
    if (game.running && !game.paused) {
        togglePause();
    }
});
