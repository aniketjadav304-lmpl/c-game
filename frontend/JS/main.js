const playerNameInput = document.getElementById("playerName");
const difficultySelect = document.getElementById("difficulty");
const startButton = document.getElementById("startButton");
const message = document.getElementById("message");

const welcomeScreen = document.getElementById("welcomeScreen");
const gameScreen = document.getElementById("gameScreen");
const displayName = document.getElementById("displayName");
const displayCar = document.getElementById("displayCar");

const pauseButton = document.getElementById("pauseButton");
const musicButton = document.getElementById("musicButton");
const soundButton = document.getElementById("soundButton");
const backButton = document.getElementById("backButton");

const countdownOverlay = document.getElementById("countdownOverlay");
const countdownText = document.getElementById("countdownText");
const pauseOverlay = document.getElementById("pauseOverlay");
const resumeButton = document.getElementById("resumeButton");
const pauseRestartButton = document.getElementById("pauseRestartButton");
const pauseMenuButton = document.getElementById("pauseMenuButton");

const gameOverScreen = document.getElementById("gameOverScreen");
const restartButton = document.getElementById("restartButton");
const gameOverMenuButton = document.getElementById("gameOverMenuButton");

// Garage DOM
const garagePreviewCanvas = document.getElementById("garagePreviewCanvas");
const prevCarBtn = document.getElementById("prevCarBtn");
const nextCarBtn = document.getElementById("nextCarBtn");
const selectCarBtn = document.getElementById("selectCarBtn");
const carNameEl = document.getElementById("carName");
const carTaglineEl = document.getElementById("carTagline");
const carStatusTag = document.getElementById("carStatusTag");
const carDotsEl = document.getElementById("carDots");
const biomeSelectorEl = document.getElementById("biomeSelector");

let garageIndex = 0;

function syncProfileHeader() {
    const profile = getProfile();
    const name = playerNameInput.value.trim();
    const best = getPlayerBestScore(name);

    document.getElementById("playerCredits").textContent = `${profile.credits.toLocaleString()} CR`;
    document.getElementById("bestScore").textContent = best.toLocaleString();
    document.getElementById("driverRank").textContent = getDriverRank(best);
    document.getElementById("careerStats").textContent =
        `${profile.careerDistanceKm.toFixed(1)} km · ${profile.careerNearMisses} Near Misses`;
}

function renderBiomes() {
    const profile = getProfile();
    biomeSelectorEl.replaceChildren();

    BIOMES.forEach(function(biome) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = `biome-chip${profile.selectedBiome === biome.id ? " active" : ""}`;
        chip.setAttribute("role", "radio");
        chip.setAttribute("aria-checked", String(profile.selectedBiome === biome.id));

        const title = document.createElement("strong");
        title.textContent = biome.name;
        const sub = document.createElement("span");
        sub.textContent = biome.subtitle;
        chip.appendChild(title);
        chip.appendChild(sub);

        chip.addEventListener("click", function() {
            racingAudio.uiClick();
            const current = getProfile();
            current.selectedBiome = biome.id;
            saveProfile(current);
            renderBiomes();
        });

        biomeSelectorEl.appendChild(chip);
    });
}

function renderGarage() {
    const profile = getProfile();
    const car = CARS[garageIndex] || CARS[0];
    const isUnlocked = profile.unlockedCars.includes(car.id);
    const isEquipped = profile.selectedCar === car.id;

    carNameEl.textContent = car.name;
    carTaglineEl.textContent = car.tagline;

    document.getElementById("statSpeed").style.width = `${car.stats.speed}%`;
    document.getElementById("statHandling").style.width = `${car.stats.handling}%`;
    document.getElementById("statNitro").style.width = `${car.stats.nitro}%`;
    document.getElementById("statArmor").style.width = `${car.stats.armor}%`;

    renderGaragePreview(garagePreviewCanvas, car);

    // Carousel dots
    carDotsEl.replaceChildren();
    CARS.forEach(function(_, idx) {
        const dot = document.createElement("span");
        dot.className = `car-dot${idx === garageIndex ? " active" : ""}`;
        carDotsEl.appendChild(dot);
    });

    if (isEquipped) {
        carStatusTag.textContent = "EQUIPPED";
        carStatusTag.classList.remove("locked");
        selectCarBtn.textContent = "EQUIPPED";
        selectCarBtn.classList.remove("unlock-mode");
    } else if (isUnlocked) {
        carStatusTag.textContent = "OWNED";
        carStatusTag.classList.remove("locked");
        selectCarBtn.textContent = "EQUIP VEHICLE";
        selectCarBtn.classList.remove("unlock-mode");
    } else {
        carStatusTag.textContent = `${car.cost} CR`;
        carStatusTag.classList.add("locked");
        selectCarBtn.textContent = `UNLOCK FOR ${car.cost} CR`;
        selectCarBtn.classList.add("unlock-mode");
    }
}

function browseCar(delta) {
    racingAudio.uiClick();
    garageIndex = (garageIndex + delta + CARS.length) % CARS.length;
    const car = CARS[garageIndex];
    const profile = getProfile();
    if (profile.unlockedCars.includes(car.id)) {
        profile.selectedCar = car.id;
        saveProfile(profile);
    }
    renderGarage();
}

prevCarBtn.addEventListener("click", function() {
    browseCar(-1);
});

nextCarBtn.addEventListener("click", function() {
    browseCar(1);
});

selectCarBtn.addEventListener("click", function() {
    racingAudio.uiClick();
    const car = CARS[garageIndex];
    const res = unlockCarInProfile(car.id, car.cost);
    if (!res.ok) {
        message.style.color = "#fbbf24";
        message.textContent = `${car.name} locked — ${res.reason}. Race to earn Credits!`;
        return;
    }
    message.style.color = "#4ade80";
    message.textContent = `${car.name} ready on the starting grid!`;
    syncProfileHeader();
    renderGarage();
});

async function beginRace(name) {
    startButton.disabled = true;
    message.textContent = "";
    try {
        const profile = getProfile();
        const car = CARS.find(function(c) { return c.id === profile.selectedCar; }) || CARS[0];

        // Ensure selected car is equipped even if user scrolled garage to an unlocked car
        if (!profile.unlockedCars.includes(car.id)) {
            profile.selectedCar = CARS[0].id;
            saveProfile(profile);
        }

        game.playerName = name;
        game.difficulty = difficultySelect.value;
        displayName.textContent = name;
        displayCar.textContent = car.name;

        await loadRaceEngine();
        welcomeScreen.classList.add("hidden");
        gameScreen.classList.remove("hidden");
        startRacing();
    } catch (error) {
        message.style.color = "#ff6b6b";
        message.textContent = `Unable to start the game: ${error.message}`;
        racingAudio.stop();
    } finally {
        startButton.disabled = false;
    }
}

function handleStartClick() {
    const name = playerNameInput.value.trim();
    if (name === "") {
        message.style.color = "#ff6b6b";
        message.textContent = "Please enter your driver callsign!";
        playerNameInput.focus();
        return;
    }

    message.style.color = "#4ade80";
    try {
        localStorage.setItem("playerName", name);
    } catch (error) {
        setStorageStatus(`Player name could not be saved: ${error.message}`);
    }
    syncProfileHeader();
    racingAudio.uiClick();
    beginRace(name);
}

startButton.addEventListener("click", handleStartClick);

playerNameInput.addEventListener("input", function() {
    syncProfileHeader();
});

playerNameInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        handleStartClick();
    }
});

function returnToGarage() {
    stopRacing();
    countdownOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    gameScreen.classList.add("hidden");
    welcomeScreen.classList.remove("hidden");
    syncProfileHeader();
    renderGarage();
    renderLeaderboard();
}

restartButton.addEventListener("click", function() {
    racingAudio.uiClick();
    game.difficulty = difficultySelect.value;
    startRacing();
});

pauseRestartButton.addEventListener("click", function() {
    racingAudio.uiClick();
    game.difficulty = difficultySelect.value;
    startRacing();
});

backButton.addEventListener("click", function() {
    racingAudio.uiClick();
    returnToGarage();
});

pauseMenuButton.addEventListener("click", function() {
    racingAudio.uiClick();
    returnToGarage();
});

gameOverMenuButton.addEventListener("click", function() {
    racingAudio.uiClick();
    returnToGarage();
});

pauseButton.addEventListener("click", function() {
    racingAudio.uiClick();
    togglePause();
});

resumeButton.addEventListener("click", function() {
    racingAudio.uiClick();
    togglePause();
});

soundButton.addEventListener("click", function() {
    const isEnabled = racingAudio.toggle();
    soundButton.textContent = isEnabled ? "SFX ON" : "SFX OFF";
    soundButton.setAttribute("aria-pressed", String(isEnabled));
});

musicButton.addEventListener("click", function() {
    const isEnabled = racingAudio.toggleMusic();
    musicButton.textContent = isEnabled ? "BGM ON" : "BGM OFF";
    musicButton.setAttribute("aria-pressed", String(isEnabled));
});

// Game Lifecycle Events
window.addEventListener("speedrush:countdown", function(event) {
    const val = event.detail.value;
    if (!val) {
        countdownOverlay.classList.add("hidden");
    } else {
        countdownText.textContent = val;
        countdownOverlay.classList.remove("hidden");
    }
});

window.addEventListener("speedrush:pausechange", function(event) {
    if (event.detail.paused) {
        pauseOverlay.classList.remove("hidden");
        pauseButton.textContent = "RESUME";
    } else {
        pauseOverlay.classList.add("hidden");
        pauseButton.textContent = "PAUSE";
    }
});

window.addEventListener("speedrush:gameover", function(event) {
    const d = event.detail;
    document.getElementById("finalScore").textContent = d.finalScore.toLocaleString();
    document.getElementById("statFinalDist").textContent = `${d.distanceKm.toFixed(2)} km`;
    document.getElementById("statFinalSpeed").textContent = `${d.maxSpeed} km/h`;
    document.getElementById("statFinalNear").textContent = String(d.nearMisses);
    document.getElementById("statFinalCredits").textContent = `+${d.creditsEarned} CR`;

    const highScoreEl = document.getElementById("newHighScore");
    if (d.isNewBest) {
        highScoreEl.classList.remove("hidden");
    } else {
        highScoreEl.classList.add("hidden");
    }
    gameOverScreen.classList.remove("hidden");
});

// Quick Enter to Restart on Game Over screen
document.addEventListener("keydown", function(event) {
    if (event.key === "Enter" && !gameScreen.classList.contains("hidden") && !gameOverScreen.classList.contains("hidden")) {
        event.preventDefault();
        game.difficulty = difficultySelect.value;
        startRacing();
    }
});

// Bind Touch / On-screen pointer controls
function bindHoldButton(elementId, controlName) {
    const btn = document.getElementById(elementId);
    if (!btn) return;
    const press = function(e) {
        e.preventDefault();
        setTouchControl(controlName, true);
    };
    const release = function(e) {
        e.preventDefault();
        setTouchControl(controlName, false);
    };
    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointerleave", release);
    btn.addEventListener("pointercancel", release);
}

bindHoldButton("touchLeft", "left");
bindHoldButton("touchRight", "right");
bindHoldButton("touchBrake", "down");
bindHoldButton("touchNitro", "nitro");

// Initial boot
(function init() {
    try {
        const savedName = localStorage.getItem("playerName");
        if (savedName) {
            playerNameInput.value = savedName;
        }
    } catch (error) {
        setStorageStatus(`Saved player data could not be read: ${error.message}`);
    }

    const profile = getProfile();
    const selectedIdx = CARS.findIndex(function(c) { return c.id === profile.selectedCar; });
    garageIndex = selectedIdx >= 0 ? selectedIdx : 0;

    syncProfileHeader();
    renderBiomes();
    renderGarage();
    renderLeaderboard();
    loadRaceEngine();
})();
