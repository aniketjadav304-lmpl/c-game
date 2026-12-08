# Speed Rush

Speed Rush is a browser-based canvas racing game with local high scores, a top-10
leaderboard, synthesized racing audio, a C/WebAssembly game engine, and an
Electron desktop wrapper.

## Run in a browser

Serve the project root with a local HTTP server and open `frontend/index.html`.
The C engine is loaded from `frontend/JS/race-engine.wasm`; until it is built,
the game reports that it is using its JavaScript fallback.

## Build the WebAssembly engine

Install and activate the [Emscripten SDK](https://emscripten.org/docs/getting_started/downloads.html),
then run:

```powershell
npm run build:wasm
```

The generated WebAssembly file is written to `frontend/JS/race-engine.wasm`.

## Run and package for Windows

Install the Node.js dependencies and Emscripten SDK, then run:

```powershell
npm install
npm run desktop
```

To create a Windows NSIS installer, run:

```powershell
npm run build:windows
```

Scores and personal bests are stored in the browser/Electron profile on the
current device; they are not shared across devices.
