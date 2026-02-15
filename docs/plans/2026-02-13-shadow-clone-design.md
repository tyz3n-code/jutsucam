# Design: JutsuCam - Shadow Clone Experience

## Overview

A web-based real-time camera app that detects Naruto hand signs and spawns shadow clones of the user. When you perform the correct sequence of hand signs, smoke clouds "poof" onto screen and your clones materialize around you, mirroring your movements in real-time.

**Core loop:** Position yourself in frame → Perform hand sign sequence → Hold final pose to charge → POOF! Clones appear → Wave and pose with your clones → Dismiss and try again

## Technical Architecture

**Tech Stack:**
- **MediaPipe Hands (JavaScript)** - Real-time hand landmark detection via webcam
- **HTML5 Canvas** - Render video feed + overlay effects
- **Web Audio API** - Play poof sound effect
- **Vanilla JavaScript** - Keep it simple, no framework needed for this scope

**Key Components:**
1. **HandTracker** - Wraps MediaPipe, outputs 21 landmark positions per hand at 30+ FPS
2. **GestureRecognizer** - Analyzes landmark positions to identify which hand sign is being held
3. **SequenceDetector** - Tracks sign sequence (Sign A → Sign B → Sign C) with timing
4. **CloneManager** - Spawns/manages clone positions, handles spawn animation
5. **EffectRenderer** - Draws smoke poofs, clone video feeds, visual feedback UI
6. **AudioPlayer** - Triggers sound effects at key moments

**Data Flow:**
```
Webcam → MediaPipe → Landmarks → GestureRecognizer → SequenceDetector → CloneManager
                                                    ↓
Canvas ← EffectRenderer ← (spawn clones, trigger audio) ← AudioPlayer
```

## Hand Sign Detection Logic

**MediaPipe Landmarks:**
MediaPipe provides 21 landmarks per hand (x, y, z coordinates). Key landmarks for our signs:
- Thumb tip (4), Index tip (8), Middle tip (12), Ring tip (16), Pinky tip (20)
- Wrist (0) as reference point

**Gesture Recognition Approach:**
Rather than ML classification, we'll use geometric rules:
1. **Finger state detection** - Is each finger extended or curled? (Compare tip position to knuckle)
2. **Finger spacing** - Are fingers together or spread? (Distance between tips)
3. **Hand orientation** - Palm facing camera vs. side view

**Shadow Clone Sequence (simplified for recognizability):**
| Sign | Hand Position | Detection Rule |
|------|---------------|----------------|
| **Cross** | Index + Middle crossed | Tips close together, middle passes behind index |
| **Ram** | Fists touching, index/middle up | Both hands closed, two fingers extended on each |
| **Hold** | Any hand open, palm forward | All fingers extended, held steady |

**Sequence Flow:**
```
Cross (0.5s) → Ram (0.5s) → Hold (charge time = clone count)
```
Hold duration determines clones: 0.5s = 1 clone, 1s = 2 clones, 1.5s = 3 clones, 2s+ = 4 clones (max)

## Visual Effects & Clone Rendering

**Screen Layout:**
- Main camera feed fills the canvas
- Clones positioned in a semi-circle around the user
- Clone positions: center (you), then left-center, right-center, far-left, far-right

**Spawn Animation (1.5 second sequence):**
1. **0-0.3s:** White flash on screen edges (jutsu activation)
2. **0.3-1.0s:** Smoke cloud particles expand outward from spawn point
3. **1.0-1.5s:** Clone fades in from transparent to semi-transparent (70% opacity)
4. Clone continues mirroring live video feed

**Clone Appearance:**
- Each clone is the live video feed, offset and scaled slightly smaller (85% size)
- Slight transparency (70% opacity) to feel like "shadow" clones
- Subtle purple/blue tint overlay for anime aesthetic
- Optional: slight delay (50-100ms) between clones for staggered appearance

**Smoke Poof Effect:**
- CSS/canvas particle system: expanding circles with blur
- Gray/white color, fading opacity
- 5-7 particles per clone spawn point

**Visual Feedback UI:**
- Small indicator in corner showing current detected gesture
- Progress bar showing "charge level" during hold phase
- "KAGE BUNSHIN!" text flash when jutsu completes

## Reset & Dismiss Logic

**Ending the Jutsu Experience:**

| Action | Trigger | Result |
|--------|---------|--------|
| **Dismiss clones** | Wave hand across face (classic Naruto gesture) OR click "Reset" button | Poof animation (reverse), clones fade out, return to camera-only view |
| **Auto-timeout** | No hand detected for 5 seconds | Clones slowly fade out, ready for next sequence |
| **Re-cast** | Perform new sequence while clones active | Dismiss current clones with poof, spawn new ones |

**State Management:**
```
IDLE → DETECTING_SEQUENCE → CHARGING → CASTING → CLONES_ACTIVE → DISMISSING → IDLE
```

**Session Flow:**
1. App loads → Camera starts → IDLE state
2. User begins hand signs → DETECTING_SEQUENCE
3. Sequence complete, hold detected → CHARGING (progress bar fills)
4. Charge complete → CASTING (spawn animation plays)
5. Clones visible → CLONES_ACTIVE (user plays with clones)
6. Dismiss gesture or timeout → DISMISSING → back to IDLE

## Project Structure

```
jutsuCam/
├── index.html          # Main entry, canvas + UI elements
├── styles.css          # Layout, animations, UI styling
├── js/
│   ├── main.js         # App initialization, state machine, game loop
│   ├── handTracker.js  # MediaPipe setup, landmark extraction
│   ├── gestures.js     # Hand sign detection rules
│   ├── sequenceDetector.js  # Sign sequence + timing logic
│   ├── cloneManager.js # Clone spawn, positioning, lifecycle
│   ├── effects.js      # Smoke particles, flash, text overlays
│   └── audio.js        # Sound effect loading and playback
├── assets/
│   ├── sounds/
│   │   └── poof.mp3    # Spawn/dismiss sound effect
│   └── images/
│       └── smoke.png   # Optional: smoke particle sprite
└── docs/
    └── plans/
        └── 2026-02-13-shadow-clone-design.md  # This design doc
```

**External Dependencies:**
- MediaPipe Hands (CDN)
- No build tools needed - pure vanilla JS

## Implementation Phases

**Phase 1: Foundation** (~1-2 hours)
- Set up HTML/CSS canvas layout
- Integrate MediaPipe Hands
- Display webcam feed + hand landmarks overlay
- Basic gesture detection (is hand open/closed?)

**Phase 2: Core Mechanics** (~2-3 hours)
- Implement gesture recognition (Cross, Ram, Hold)
- Build sequence detector with timing
- Add charge meter UI
- Wire up state machine

**Phase 3: Clone Magic** (~2-3 hours)
- Clone spawning and positioning
- Mirror video feed to clone positions
- Apply transparency/tint effects
- Spawn animation timing

**Phase 4: Polish** (~1-2 hours)
- Smoke particle effects
- Sound effects integration
- Dismiss gesture/wave detection
- Text overlays ("KAGE BUNSHIN!")