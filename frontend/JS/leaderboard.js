const leaderboardStorageKey = "speedRushLeaderboard";
const profileStorageKey = "speedRushProfile_v2";

function setStorageStatus(text) {
    const el = document.getElementById("storageStatus");
    if (el) {
        el.textContent = text;
    }
}

function getDefaultProfile() {
    return {
        credits: 0,
        unlockedCars: ["apex-gtr", "neon-viper"],
        selectedCar: "apex-gtr",
        selectedBiome: "dynamic",
        careerDistanceKm: 0,
        careerNearMisses: 0,
        totalRaces: 0
    };
}

function getProfile() {
    try {
        const raw = localStorage.getItem(profileStorageKey);
        if (!raw) {
            return getDefaultProfile();
        }
        const parsed = JSON.parse(raw);
        const base = getDefaultProfile();
        return {
            credits: Number.isFinite(parsed.credits) && parsed.credits >= 0 ? Math.floor(parsed.credits) : 0,
            unlockedCars: Array.isArray(parsed.unlockedCars)
                ? Array.from(new Set(["apex-gtr", "neon-viper", ...parsed.unlockedCars]))
                : base.unlockedCars,
            selectedCar: typeof parsed.selectedCar === "string" ? parsed.selectedCar : base.selectedCar,
            selectedBiome: typeof parsed.selectedBiome === "string" ? parsed.selectedBiome : base.selectedBiome,
            careerDistanceKm: Number.isFinite(parsed.careerDistanceKm) ? parsed.careerDistanceKm : 0,
            careerNearMisses: Number.isFinite(parsed.careerNearMisses) ? parsed.careerNearMisses : 0,
            totalRaces: Number.isFinite(parsed.totalRaces) ? parsed.totalRaces : 0
        };
    } catch (error) {
        setStorageStatus(`Profile could not be read: ${error.message}`);
        return getDefaultProfile();
    }
}

function saveProfile(profile) {
    try {
        localStorage.setItem(profileStorageKey, JSON.stringify(profile));
    } catch (error) {
        setStorageStatus(`Profile could not be saved: ${error.message}`);
    }
}

function unlockCarInProfile(carId, cost) {
    const profile = getProfile();
    if (profile.unlockedCars.includes(carId)) {
        profile.selectedCar = carId;
        saveProfile(profile);
        return { ok: true, profile };
    }
    if (profile.credits < cost) {
        return { ok: false, profile, reason: `Need ${cost - profile.credits} more CR` };
    }
    profile.credits -= cost;
    profile.unlockedCars.push(carId);
    profile.selectedCar = carId;
    saveProfile(profile);
    return { ok: true, profile };
}

function getDriverRank(bestScore) {
    if (bestScore >= 12000) return "APEX LEGEND";
    if (bestScore >= 6000) return "GT MASTER";
    if (bestScore >= 2500) return "PRO RACER";
    if (bestScore >= 800) return "STREET ACE";
    return "ROOKIE";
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
    if (!list) return;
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
        item.textContent = "No lap records yet. Hit the asphalt!";
        list.appendChild(item);
        return;
    }

    entries.forEach(function(entry, index) {
        const item = document.createElement("li");
        const rankSpan = document.createElement("span");
        rankSpan.className = "lb-rank";
        rankSpan.textContent = `#${index + 1}`;

        const nameSpan = document.createElement("span");
        nameSpan.className = "lb-name";
        nameSpan.textContent = entry.name;

        const metaSpan = document.createElement("span");
        metaSpan.className = "lb-meta";
        const carText = entry.carName ? `${entry.carName} · ` : "";
        const distText = typeof entry.distanceKm === "number" ? `${entry.distanceKm.toFixed(2)}km · ` : "";
        metaSpan.textContent = `${carText}${distText}${entry.difficulty.toUpperCase()}`;

        const scoreSpan = document.createElement("span");
        scoreSpan.className = "lb-score";
        scoreSpan.textContent = entry.score.toLocaleString();

        item.appendChild(rankSpan);
        item.appendChild(nameSpan);
        item.appendChild(metaSpan);
        item.appendChild(scoreSpan);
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

function recordRaceScore(name, score, difficulty, meta) {
    let isNewBest = false;
    const bestKey = `speedRushBest:${encodeURIComponent(name.trim().toLocaleLowerCase())}`;
    const raceMeta = meta || {};

    try {
        const previousBest = Number(localStorage.getItem(bestKey)) || 0;
        isNewBest = score > previousBest;
        if (isNewBest) {
            localStorage.setItem(bestKey, String(score));
        }

        // Update career profile
        const profile = getProfile();
        profile.credits += Math.max(0, Math.floor(raceMeta.creditsEarned || 0));
        profile.careerDistanceKm += Math.max(0, raceMeta.distanceKm || 0);
        profile.careerNearMisses += Math.max(0, raceMeta.nearMisses || 0);
        profile.totalRaces += 1;
        saveProfile(profile);

        const entries = readLeaderboard();
        entries.push({
            name,
            score,
            difficulty,
            carName: raceMeta.carName || "",
            distanceKm: typeof raceMeta.distanceKm === "number" ? Number(raceMeta.distanceKm.toFixed(2)) : undefined,
            date: new Date().toISOString()
        });
        entries.sort(function(left, right) {
            return right.score - left.score;
        });
        const topScores = entries.slice(0, 10);
        localStorage.setItem(leaderboardStorageKey, JSON.stringify(topScores));
        renderLeaderboard(topScores);

        const bestEl = document.getElementById("bestScore");
        if (bestEl) {
            bestEl.textContent = Math.max(score, previousBest).toLocaleString();
        }
        setStorageStatus("Telemetry & career profile saved locally.");
    } catch (error) {
        setStorageStatus(`Score could not be saved: ${error.message}`);
    }

    return { isNewBest };
}
