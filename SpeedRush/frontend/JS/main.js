
const playerNameInput = document.getElementById("playerName");
const startButton = document.getElementById("startButton");
const message = document.getElementById("message");

const welcomeScreen = document.getElementById("welcomeScreen");
const gameScreen = document.getElementById("gameScreen");

const displayName = document.getElementById("displayName");
const backButton = document.getElementById("backButton");

const restartButton = document.getElementById("restartButton");
const soundButton = document.getElementById("soundButton");

renderLeaderboard();

function updateBestScore(name) {
    document.getElementById("bestScore").textContent =
        getPlayerBestScore(name).toLocaleString();
}

async function beginRace(name) {
    startButton.disabled = true;
    message.textContent = "";
    try {
        game.playerName = name;
        displayName.textContent = name;
        game.difficulty = document.getElementById("difficulty").value;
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

// Start Game
startButton.addEventListener("click", async function() {
    const name = playerNameInput.value.trim();
    if (name === "") {
        message.style.color = "#ff6b6b";
        message.textContent = "Please enter your player name!";
        return;
    }

    message.style.color = "#4ade80";
    try {
        localStorage.setItem("playerName", name);
    } catch (error) {
        document.getElementById("storageStatus").textContent =
            `Player name could not be saved: ${error.message}`;
    }
    updateBestScore(name);
    racingAudio.start();
    await beginRace(name);
});


// Restart Game
restartButton.addEventListener("click", function() {
    game.difficulty = document.getElementById("difficulty").value;
    startRacing();
});


// Back to Menu
backButton.addEventListener("click", function() {

    stopRacing();

    gameScreen.classList.add("hidden");
    welcomeScreen.classList.remove("hidden");
});

soundButton.addEventListener("click", function() {
    const isEnabled = racingAudio.toggle();
    soundButton.textContent = isEnabled ? "SOUND ON" : "SOUND OFF";
    soundButton.setAttribute("aria-pressed", String(isEnabled));
});

// Restore saved player name
try {
    const savedName = localStorage.getItem("playerName");
    if (savedName) {
        playerNameInput.value = savedName;
        updateBestScore(savedName);
    }
} catch (error) {
    document.getElementById("storageStatus").textContent =
        `Saved player data could not be read: ${error.message}`;
}
