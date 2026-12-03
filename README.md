# Redline Rebels

Redline Rebels is an original arcade motorcycle racer inspired by Road Rash. Race seven computer-controlled riders over 3.2 km of desert highway. Use turbo to pass riders and bump nearby rivals to disrupt them and recover some charge.

## Play on a PC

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
| Bump | Space when close to a rival |
| Pause or resume | Esc or P |

On a touchscreen, the race displays steering, throttle, brake, turbo, and bump buttons. Hold the throttle with one finger while steering or using turbo with another.

## Run on Android or iOS

Run `npm start` and open the app in an Expo Go client that matches SDK 58, or use an SDK 58 development build. The native app uses Skia for rendering and the same race logic and controls as the web build.

## Desktop distribution

Run `npm run export:web` to build the static site into `dist/`. Serve that directory with a static HTTP server to play the production build locally or host it online.

    python -m http.server 4174 --directory dist

Open `http://localhost:4174` after starting the server. You can also bundle the export in Electron or Tauri to ship a desktop executable. Both provide the desktop window and packaging, while the race simulation and artwork run as application code.

The project uses React Native and Expo for the interface, Canvas 2D on the web, and Skia on Android and iOS. The TypeScript simulation handles steering, rival behavior, collisions, turbo, and results. The artwork uses perspective projection to give a 2D scene depth, and the game needs no dedicated game engine.

## Checks

    npm run lint
    npm run typecheck
    npm run export:web
