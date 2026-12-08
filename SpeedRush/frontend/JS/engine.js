function createFallbackRaceEngine() {
    let scoreTicks = 0;

    return {
        reset() {
            scoreTicks = 0;
        },
        tick() {
            scoreTicks += 1;
            return scoreTicks;
        },
        speedLevel() {
            return Math.floor(Math.floor(scoreTicks / 10) / 100);
        },
        spawnInterval(baseInterval) {
            const score = Math.floor(scoreTicks / 10);
            return Math.max(45, baseInterval - Math.floor(score / 100) * 5);
        },
        collides(playerX, playerY, enemyX, enemyY, enemyWidth, enemyHeight) {
            return playerX < enemyX + enemyWidth &&
                playerX + 48 > enemyX &&
                playerY < enemyY + enemyHeight &&
                playerY + 85 > enemyY;
        }
    };
}

let loadedRaceEngine = null;
let raceEngineLoadPromise = null;

function getRequiredEngineExport(exports, name) {
    const engineFunction = exports[name];
    if (typeof engineFunction !== "function") {
        throw new Error(`The WebAssembly engine is missing "${name}".`);
    }
    return engineFunction;
}

async function loadRaceEngine() {
    if (loadedRaceEngine) {
        return loadedRaceEngine;
    }
    if (raceEngineLoadPromise) {
        return raceEngineLoadPromise;
    }

    raceEngineLoadPromise = (async function() {
        try {
            let wasmBytes;
            if (window.speedRushDesktop) {
                wasmBytes = await window.speedRushDesktop.getRaceEngineWasm();
            } else {
                const response = await fetch(new URL("./JS/race-engine.wasm", document.baseURI));
                if (!response.ok) {
                    throw new Error(`WebAssembly engine request failed (${response.status}).`);
                }
                wasmBytes = await response.arrayBuffer();
            }

            const { instance } = await WebAssembly.instantiate(wasmBytes);
            const exports = instance.exports;
            const reset = getRequiredEngineExport(exports, "race_engine_reset");
            const tick = getRequiredEngineExport(exports, "race_engine_tick");
            const speedLevel = getRequiredEngineExport(exports, "race_engine_speed_level");
            const spawnInterval = getRequiredEngineExport(exports, "race_engine_spawn_interval");
            const collides = getRequiredEngineExport(exports, "race_engine_check_collision");

            loadedRaceEngine = {
                reset,
                tick,
                speedLevel,
                spawnInterval,
                collides: function(playerX, playerY, enemyX, enemyY, enemyWidth, enemyHeight) {
                    return collides(
                        Math.round(playerX),
                        Math.round(playerY),
                        Math.round(enemyX),
                        Math.round(enemyY),
                        Math.round(enemyWidth),
                        Math.round(enemyHeight)
                    ) !== 0;
                }
            };
            window.dispatchEvent(new CustomEvent("raceengine:ready", {
                detail: { mode: "wasm" }
            }));
        } catch (error) {
            loadedRaceEngine = createFallbackRaceEngine();
            window.dispatchEvent(new CustomEvent("raceengine:ready", {
                detail: { mode: "javascript", error }
            }));
        }

        raceEngine = loadedRaceEngine;
        return loadedRaceEngine;
    })();

    return raceEngineLoadPromise;
}

window.addEventListener("raceengine:ready", function(event) {
    const status = document.getElementById("engineStatus");
    if (event.detail.mode === "wasm") {
        status.textContent = "C WebAssembly engine ready.";
    } else {
        status.textContent = `C WebAssembly engine unavailable; using JavaScript fallback (${event.detail.error.message}).`;
    }
});
