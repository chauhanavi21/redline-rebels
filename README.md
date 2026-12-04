# Redline Rebels

Redline Rebels is an original arcade motorcycle combat racer inspired by Road Rash. Race seven computer-controlled riders across Dustline Pass, Timber Run, and Summit Cut. Watch for oncoming and slower traffic, hill crests, and police cruisers that can arrest you after a crash.

## Play on a PC

[Play Redline Rebels in your browser](https://chauhanavi21.github.io/redline-rebels/)

Use Node.js 22 LTS (22.13+) or 24 LTS (24.3+), then run these commands from this directory.

    npm ci
    npm run web

Open the local URL Expo prints in a desktop browser and choose **Start race**.

| Action | Keyboard |
| --- | --- |
| Accelerate | W or ↑ |
| Brake | S or ↓ |
| Steer | A / D or ← / → |
| Turbo | Hold Shift while accelerating |
| Punch | Space |
| Kick | X |
| Swing a club or pipe | C |
| Lash the chain | V |
| Pause or resume | Esc or P |

Kick when a rival is lined up beside you. A kick sweeps across the road and knocks the nearest aligned rider away. Gold pickups equip a short-range club or pipe. Blue pickups equip a longer-range chain that pulls and slows rivals. Both weapons stay equipped for the race and can be used repeatedly. Knockdowns earn back some turbo charge. Four marked lanes leave room to pass traffic and rivals.

On a phone, **Start race** opens a separate landscape screen. Turn your phone sideways if your browser asks. Punch, kick, weapon, chain, and steering controls sit on the left. Turbo, brake, and throttle sit on the right.

Turn sound on to hear the race soundtrack and engine revs. The engine pitch rises as you accelerate and drops at each gear change.

## Career and garage

Start with $650 and a Street Twin. Finish in the top three to earn a prize and advance to a longer, tougher course. The results screen shows any repairs, hospital charges, or arrest fine before you choose your next race. Retiring also settles any expenses incurred during that attempt.

Spend prize money in the garage to buy and equip the Vortex 750 or Apex 1000. Win the series by qualifying on all three courses. A race that leaves your balance at zero ends the run. Cash, course, and owned bikes are saved locally on the device.

## Run on Android or iOS

Run `npm start` and open the app in an Expo Go client that matches SDK 58, or use an SDK 58 development build. The native app uses Skia for rendering and the same race logic and controls as the web build.

## Desktop distribution

Run `npm run export:web` to build the static site into `dist/`. Serve that directory with a static HTTP server to play the production build locally or host it online.

    npx serve dist --listen 4174

Open `http://localhost:4174` after starting the server. You can also bundle the export in Electron or Tauri to ship a desktop executable. Both provide the desktop window and packaging, while the race simulation and artwork run as application code.

The project uses React Native and Expo for the interface, Canvas 2D on the web, and Skia on Android and iOS. TypeScript handles steering, combat, traffic, pursuits, and the career economy. Perspective projection gives the 2D scene depth without a dedicated game engine.

## Checks

    npm run lint
    npm run typecheck
    npm run export:web
