const racingAudio = (function() {
    let context = null;
    let engineOscillator = null;
    let engineGain = null;
    let muted = false;

    function getAudioContext() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
            document.getElementById("audioStatus").textContent =
                "Racing sound effects are not supported by this browser.";
            return null;
        }
        if (!context) {
            context = new AudioContextClass();
        }
        if (context.state === "suspended") {
            context.resume().catch(function(error) {
                document.getElementById("audioStatus").textContent =
                    `Audio could not be started: ${error.message}`;
            });
        }
        return context;
    }

    function start() {
        const audioContext = getAudioContext();
        if (!audioContext || engineOscillator || muted) {
            return;
        }

        engineOscillator = audioContext.createOscillator();
        engineGain = audioContext.createGain();
        engineOscillator.type = "sawtooth";
        engineOscillator.frequency.value = 75;
        engineGain.gain.value = 0.012;
        engineOscillator.connect(engineGain);
        engineGain.connect(audioContext.destination);
        engineOscillator.start();
    }

    function stop() {
        if (!engineOscillator) {
            return;
        }
        engineOscillator.stop();
        engineOscillator.disconnect();
        engineGain.disconnect();
        engineOscillator = null;
        engineGain = null;
    }

    function setSpeed(speed) {
        if (!engineOscillator || !engineGain) {
            return;
        }
        engineOscillator.frequency.setTargetAtTime(
            55 + speed * 7,
            context.currentTime,
            0.12
        );
        engineGain.gain.setTargetAtTime(0.008 + speed * 0.001, context.currentTime, 0.12);
    }

    function crash() {
        const audioContext = getAudioContext();
        if (!audioContext || muted) {
            return;
        }

        const duration = 0.3;
        const buffer = audioContext.createBuffer(
            1,
            Math.floor(audioContext.sampleRate * duration),
            audioContext.sampleRate
        );
        const channel = buffer.getChannelData(0);
        for (let index = 0; index < channel.length; index += 1) {
            channel[index] = (Math.random() * 2 - 1) * (1 - index / channel.length);
        }

        const source = audioContext.createBufferSource();
        const filter = audioContext.createBiquadFilter();
        const gain = audioContext.createGain();
        source.buffer = buffer;
        filter.type = "lowpass";
        filter.frequency.value = 900;
        gain.gain.setValueAtTime(0.22, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(audioContext.destination);
        source.start();
        source.stop(audioContext.currentTime + duration);
    }

    function toggle() {
        muted = !muted;
        if (muted) {
            stop();
        } else {
            start();
        }
        return !muted;
    }

    return { start, stop, setSpeed, crash, toggle };
})();
