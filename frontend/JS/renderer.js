const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let canvasConfiguredDpr = 0;

function ensureHiDpiCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvasConfiguredDpr !== dpr) {
        canvas.width = GAME_CONFIG.canvasWidth * dpr;
        canvas.height = GAME_CONFIG.canvasHeight * dpr;
        canvasConfiguredDpr = dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawRoundedRect(targetCtx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    targetCtx.beginPath();
    targetCtx.moveTo(x + radius, y);
    targetCtx.arcTo(x + w, y, x + w, y + h, radius);
    targetCtx.arcTo(x + w, y + h, x, y + h, radius);
    targetCtx.arcTo(x, y + h, x, y, radius);
    targetCtx.arcTo(x, y, x + w, y, radius);
    targetCtx.closePath();
}

function drawRoadsideProp(prop, biome) {
    const x = prop.side === "left" ? 26 : 494;
    const y = prop.y;

    if (biome.propType === "pine") {
        // Pine tree shadow + layered canopy
        ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
        ctx.beginPath();
        ctx.ellipse(x + 4, y + 6, 18, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#14532d";
        ctx.beginPath();
        ctx.arc(x, y, 16 + prop.variant * 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#22c55e";
        ctx.beginPath();
        ctx.arc(x - 2, y - 3, 10 + prop.variant * 2, 0, Math.PI * 2);
        ctx.fill();
    } else if (biome.propType === "neon") {
        // Cyber neon light pylon
        const color = prop.variant > 0.5 ? "#06b6d4" : "#ec4899";
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(x - 6, y - 22, 12, 44);
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = color;
        ctx.fillRect(x - 2, y - 16, 4, 32);
        ctx.restore();
    } else if (biome.propType === "rock") {
        // Canyon boulder
        ctx.fillStyle = "#44403c";
        ctx.beginPath();
        ctx.moveTo(x - 16, y + 10);
        ctx.lineTo(x - 8, y - 12);
        ctx.lineTo(x + 12, y - 8);
        ctx.lineTo(x + 16, y + 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#57534e";
        ctx.fillRect(x - 5, y - 6, 9, 8);
    } else {
        // Circuit grandstand / sponsor barrier
        ctx.fillStyle = "#1f2937";
        ctx.fillRect(x - 16, y - 28, 32, 56);
        ctx.fillStyle = prop.variant > 0.5 ? "#ef4444" : "#38bdf8";
        ctx.fillRect(x - 14, y - 24, 28, 6);
        ctx.fillStyle = "#475569";
        ctx.fillRect(x - 12, y - 12, 24, 34);
    }
}

function drawRoad(roadOffset, biome, props) {
    const W = GAME_CONFIG.canvasWidth;
    const H = GAME_CONFIG.canvasHeight;
    const RLeft = GAME_CONFIG.roadLeft;
    const RRight = GAME_CONFIG.roadRight;
    const RWidth = GAME_CONFIG.roadWidth;

    // Outer shoulder / grass gradient
    const grassGrad = ctx.createLinearGradient(0, 0, 0, H);
    grassGrad.addColorStop(0, biome.grassTop);
    grassGrad.addColorStop(1, biome.grassBottom);
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, 0, W, H);

    // Asphalt base
    const roadGrad = ctx.createLinearGradient(RLeft, 0, RRight, 0);
    roadGrad.addColorStop(0, biome.asphaltBottom);
    roadGrad.addColorStop(0.5, biome.asphaltTop);
    roadGrad.addColorStop(1, biome.asphaltBottom);
    ctx.fillStyle = roadGrad;
    ctx.fillRect(RLeft, 0, RWidth, H);

    // Subtle longitudinal tire-wear grooves in each lane
    ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
    for (let i = 0; i < GAME_CONFIG.laneCenters.length; i += 1) {
        const cx = GAME_CONFIG.laneCenters[i];
        ctx.fillRect(cx - 18, 0, 10, H);
        ctx.fillRect(cx + 8, 0, 10, H);
    }

    // Racing curbs on road edges
    const curbSegment = 40;
    const startY = (roadOffset % (curbSegment * 2)) - curbSegment * 2;
    for (let y = startY; y < H + curbSegment; y += curbSegment) {
        const idx = Math.floor((y - startY) / curbSegment);
        ctx.fillStyle = idx % 2 === 0 ? biome.curbA : biome.curbB;
        ctx.fillRect(RLeft - 7, y, 7, curbSegment);
        ctx.fillRect(RRight, y, 7, curbSegment);
    }

    // Crisp outer edge lines
    ctx.fillStyle = biome.edgeLine;
    ctx.fillRect(RLeft + 4, 0, 3, H);
    ctx.fillRect(RRight - 7, 0, 3, H);

    // Dashed lane dividers (3 dividers for 4 lanes: x = 160, 260, 360)
    const dashPeriod = 100;
    const dashOffset = roadOffset % dashPeriod;
    ctx.fillStyle = biome.laneLine;
    ctx.globalAlpha = 0.72;
    for (let y = -dashPeriod + dashOffset; y < H + dashPeriod; y += dashPeriod) {
        ctx.fillRect(158, y, 4, 48);
        ctx.fillRect(258, y, 4, 48);
        ctx.fillRect(358, y, 4, 48);
    }
    ctx.globalAlpha = 1;

    // Roadside scenery props
    for (let i = 0; i < props.length; i += 1) {
        drawRoadsideProp(props[i], biome);
    }
}

function drawHeadlightBeam(x, y, width, isNight, color) {
    if (!isNight) return;
    ctx.save();
    const cx = x + width / 2;
    const grad = ctx.createLinearGradient(cx, y, cx, y - 220);
    grad.addColorStop(0, color || "rgba(255, 248, 200, 0.34)");
    grad.addColorStop(1, "rgba(255, 248, 200, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 4);
    ctx.lineTo(x - 36, y - 210);
    ctx.lineTo(x + width + 36, y - 210);
    ctx.lineTo(x + width - 6, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawDetailedCar(targetCtx, options) {
    const x = options.x;
    const y = options.y;
    const w = options.width || 48;
    const h = options.height || 85;
    const primary = options.primaryColor || "#ff2d3b";
    const secondary = options.secondaryColor || "#1a1f29";
    const stripe = options.stripeColor || "#ffffff";
    const isPlayer = Boolean(options.isPlayer);
    const isBraking = Boolean(options.isBraking);
    const isNitro = Boolean(options.isNitro);
    const blinkSide = options.blinkSide || 0;
    const blinkPhase = options.blinkPhase || false;
    const isInterceptor = options.type === "interceptor";

    // Ground drop shadow
    targetCtx.fillStyle = "rgba(0, 0, 0, 0.45)";
    drawRoundedRect(targetCtx, x + 4, y + 6, w, h, 12);
    targetCtx.fill();

    // Wheels (tucked into wheel arches)
    targetCtx.fillStyle = "#0b0d12";
    targetCtx.fillRect(x - 3, y + 13, 5, 19);
    targetCtx.fillRect(x + w - 2, y + 13, 5, 19);
    targetCtx.fillRect(x - 3, y + h - 30, 5, 19);
    targetCtx.fillRect(x + w - 2, y + h - 30, 5, 19);

    // Side mirrors
    targetCtx.fillStyle = primary;
    targetCtx.fillRect(x - 4, y + 26, 4, 7);
    targetCtx.fillRect(x + w, y + 26, 4, 7);

    // Main aerodynamic body gradient
    const bodyGrad = targetCtx.createLinearGradient(x, y, x + w, y);
    bodyGrad.addColorStop(0, secondary);
    bodyGrad.addColorStop(0.18, primary);
    bodyGrad.addColorStop(0.5, primary);
    bodyGrad.addColorStop(0.82, primary);
    bodyGrad.addColorStop(1, secondary);
    targetCtx.fillStyle = bodyGrad;
    drawRoundedRect(targetCtx, x, y, w, h, 11);
    targetCtx.fill();

    // Interceptor two-tone roof/doors
    if (isInterceptor) {
        targetCtx.fillStyle = "#f8fafc";
        targetCtx.fillRect(x + 2, y + 24, w - 4, 34);
    } else if (stripe) {
        // Racing center stripe
        targetCtx.fillStyle = stripe;
        targetCtx.globalAlpha = 0.85;
        targetCtx.fillRect(x + w / 2 - 4, y + 3, 3, h - 6);
        targetCtx.fillRect(x + w / 2 + 1, y + 3, 3, h - 6);
        targetCtx.globalAlpha = 1;
    }

    // Hood intake / contour
    targetCtx.fillStyle = "rgba(0, 0, 0, 0.25)";
    drawRoundedRect(targetCtx, x + 11, y + 10, w - 22, 11, 3);
    targetCtx.fill();

    // Cabin / Windshield
    const glassGrad = targetCtx.createLinearGradient(x, y + 24, x, y + 64);
    glassGrad.addColorStop(0, "#bae6fd");
    glassGrad.addColorStop(0.35, "#1e293b");
    glassGrad.addColorStop(1, "#0f172a");
    targetCtx.fillStyle = glassGrad;
    drawRoundedRect(targetCtx, x + 7, y + 25, w - 14, 36, 7);
    targetCtx.fill();

    // Roof panel
    targetCtx.fillStyle = isInterceptor ? "#1e293b" : secondary;
    drawRoundedRect(targetCtx, x + 10, y + 36, w - 20, 17, 4);
    targetCtx.fill();

    // Interceptor flashing lightbar
    if (isInterceptor) {
        const flashRed = Math.floor(Date.now() / 120) % 2 === 0;
        targetCtx.fillStyle = flashRed ? "#ef4444" : "#3b82f6";
        targetCtx.fillRect(x + 11, y + 41, (w - 22) / 2, 5);
        targetCtx.fillStyle = flashRed ? "#3b82f6" : "#ef4444";
        targetCtx.fillRect(x + w / 2, y + 41, (w - 22) / 2, 5);
    }

    // Rear spoiler wing (player & sports cars)
    if (isPlayer || options.type === "sports" || isInterceptor) {
        targetCtx.fillStyle = "#090d16";
        drawRoundedRect(targetCtx, x + 2, y + h - 10, w - 4, 6, 2);
        targetCtx.fill();
    }

    // LED Headlights
    targetCtx.save();
    targetCtx.shadowColor = "#fef08a";
    targetCtx.shadowBlur = isPlayer ? 10 : 5;
    targetCtx.fillStyle = "#fef9c3";
    targetCtx.fillRect(x + 5, y + 2, 10, 4);
    targetCtx.fillRect(x + w - 15, y + 2, 10, 4);
    targetCtx.restore();

    // Tail / Brake Lights
    targetCtx.save();
    targetCtx.shadowColor = "#ef4444";
    targetCtx.shadowBlur = isBraking ? 14 : 5;
    targetCtx.fillStyle = isBraking ? "#ff1e1e" : "#b91c1c";
    targetCtx.fillRect(x + 5, y + h - 4, 11, 3);
    targetCtx.fillRect(x + w - 16, y + h - 4, 11, 3);
    targetCtx.restore();

    // Turn signal blinker for lane-changing traffic
    if (blinkSide !== 0 && blinkPhase) {
        targetCtx.save();
        targetCtx.shadowColor = "#f59e0b";
        targetCtx.shadowBlur = 12;
        targetCtx.fillStyle = "#fbbf24";
        if (blinkSide < 0) {
            targetCtx.fillRect(x + 1, y + 5, 5, 8);
            targetCtx.fillRect(x + 1, y + h - 12, 5, 8);
        } else {
            targetCtx.fillRect(x + w - 6, y + 5, 5, 8);
            targetCtx.fillRect(x + w - 6, y + h - 12, 5, 8);
        }
        targetCtx.restore();
    }

    // Twin exhaust tips glow during Nitro
    if (isPlayer && isNitro) {
        targetCtx.fillStyle = "#38bdf8";
        targetCtx.fillRect(x + 12, y + h - 1, 5, 4);
        targetCtx.fillRect(x + w - 17, y + h - 1, 5, 4);
    }
}

function drawTruck(enemy) {
    const x = enemy.x;
    const y = enemy.y;
    const w = enemy.width;
    const h = enemy.height;

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
    drawRoundedRect(ctx, x + 5, y + 7, w, h, 8);
    ctx.fill();

    // Cab (front top)
    ctx.fillStyle = "#dc2626";
    drawRoundedRect(ctx, x + 3, y, w - 6, 32, 7);
    ctx.fill();

    // Cab windshield
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x + 8, y + 6, w - 16, 12);

    // Trailer cargo box
    const trailerGrad = ctx.createLinearGradient(x, y, x + w, y);
    trailerGrad.addColorStop(0, "#64748b");
    trailerGrad.addColorStop(0.25, enemy.color || "#cbd5e1");
    trailerGrad.addColorStop(0.75, enemy.color || "#cbd5e1");
    trailerGrad.addColorStop(1, "#475569");
    ctx.fillStyle = trailerGrad;
    drawRoundedRect(ctx, x, y + 30, w, h - 30, 5);
    ctx.fill();

    // Trailer roof ribs
    ctx.fillStyle = "rgba(15, 23, 42, 0.14)";
    for (let ry = y + 40; ry < y + h - 10; ry += 16) {
        ctx.fillRect(x + 4, ry, w - 8, 4);
    }

    // Headlights & Brake lights
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(x + 7, y + 1, 9, 4);
    ctx.fillRect(x + w - 16, y + 1, 9, 4);

    ctx.fillStyle = "#ef4444";
    ctx.fillRect(x + 5, y + h - 4, 12, 4);
    ctx.fillRect(x + w - 17, y + h - 4, 12, 4);
}

function drawPickup(item, timeSec) {
    const pulse = 1 + Math.sin(timeSec * 7 + item.x) * 0.09;
    const r = 15 * pulse;

    ctx.save();
    ctx.translate(item.x, item.y);

    if (item.kind === "coin") {
        ctx.shadowColor = "#fbbf24";
        ctx.shadowBlur = 12;
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.arc(0, 0, 11 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(-2, -2, 6 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#92400e";
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("$", 0, 1);
    } else {
        const def = POWERUP_TYPES[item.kind];
        ctx.shadowColor = def.glow;
        ctx.shadowBlur = 16;

        // Hexagonal orb
        ctx.fillStyle = "#0f172a";
        ctx.strokeStyle = def.glow;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < 6; i += 1) {
            const angle = (Math.PI / 3) * i + timeSec * 1.5;
            const px = Math.cos(angle) * r;
            const py = Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(def.symbol, 0, 1);
    }

    ctx.restore();
}

function drawSpeedLines(speedFactor, isNitro) {
    if (speedFactor < 0.55 && !isNitro) return;
    const count = isNitro ? 18 : Math.floor((speedFactor - 0.5) * 18);
    ctx.save();
    ctx.strokeStyle = isNitro ? "rgba(56, 189, 248, 0.38)" : "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = isNitro ? 2.2 : 1.3;
    for (let i = 0; i < count; i += 1) {
        const leftSide = i % 2 === 0;
        const x = leftSide ? (8 + (i * 17) % 44) : (GAME_CONFIG.canvasWidth - 8 - (i * 17) % 44);
        const y = ((Date.now() * 1.1 + i * 97) % (GAME_CONFIG.canvasHeight + 120)) - 60;
        const len = isNitro ? 55 : 32;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + len);
        ctx.stroke();
    }
    ctx.restore();
}

function drawInCanvasHud(gameState) {
    const W = GAME_CONFIG.canvasWidth;
    const H = GAME_CONFIG.canvasHeight;

    // Top telemetry strip
    ctx.save();
    ctx.fillStyle = "rgba(10, 15, 28, 0.78)";
    drawRoundedRect(ctx, 12, 10, W - 24, 52, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Score
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("SCORE", 24, 26);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 20px monospace";
    ctx.fillText(Math.floor(gameState.displayScore).toLocaleString(), 24, 49);

    // Distance & Stage
    ctx.textAlign = "center";
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText(gameState.activeBiome.name, W / 2, 26);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 16px monospace";
    ctx.fillText(`${gameState.distanceKm.toFixed(2)} KM`, W / 2, 48);

    // Credits & Combo
    ctx.textAlign = "right";
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 11px monospace";
    ctx.fillText(`+${gameState.creditsEarned} CR`, W - 24, 26);

    if (gameState.combo > 1) {
        ctx.fillStyle = "#fb7185";
        ctx.font = "bold 16px monospace";
        ctx.fillText(`x${gameState.combo} COMBO`, W - 24, 48);
        // Combo timer bar
        const ratio = Math.max(0, gameState.comboTimer / GAME_CONFIG.comboDurationSec);
        ctx.fillStyle = "rgba(255,255,255,0.15)";
        ctx.fillRect(W - 114, 53, 90, 3);
        ctx.fillStyle = "#fb7185";
        ctx.fillRect(W - 114, 53, 90 * ratio, 3);
    } else {
        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 11px monospace";
        ctx.fillText(`NEAR MISS: ${gameState.nearMisses}`, W - 24, 48);
    }

    // Active Powerup Badges (below top strip)
    let badgeY = 72;
    const activeBadges = [];
    if (gameState.doubleScoreTimer > 0) {
        activeBadges.push({ label: `2X ${gameState.doubleScoreTimer.toFixed(1)}s`, color: "#f59e0b" });
    }
    if (gameState.slowMoTimer > 0) {
        activeBadges.push({ label: `SLO-MO ${gameState.slowMoTimer.toFixed(1)}s`, color: "#a855f7" });
    }
    if (activeBadges.length > 0) {
        let bx = 14;
        for (let i = 0; i < activeBadges.length; i += 1) {
            const b = activeBadges[i];
            ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
            drawRoundedRect(ctx, bx, badgeY, 108, 22, 6);
            ctx.fill();
            ctx.strokeStyle = b.color;
            ctx.stroke();
            ctx.fillStyle = b.color;
            ctx.font = "bold 11px monospace";
            ctx.textAlign = "center";
            ctx.fillText(b.label, bx + 54, badgeY + 15);
            bx += 116;
        }
    }

    // Bottom Left: Nitro & Shield Bar
    ctx.fillStyle = "rgba(10, 15, 28, 0.82)";
    drawRoundedRect(ctx, 12, H - 64, 176, 52, 10);
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.3)";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = gameState.nitroActive ? "#38bdf8" : "#94a3b8";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText(gameState.nitroActive ? "NITRO ENGAGED!" : "NITRO [SPACE]", 22, H - 47);

    // Shield pips on right of nitro label
    for (let s = 0; s < Math.min(3, gameState.shields); s += 1) {
        ctx.fillStyle = "#4ade80";
        ctx.beginPath();
        ctx.arc(174 - s * 14, H - 50, 5, 0, Math.PI * 2);
        ctx.fill();
    }

    const nitroPct = Math.max(0, Math.min(1, gameState.nitro / gameState.maxNitro));
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    drawRoundedRect(ctx, 22, H - 36, 156, 12, 6);
    ctx.fill();

    const nitroGrad = ctx.createLinearGradient(22, 0, 178, 0);
    nitroGrad.addColorStop(0, "#0284c7");
    nitroGrad.addColorStop(1, gameState.nitroActive ? "#f97316" : "#22d3ee");
    ctx.fillStyle = nitroGrad;
    if (nitroPct > 0.01) {
        drawRoundedRect(ctx, 22, H - 36, Math.max(10, 156 * nitroPct), 12, 6);
        ctx.fill();
    }

    // Bottom Right: Digital Speedometer & Gear
    ctx.fillStyle = "rgba(10, 15, 28, 0.82)";
    drawRoundedRect(ctx, W - 156, H - 64, 144, 52, 10);
    ctx.fill();
    ctx.strokeStyle = "rgba(248, 113, 113, 0.3)";
    ctx.stroke();

    const kmh = Math.round(gameState.speed * 26);
    const gear = gameState.nitroActive ? "N2O" : `G${Math.min(6, Math.max(1, Math.floor(kmh / 55) + 1))}`;
    ctx.textAlign = "left";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 24px monospace";
    ctx.fillText(`${kmh}`, W - 144, H - 27);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText("KM/H", W - 92, H - 27);

    ctx.textAlign = "right";
    ctx.fillStyle = gameState.nitroActive ? "#38bdf8" : "#f43f5e";
    ctx.font = "bold 14px monospace";
    ctx.fillText(gear, W - 22, H - 43);

    ctx.restore();
}

function renderGame(gameState) {
    ensureHiDpiCanvas();

    const biome = gameState.activeBiome;
    const vfxState = vfx.getState();
    const shake = vfx.getShakeOffset();
    const timeSec = Date.now() / 1000;
    const isNight = biome.darkness > 0.25;

    ctx.save();
    ctx.translate(shake.x, shake.y);

    // 1. Road, curbs, dashed lines, roadside props
    drawRoad(gameState.roadOffset, biome, vfxState.roadsideProps);

    // 2. Tire skid marks
    for (let i = 0; i < vfxState.skidMarks.length; i += 1) {
        const skid = vfxState.skidMarks[i];
        ctx.strokeStyle = `rgba(15, 15, 20, ${skid.alpha})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(skid.x1, skid.y1);
        ctx.lineTo(skid.x2, skid.y2);
        ctx.stroke();
    }

    // 3. Collectibles & power-ups
    for (let i = 0; i < gameState.pickups.length; i += 1) {
        drawPickup(gameState.pickups[i], timeSec);
    }

    // 4. Darkness / Night overlay tint (before headlight cones)
    if (biome.darkness > 0) {
        ctx.fillStyle = `rgba(5, 8, 20, ${biome.darkness})`;
        ctx.fillRect(0, 0, GAME_CONFIG.canvasWidth, GAME_CONFIG.canvasHeight);
    } else if (biome.ambientTint) {
        ctx.fillStyle = biome.ambientTint;
        ctx.fillRect(0, 0, GAME_CONFIG.canvasWidth, GAME_CONFIG.canvasHeight);
    }

    // 5. Enemy headlights & vehicles
    const blinkPhase = Math.floor(Date.now() / 160) % 2 === 0;
    for (let i = 0; i < gameState.enemies.length; i += 1) {
        const enemy = gameState.enemies[i];
        if (isNight) {
            drawHeadlightBeam(enemy.x, enemy.y, enemy.width, true, "rgba(255, 240, 180, 0.18)");
        }
        if (enemy.type === "truck") {
            drawTruck(enemy);
        } else {
            drawDetailedCar(ctx, {
                x: enemy.x,
                y: enemy.y,
                width: enemy.width,
                height: enemy.height,
                primaryColor: enemy.color,
                secondaryColor: "#0f172a",
                stripeColor: enemy.type === "sports" ? "#ffffff" : null,
                type: enemy.type,
                isBraking: enemy.braking,
                blinkSide: enemy.targetLane !== null && enemy.targetLane !== enemy.lane
                    ? (enemy.targetLane > enemy.lane ? 1 : -1)
                    : 0,
                blinkPhase
            });
        }

        // Incoming fast interceptor / lane danger indicator at top
        if (enemy.y < -15 && enemy.y > -180 && enemy.type === "interceptor") {
            ctx.fillStyle = blinkPhase ? "#ef4444" : "#fbbf24";
            ctx.beginPath();
            const wx = enemy.x + enemy.width / 2;
            ctx.moveTo(wx, 82);
            ctx.lineTo(wx - 10, 68);
            ctx.lineTo(wx + 10, 68);
            ctx.closePath();
            ctx.fill();
        }
    }

    // 6. Player headlight beam & rotated supercar
    const px = gameState.playerX;
    const py = gameState.playerY;
    const pw = GAME_CONFIG.playerWidth;
    const ph = GAME_CONFIG.playerHeight;

    const invulnVisible = gameState.invulnTimer <= 0 || Math.floor(Date.now() / 65) % 2 === 0;
    if (invulnVisible) {
        ctx.save();
        ctx.translate(px + pw / 2, py + ph / 2);
        ctx.rotate(gameState.leanAngle);
        ctx.translate(-(px + pw / 2), -(py + ph / 2));

        drawHeadlightBeam(px, py, pw, isNight, "rgba(224, 242, 254, 0.36)");
        drawDetailedCar(ctx, {
            x: px,
            y: py,
            width: pw,
            height: ph,
            primaryColor: gameState.car.primaryColor,
            secondaryColor: gameState.car.secondaryColor,
            stripeColor: gameState.car.stripeColor,
            isPlayer: true,
            isBraking: gameState.braking,
            isNitro: gameState.nitroActive
        });

        // Shield energy aura
        if (gameState.shields > 0) {
            ctx.save();
            ctx.strokeStyle = "rgba(74, 222, 128, 0.78)";
            ctx.fillStyle = "rgba(74, 222, 128, 0.10)";
            ctx.lineWidth = 2.5;
            ctx.shadowColor = "#4ade80";
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.ellipse(px + pw / 2, py + ph / 2, pw * 0.85, ph * 0.65, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
        ctx.restore();
    }

    // 7. Particles & Shockwaves
    for (let i = 0; i < vfxState.shockwaves.length; i += 1) {
        const sw = vfxState.shockwaves[i];
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.life);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    for (let i = 0; i < vfxState.particles.length; i += 1) {
        const p = vfxState.particles[i];
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (p.type === "glow") {
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 8;
        }
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // 8. Rain & Speed lines
    if (biome.rain) {
        ctx.save();
        ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i < vfxState.rainDrops.length; i += 1) {
            const d = vfxState.rainDrops[i];
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x - 3, d.y + d.len);
        }
        ctx.stroke();
        ctx.restore();
    }

    drawSpeedLines(Math.min(1, (gameState.speed - 5) / 10), gameState.nitroActive);

    // 9. Floating Score/Near-Miss Popups
    for (let i = 0; i < vfxState.popups.length; i += 1) {
        const pop = vfxState.popups[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pop.life * 1.4));
        ctx.font = `900 ${Math.round(14 * pop.scale)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.fillStyle = "#000000";
        ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
    }

    // 10. Screen impact flash
    if (vfxState.flashAlpha > 0) {
        ctx.fillStyle = vfxState.flashColor;
        ctx.globalAlpha = vfxState.flashAlpha;
        ctx.fillRect(0, 0, GAME_CONFIG.canvasWidth, GAME_CONFIG.canvasHeight);
        ctx.globalAlpha = 1;
    }

    ctx.restore();

    // 11. In-Canvas Cockpit HUD (not affected by screen shake)
    drawInCanvasHud(gameState);
}

function renderGaragePreview(targetCanvas, car) {
    if (!targetCanvas || !car) return;
    const pCtx = targetCanvas.getContext("2d");
    const w = targetCanvas.width;
    const h = targetCanvas.height;
    pCtx.clearRect(0, 0, w, h);

    // Subtle showroom spotlight
    const rad = pCtx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w * 0.5);
    rad.addColorStop(0, `${car.glowColor}38`);
    rad.addColorStop(1, "rgba(15, 23, 42, 0)");
    pCtx.fillStyle = rad;
    pCtx.fillRect(0, 0, w, h);

    drawDetailedCar(pCtx, {
        x: (w - 48) / 2,
        y: (h - 85) / 2,
        width: 48,
        height: 85,
        primaryColor: car.primaryColor,
        secondaryColor: car.secondaryColor,
        stripeColor: car.stripeColor,
        isPlayer: true,
        isNitro: true
    });
}
