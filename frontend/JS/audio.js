const racingAudio = (function() {
    let context = null;
    let masterGain = null;
    let engineOscA = null;
    let engineOscB = null;
    let engineFilter = null;
    let engineGain = null;
    let nitroNoise = null;
    let nitroFilter = null;
    let nitroGain = null;
    let musicTimer = null;
    let musicStep = 0;

    let muted = false;
    let musicEnabled = true;
    let racingActive = false;

    function setAudioStatus(text) {
        const el = document.getElementById("audioStatus");
        if (el) {
            el.textContent = text;
        }
    }

    function getAudioContext() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
            setAudioStatus("Racing sound effects are not supported by this browser.");
            return null;
        }
        if (!context) {
            context = new AudioContextClass();
            masterGain = context.createGain();
            masterGain.gain.value = muted ? 0 : 0.75;
            masterGain.connect(context.destination);
        }
        if (context.state === "suspended") {
            context.resume().catch(function(error) {
                setAudioStatus(`Audio could not be started: ${error.message}`);
            });
        }
        return context;
    }

    function createNoiseBuffer(audioContext, seconds) {
        const length = Math.floor(audioContext.sampleRate * seconds);
        const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i += 1) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    function startMusicLoop() {
        stopMusicLoop();
        if (!musicEnabled || muted || !racingActive) {
            return;
        }
        const bassPattern = [55, 55, 65.41, 73.42, 55, 55, 82.41, 73.42];
        const leadPattern = [220, 261.63, 329.63, 293.66, 220, 329.63, 392.0, 329.63];

        musicTimer = window.setInterval(function() {
            if (!racingActive || muted || !musicEnabled) {
                return;
            }
            const audioContext = getAudioContext();
            if (!audioContext || audioContext.state !== "running") {
                return;
            }
            const now = audioContext.currentTime;
            const step = musicStep % bassPattern.length;

            // Driving synthwave bass pulse
            const bassOsc = audioContext.createOscillator();
            const bassFilter = audioContext.createBiquadFilter();
            const bassGain = audioContext.createGain();
            bassOsc.type = "sawtooth";
            bassOsc.frequency.setValueAtTime(bassPattern[step], now);
            bassFilter.type = "lowpass";
            bassFilter.frequency.setValueAtTime(340, now);
            bassFilter.frequency.exponentialRampToValueAtTime(140, now + 0.14);
            bassGain.gain.setValueAtTime(0.055, now);
            bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            bassOsc.connect(bassFilter);
            bassFilter.connect(bassGain);
            bassGain.connect(masterGain);
            bassOsc.start(now);
            bassOsc.stop(now + 0.16);

            // Subtle arpeggio accent every 2nd step
            if (musicStep % 2 === 0) {
                const arpOsc = audioContext.createOscillator();
                const arpGain = audioContext.createGain();
                arpOsc.type = "triangle";
                arpOsc.frequency.setValueAtTime(leadPattern[(musicStep / 2) % leadPattern.length], now);
                arpGain.gain.setValueAtTime(0.022, now);
                arpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                arpOsc.connect(arpGain);
                arpGain.connect(masterGain);
                arpOsc.start(now);
                arpOsc.stop(now + 0.19);
            }

            // Kick on beats 0 and 4
            if (step % 4 === 0) {
                const kickOsc = audioContext.createOscillator();
                const kickGain = audioContext.createGain();
                kickOsc.type = "sine";
                kickOsc.frequency.setValueAtTime(125, now);
                kickOsc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
                kickGain.gain.setValueAtTime(0.09, now);
                kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
                kickOsc.connect(kickGain);
                kickGain.connect(masterGain);
                kickOsc.start(now);
                kickOsc.stop(now + 0.13);
            }

            musicStep += 1;
        }, 145);
    }

    function stopMusicLoop() {
        if (musicTimer !== null) {
            clearInterval(musicTimer);
            musicTimer = null;
        }
    }

    function start() {
        racingActive = true;
        const audioContext = getAudioContext();
        if (!audioContext || muted) {
            return;
        }

        if (!engineOscA) {
            engineOscA = audioContext.createOscillator();
            engineOscB = audioContext.createOscillator();
            engineFilter = audioContext.createBiquadFilter();
            engineGain = audioContext.createGain();

            engineOscA.type = "sawtooth";
            engineOscB.type = "triangle";
            engineOscA.frequency.value = 68;
            engineOscB.frequency.value = 136;

            engineFilter.type = "lowpass";
            engineFilter.frequency.value = 320;
            engineFilter.Q.value = 2.5;

            engineGain.gain.value = 0.032;

            engineOscA.connect(engineFilter);
            engineOscB.connect(engineFilter);
            engineFilter.connect(engineGain);
            engineGain.connect(masterGain);

            engineOscA.start();
            engineOscB.start();

            // Nitro jet layer
            nitroNoise = audioContext.createBufferSource();
            nitroNoise.buffer = createNoiseBuffer(audioContext, 2.0);
            nitroNoise.loop = true;
            nitroFilter = audioContext.createBiquadFilter();
            nitroFilter.type = "bandpass";
            nitroFilter.frequency.value = 1100;
            nitroFilter.Q.value = 1.6;
            nitroGain = audioContext.createGain();
            nitroGain.gain.value = 0.0001;

            nitroNoise.connect(nitroFilter);
            nitroFilter.connect(nitroGain);
            nitroGain.connect(masterGain);
            nitroNoise.start();
        }

        startMusicLoop();
    }

    function stop() {
        racingActive = false;
        stopMusicLoop();
        if (engineOscA) {
            try { engineOscA.stop(); } catch (_) {}
            try { engineOscB.stop(); } catch (_) {}
            engineOscA.disconnect();
            engineOscB.disconnect();
            engineFilter.disconnect();
            engineGain.disconnect();
            engineOscA = null;
            engineOscB = null;
            engineFilter = null;
            engineGain = null;
        }
        if (nitroNoise) {
            try { nitroNoise.stop(); } catch (_) {}
            nitroNoise.disconnect();
            nitroFilter.disconnect();
            nitroGain.disconnect();
            nitroNoise = null;
            nitroFilter = null;
            nitroGain = null;
        }
    }

    function setSpeed(speed, isNitro, isSlowMo) {
        if (!engineOscA || !engineGain || !context) {
            return;
        }
        // Simulated 6-speed gearbox RPM curve
        const normalized = Math.max(0, Math.min(1, (speed - 3) / 16));
        const gearProgress = (normalized * 5.2) % 1;
        const baseFreq = 58 + normalized * 55 + gearProgress * 46 + (isNitro ? 34 : 0);
        const targetFreq = isSlowMo ? baseFreq * 0.68 : baseFreq;

        const now = context.currentTime;
        engineOscA.frequency.setTargetAtTime(targetFreq, now, 0.08);
        engineOscB.frequency.setTargetAtTime(targetFreq * 2.01, now, 0.08);
        engineFilter.frequency.setTargetAtTime(260 + normalized * 550 + (isNitro ? 600 : 0), now, 0.08);
        engineGain.gain.setTargetAtTime(0.025 + normalized * 0.022, now, 0.08);

        if (nitroGain && nitroFilter) {
            nitroGain.gain.setTargetAtTime(isNitro ? 0.055 : 0.0001, now, 0.06);
            nitroFilter.frequency.setTargetAtTime(isNitro ? 1600 : 800, now, 0.08);
        }
    }

    function playTone(freq, endFreq, duration, type, volume, delay) {
        const audioContext = getAudioContext();
        if (!audioContext || muted) {
            return;
        }
        const startAt = audioContext.currentTime + (delay || 0);
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = type || "sine";
        osc.frequency.setValueAtTime(freq, startAt);
        if (endFreq && endFreq !== freq) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startAt + duration);
        }
        gain.gain.setValueAtTime(volume || 0.08, startAt);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(startAt);
        osc.stop(startAt + duration + 0.02);
    }

    function nearMiss(combo) {
        const audioContext = getAudioContext();
        if (!audioContext || muted) {
            return;
        }
        // Doppler whoosh
        const now = audioContext.currentTime;
        const noise = audioContext.createBufferSource();
        noise.buffer = createNoiseBuffer(audioContext, 0.22);
        const filter = audioContext.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.value = 3.2;
        filter.frequency.setValueAtTime(1400, now);
        filter.frequency.exponentialRampToValueAtTime(280, now + 0.2);
        const gain = audioContext.createGain();
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        noise.start(now);
        noise.stop(now + 0.22);

        // Rising combo chime
        const pitch = 520 + Math.min(combo, 10) * 65;
        playTone(pitch, pitch * 1.25, 0.14, "triangle", 0.06, 0.02);
    }

    function coin() {
        playTone(987.77, 1318.5, 0.1, "sine", 0.055, 0);
        playTone(1318.5, 1567.98, 0.11, "triangle", 0.045, 0.045);
    }

    function pickup() {
        playTone(523.25, 659.25, 0.12, "triangle", 0.08, 0);
        playTone(659.25, 783.99, 0.12, "triangle", 0.08, 0.06);
        playTone(783.99, 1046.5, 0.18, "sine", 0.08, 0.12);
    }

    function shieldHit() {
        playTone(320, 65, 0.35, "sawtooth", 0.12, 0);
        playTone(880, 220, 0.28, "sine", 0.09, 0.02);
    }

    function countdown(isGo) {
        if (isGo) {
            playTone(880, 1174.66, 0.24, "triangle", 0.11, 0);
        } else {
            playTone(440, 420, 0.14, "sine", 0.08, 0);
        }
    }

    function uiClick() {
        playTone(620, 780, 0.055, "sine", 0.04, 0);
    }

    function crash() {
        const audioContext = getAudioContext();
        if (!audioContext || muted) {
            return;
        }

        const duration = 0.45;
        const source = audioContext.createBufferSource();
        const filter = audioContext.createBiquadFilter();
        const gain = audioContext.createGain();
        source.buffer = createNoiseBuffer(audioContext, duration);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1100, audioContext.currentTime);
        filter.frequency.exponentialRampToValueAtTime(160, audioContext.currentTime + duration);
        gain.gain.setValueAtTime(0.28, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        source.start();
        source.stop(audioContext.currentTime + duration);

        // Sub impact boom
        playTone(130, 32, 0.36, "sine", 0.18, 0);
    }

    function toggle() {
        muted = !muted;
        if (masterGain && context) {
            masterGain.gain.setTargetAtTime(muted ? 0 : 0.75, context.currentTime, 0.03);
        }
        if (muted) {
            stopMusicLoop();
        } else if (racingActive) {
            start();
        }
        return !muted;
    }

    function toggleMusic() {
        musicEnabled = !musicEnabled;
        if (!musicEnabled) {
            stopMusicLoop();
        } else if (racingActive && !muted) {
            startMusicLoop();
        }
        return musicEnabled;
    }

    function isMuted() {
        return muted;
    }

    function isMusicEnabled() {
        return musicEnabled;
    }

    return {
        start,
        stop,
        setSpeed,
        crash,
        nearMiss,
        coin,
        pickup,
        shieldHit,
        countdown,
        uiClick,
        toggle,
        toggleMusic,
        isMuted,
        isMusicEnabled
    };
})();
