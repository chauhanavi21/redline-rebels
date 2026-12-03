# Redline Rebels

Redline Rebels is an original arcade motorcycle combat racer inspired by Road Rash. Race seven computer-controlled riders across Dustline Pass, Timber Run, and Summit Cut. Watch for oncoming and slower traffic, potholes, hill crests, and police cruisers that can arrest you after a crash.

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
| Use equipped weapon | C |
| Pause or resume | Esc or P |

Attack when a rival is alongside your bike. The gold markers on the road equip a club, pipe, or chain with three uses. Knockdowns earn back some turbo charge. On a touchscreen, use the separate riding and attack controls.

## Career and garage

Start with $650 and a Street Twin. Finish in the top three to earn a prize and advance to a longer, tougher course. The results screen shows any repairs, hospital charges, or arrest fine before you choose your next race. Retiring also settles any expenses incurred during that attempt.

Spend prize money in the garage to buy and equip the Vortex 750 or Apex 1000. Win the series by qualifying on all three courses. A race that leaves your balance at zero ends the run. Cash, course, and owned bikes are saved locally on the device.

## Run on Android or iOS

Run `npm start` and open the app in an Expo Go client that matches SDK 58, or use an SDK 58 development build. The native app uses Skia for rendering and the same race logic and controls as the web build.

## Desktop distribution

Run `npm run export:web` to build the static site into `dist/`. Serve that directory with a static HTTP server to play the production build locally or host it online.

    python -m http.server 4174 --directory dist

Open `http://localhost:4174` after starting the server. You can also bundle the export in Electron or Tauri to ship a desktop executable. Both provide the desktop window and packaging, while the race simulation and artwork run as application code.

The project uses React Native and Expo for the interface, Canvas 2D on the web, and Skia on Android and iOS. TypeScript handles steering, combat, traffic, pursuits, and the career economy. Perspective projection gives the 2D scene depth without a dedicated game engine.

## Checks

    npm run lint
    npm run typecheck
    npm run export:web
