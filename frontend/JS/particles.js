const vfx = (function() {
    let particles = [];
    let skidMarks = [];
    let popups = [];
    let shockwaves = [];
    let rainDrops = [];
    let roadsideProps = [];
    let shakeTime = 0;
    let shakeMagnitude = 0;
    let flashAlpha = 0;
    let flashColor = "#ffffff";

    function reset() {
        particles = [];
        skidMarks = [];
        popups = [];
        shockwaves = [];
        rainDrops = [];
        roadsideProps = [];
        shakeTime = 0;
        shakeMagnitude = 0;
        flashAlpha = 0;

        // Pre-populate roadside props along both shoulders
        for (let y = -80; y < GAME_CONFIG.canvasHeight + 80; y += 135) {
            roadsideProps.push({ side: "left", y: y, variant: Math.random() });
            roadsideProps.push({ side: "right", y: y + 65, variant: Math.random() });
        }

        // Pre-populate rain drops pool
        for (let i = 0; i < 95; i += 1) {
            rainDrops.push({
                x: Math.random() * GAME_CONFIG.canvasWidth,
                y: Math.random() * GAME_CONFIG.canvasHeight,
                len: 12 + Math.random() * 14,
                speed: 14 + Math.random() * 8
            });
        }
    }

    function triggerShake(magnitude, durationSec) {
        shakeMagnitude = Math.max(shakeMagnitude, magnitude);
        shakeTime = Math.max(shakeTime, durationSec);
    }

    function triggerFlash(color, alpha) {
        flashColor = color || "#ffffff";
        flashAlpha = Math.max(flashAlpha, alpha || 0.35);
    }

    function addPopup(x, y, text, color, scale) {
        popups.push({
            x,
            y,
            text,
            color: color || "#fbbf24",
            life: 1.0,
            maxLife: 1.0,
            vy: -1.3,
            scale: scale || 1
        });
    }

    function addShockwave(x, y, color, maxRadius) {
        shockwaves.push({
            x,
            y,
            radius: 14,
            maxRadius: maxRadius || 160,
            color: color || "#4ade80",
            life: 1.0
        });
    }

    function addSkid(x1, y1, x2, y2) {
        skidMarks.push({ x1, y1, x2, y2, alpha: 0.42 });
        if (skidMarks.length > 140) {
            skidMarks.shift();
        }
    }

    function spawnNitroFlame(x, y, glowColor) {
        for (let i = 0; i < 2; i += 1) {
            particles.push({
                x: x + (Math.random() - 0.5) * 6,
                y: y + Math.random() * 6,
                vx: (Math.random() - 0.5) * 0.9,
                vy: 4 + Math.random() * 4.5,
                size: 4 + Math.random() * 4,
                color: Math.random() > 0.35 ? "#38bdf8" : (glowColor || "#f97316"),
                life: 0.32 + Math.random() * 0.16,
                maxLife: 0.48,
                type: "glow"
            });
        }
    }

    function spawnExhaustSmoke(x, y) {
        if (Math.random() > 0.38) return;
        particles.push({
            x: x + (Math.random() - 0.5) * 5,
            y,
            vx: (Math.random() - 0.5) * 0.6,
            vy: 2.2 + Math.random() * 1.4,
            size: 3 + Math.random() * 3,
            color: "rgba(203, 213, 225, 0.4)",
            life: 0.35,
            maxLife: 0.35,
            type: "smoke"
        });
    }

    function spawnSparks(x, y, color, count) {
        const total = count || 12;
        for (let i = 0; i < total; i += 1) {
            const angle = Math.random() * Math.PI * 2;
            const spd = 2 + Math.random() * 5.5;
            particles.push({
                x,
                y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                size: 2.2 + Math.random() * 2.5,
                color: color || "#fbbf24",
                life: 0.35 + Math.random() * 0.25,
                maxLife: 0.6,
                type: "glow"
            });
        }
    }

    function spawnExplosion(x, y) {
        triggerShake(12, 0.45);
        triggerFlash("#ff4d3d", 0.42);
        addShockwave(x, y, "#ff6b35", 170);

        for (let i = 0; i < 42; i += 1) {
            const angle = Math.random() * Math.PI * 2;
            const spd = 1.5 + Math.random() * 7.5;
            const palette = ["#ff3b30", "#f97316", "#facc15", "#e2e8f0"];
            particles.push({
                x,
                y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                size: 3 + Math.random() * 6,
                color: palette[Math.floor(Math.random() * palette.length)],
                life: 0.45 + Math.random() * 0.45,
                maxLife: 0.9,
                type: "glow"
            });
        }
    }

    function update(dtFrames, roadSpeed, hasRain) {
        const dtSec = dtFrames / 60;

        if (shakeTime > 0) {
            shakeTime = Math.max(0, shakeTime - dtSec);
            if (shakeTime === 0) shakeMagnitude = 0;
        }
        if (flashAlpha > 0) {
            flashAlpha = Math.max(0, flashAlpha - dtSec * 1.4);
        }

        // Move roadside props with road speed
        for (let i = 0; i < roadsideProps.length; i += 1) {
            const prop = roadsideProps[i];
            prop.y += roadSpeed;
            if (prop.y > GAME_CONFIG.canvasHeight + 90) {
                prop.y -= GAME_CONFIG.canvasHeight + 180;
                prop.variant = Math.random();
            }
        }

        // Scroll & fade skid marks
        for (let i = skidMarks.length - 1; i >= 0; i -= 1) {
            const s = skidMarks[i];
            s.y1 += roadSpeed;
            s.y2 += roadSpeed;
            s.alpha -= dtSec * 0.55;
            if (s.alpha <= 0 || s.y1 > GAME_CONFIG.canvasHeight + 40) {
                skidMarks.splice(i, 1);
            }
        }

        // Update particles
        for (let i = particles.length - 1; i >= 0; i -= 1) {
            const p = particles[i];
            p.x += p.vx * dtFrames;
            p.y += p.vy * dtFrames;
            p.life -= dtSec;
            if (p.life <= 0) {
                particles.splice(i, 1);
            }
        }

        // Update shockwaves
        for (let i = shockwaves.length - 1; i >= 0; i -= 1) {
            const sw = shockwaves[i];
            sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dtSec * 8.5);
            sw.life -= dtSec * 2.2;
            if (sw.life <= 0) {
                shockwaves.splice(i, 1);
            }
        }

        // Update popups
        for (let i = popups.length - 1; i >= 0; i -= 1) {
            const pop = popups[i];
            pop.y += pop.vy * dtFrames;
            pop.life -= dtSec * 1.1;
            if (pop.life <= 0) {
                popups.splice(i, 1);
            }
        }

        // Update rain
        if (hasRain) {
            for (let i = 0; i < rainDrops.length; i += 1) {
                const drop = rainDrops[i];
                drop.x -= 2.2 * dtFrames;
                drop.y += drop.speed * dtFrames;
                if (drop.y > GAME_CONFIG.canvasHeight) {
                    drop.y = -20;
                    drop.x = Math.random() * (GAME_CONFIG.canvasWidth + 60);
                }
            }
        }
    }

    function getShakeOffset() {
        if (shakeTime <= 0 || shakeMagnitude <= 0) {
            return { x: 0, y: 0 };
        }
        const factor = Math.min(1, shakeTime * 3);
        return {
            x: (Math.random() - 0.5) * 2 * shakeMagnitude * factor,
            y: (Math.random() - 0.5) * 2 * shakeMagnitude * factor
        };
    }

    return {
        reset,
        triggerShake,
        triggerFlash,
        addPopup,
        addShockwave,
        addSkid,
        spawnNitroFlame,
        spawnExhaustSmoke,
        spawnSparks,
        spawnExplosion,
        update,
        getShakeOffset,
        getState() {
            return {
                particles,
                skidMarks,
                popups,
                shockwaves,
                rainDrops,
                roadsideProps,
                flashAlpha,
                flashColor
            };
        }
    };
})();
