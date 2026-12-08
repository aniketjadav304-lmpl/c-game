
const game = {
    playerX: 216,
    playerY: 520,
    roadOffset: 0,
    score: 0,

    speed: 4,
    baseSpeed: 4,
    baseSpawnInterval: 90,

    running: false,
    enemies: [],
    spawnCounter: 0,

    difficulty: "medium",
    playerName: "Racer"
};

let animationId = null;
let raceEngine = createFallbackRaceEngine();


// Create enemy car
function createEnemy() {

    const lanes = [110, 216, 326];

    const randomLane = Math.floor(Math.random() * lanes.length);

    game.enemies.push({
        x: lanes[randomLane],
        y: -100,
        width: 48,
        height: 85
    });
}


// Collision detection
function checkCollision(player, enemy) {
    return raceEngine.collides(
        player.x,
        player.y,
        enemy.x,
        enemy.y,
        enemy.width,
        enemy.height
    );
}


// Increase speed according to score
function updateDifficulty() {
    const speedIncrease = raceEngine.speedLevel() * 0.5;

    game.speed = Math.min(
        game.baseSpeed + speedIncrease,
        game.baseSpeed + 4
    );
    racingAudio.setSpeed(game.speed);
}


// Main game loop
function updateGame() {

    if (!game.running) return;

    // Smooth car movement
const movementSpeed = 7;

if (keys.left) {
    game.playerX -= movementSpeed;
}

if (keys.right) {
    game.playerX += movementSpeed;
}

// Keep car inside road
game.playerX = Math.max(76, Math.min(356, game.playerX));
    // Update difficulty
    updateDifficulty();

    // Move road
    game.roadOffset += game.speed;

    if (game.roadOffset >= 100) {
        game.roadOffset = 0;
    }

    // Increase score
    game.score = raceEngine.tick();

    document.getElementById("score").textContent =
        Math.floor(game.score / 10);

    // Generate enemy cars
    game.spawnCounter++;
    const spawnInterval = raceEngine.spawnInterval(game.baseSpawnInterval);

    if (game.spawnCounter >= spawnInterval) {
        createEnemy();
        game.spawnCounter = 0;
    }

    // Move enemy cars
    game.enemies.forEach(enemy => {
        enemy.y += game.speed + 1.5;
    });

    // Remove cars outside screen
    game.enemies = game.enemies.filter(enemy => enemy.y < 700);

    // Check collisions
    const player = {
        x: game.playerX,
        y: game.playerY
    };

    for (const enemy of game.enemies) {

        if (checkCollision(player, enemy)) {
            endGame();
            return;
        }
    }

    // Draw game
    renderGame(game);

    animationId = requestAnimationFrame(updateGame);
}


// Start game
function startRacing() {

    keys.left = false;
    keys.right = false;
    
    game.playerX = 216;
    game.playerY = 520;
    game.roadOffset = 0;
    game.score = 0;
    game.enemies = [];
    game.spawnCounter = 0;
    game.score = 0;
    raceEngine.reset();

    // Set difficulty
    if (game.difficulty === "easy") {
        game.baseSpeed = 3;
        game.baseSpawnInterval = 110;
    }
    else if (game.difficulty === "medium") {
        game.baseSpeed = 4;
        game.baseSpawnInterval = 90;
    }
    else if (game.difficulty === "hard") {
        game.baseSpeed = 5;
        game.baseSpawnInterval = 70;
    }

    game.speed = game.baseSpeed;
    game.running = true;

    document.getElementById("score").textContent = "0";
    document.getElementById("newHighScore").classList.add("hidden");

    document.getElementById("gameOverScreen")
        .classList.add("hidden");

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
    }

    racingAudio.start();
    racingAudio.setSpeed(game.speed);
    updateGame();
}


// Game over
function endGame() {

    game.running = false;

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }

    document.getElementById("finalScore").textContent =
        Math.floor(game.score / 10);
    const result = recordRaceScore(
        game.playerName,
        Math.floor(game.score / 10),
        game.difficulty
    );
    if (result.isNewBest) {
        document.getElementById("newHighScore").classList.remove("hidden");
    }
    racingAudio.crash();
    racingAudio.stop();

    document.getElementById("gameOverScreen")
        .classList.remove("hidden");
}


// Stop game
function stopRacing() {

    game.running = false;

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
    racingAudio.stop();
}

 

// Smooth keyboard controls

const keys = {
    left: false,
    right: false
};

// Detect key press
document.addEventListener("keydown", function(event) {

    if (event.key === "ArrowLeft") {
        event.preventDefault();
        keys.left = true;
    }

    if (event.key === "ArrowRight") {
        event.preventDefault();
        keys.right = true;
    }
});

// Detect key release
document.addEventListener("keyup", function(event) {

    if (event.key === "ArrowLeft") {
        keys.left = false;
    }

    if (event.key === "ArrowRight") {
        keys.right = false;
    }
});

// Stop movement if browser loses focus
window.addEventListener("blur", function() {
    keys.left = false;
    keys.right = false;
});
