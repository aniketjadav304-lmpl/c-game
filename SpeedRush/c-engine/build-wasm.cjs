const { spawnSync } = require("node:child_process");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..");
const outputFile = path.join(projectRoot, "frontend", "JS", "race-engine.wasm");
const args = [
    path.join(__dirname, "race_engine.c"),
    "-O3",
    "-s",
    "STANDALONE_WASM=1",
    "-s",
    "ERROR_ON_UNDEFINED_SYMBOLS=1",
    "-Wl,--no-entry",
    "-Wl,--export=race_engine_reset",
    "-Wl,--export=race_engine_tick",
    "-Wl,--export=race_engine_speed_level",
    "-Wl,--export=race_engine_spawn_interval",
    "-Wl,--export=race_engine_check_collision",
    "-o",
    outputFile
];

const result = spawnSync("emcc", args, {
    cwd: projectRoot,
    shell: process.platform === "win32",
    stdio: "inherit"
});

if (result.error) {
    console.error(`Unable to run emcc: ${result.error.message}`);
    process.exit(1);
}

if (result.status !== 0) {
    process.exit(result.status || 1);
}

console.log(`Built WebAssembly race engine: ${path.relative(projectRoot, outputFile)}`);
