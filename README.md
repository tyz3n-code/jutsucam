# JutsuCam

A fun webcam app that detects Naruto hand signs and spawns shadow clones!

## How to Run

1. Make sure you have Python 3 installed
2. Run the server:
   ```bash
   python3 serve.py
   ```
3. Allow camera access when prompted
4. Perform the hand signs to cast Shadow Clone Jutsu!

## Hand Signs

1. **Cross** - Cross your index and middle fingers (one hand) and hold for ~0.5 seconds

Instantly spawns 4 shadow clones!

## Controls

- **Dismiss Clones** - Click the "Dismiss Clones" button or wave your hand across your face

## Tech Stack

- MediaPipe Hands for hand tracking
- HTML5 Canvas for rendering
- Vanilla JavaScript (ES6 modules)
- Web Audio API for sound effects

## Browser Support

Works best in Chrome or Firefox. Requires camera access.