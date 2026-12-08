const leaderboardStorageKey = "speedRushLeaderboard";

function setStorageStatus(text) {
    document.getElementById("storageStatus").textContent = text;
}

function readLeaderboard() {
    const stored = localStorage.getItem(leaderboardStorageKey);
    if (!stored) {
        return [];
    }

    const entries = JSON.parse(stored);
    if (!Array.isArray(entries)) {
        throw new Error("Saved leaderboard data is invalid.");
    }

    return entries.filter(function(entry) {
        return entry &&
            typeof entry.name === "string" &&
            Number.isFinite(entry.score) &&
            typeof entry.difficulty === "string";
    }).slice(0, 10);
}

function renderLeaderboard(entries) {
    const list = document.getElementById("leaderboardList");
    list.replaceChildren();

    if (!entries) {
        try {
            entries = readLeaderboard();
        } catch (error) {
            setStorageStatus(`Leaderboard could not be loaded: ${error.message}`);
            entries = [];
        }
    }

    if (entries.length === 0) {
        const item = document.createElement("li");
        item.className = "empty-leaderboard";
        item.textContent = "No scores yet. Be the first racer!";
        list.appendChild(item);
        return;
    }

    entries.forEach(function(entry) {
        const item = document.createElement("li");
        item.textContent = `${entry.name} — ${entry.score.toLocaleString()} (${entry.difficulty})`;
        list.appendChild(item);
    });
}

function getPlayerBestScore(name) {
    if (!name) {
        return 0;
    }
    try {
        const score = Number(localStorage.getItem(
            `speedRushBest:${encodeURIComponent(name.trim().toLocaleLowerCase())}`
        ));
        return Number.isFinite(score) && score > 0 ? score : 0;
    } catch (error) {
        setStorageStatus(`Personal best could not be read: ${error.message}`);
        return 0;
    }
}

function recordRaceScore(name, score, difficulty) {
    let isNewBest = false;
    const bestKey = `speedRushBest:${encodeURIComponent(name.trim().toLocaleLowerCase())}`;

    try {
        const previousBest = Number(localStorage.getItem(bestKey)) || 0;
        isNewBest = score > previousBest;
        if (isNewBest) {
            localStorage.setItem(bestKey, String(score));
        }

        const entries = readLeaderboard();
        entries.push({ name, score, difficulty, date: new Date().toISOString() });
        entries.sort(function(left, right) {
            return right.score - left.score;
        });
        const topScores = entries.slice(0, 10);
        localStorage.setItem(leaderboardStorageKey, JSON.stringify(topScores));
        renderLeaderboard(topScores);
        document.getElementById("bestScore").textContent =
            Math.max(score, previousBest).toLocaleString();
        setStorageStatus("Scores are saved on this device.");
    } catch (error) {
        setStorageStatus(`Score could not be saved: ${error.message}`);
    }

    return { isNewBest };
}
