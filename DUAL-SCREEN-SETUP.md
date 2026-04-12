# Focus Frenzy - Dual Screen Setup Guide

## Overview
Focus Frenzy is now configured to run on **two separate physical TV screens** that are perfectly synchronized together. Each screen shows a different task for each team, creating an immersive dual-screen experience.

## Quick Start

### Option 1: Using the Launcher (Recommended)
1. Open `launcher.html` in your browser
2. Click **"LAUNCH BOTH SCREENS"**
3. Two windows will open automatically
4. Drag each window to its respective TV/monitor
5. Press **F11** on each window to enter fullscreen
6. Start the game from either screen!

### Option 2: Manual Launch
Open these URLs in separate browser windows:
- **Screen A (Left TV):** `http://localhost:8000/index.html?screen=left`
- **Screen B (Right TV):** `http://localhost:8000/index.html?screen=right`

## Screen Layout

### Screen A (Left TV) - Team A
- **Round 1:** Memory Match (Teal theme)
- **Round 2:** Word Search (Teal theme)
- Shows: "📺 SCREEN A" indicator in top-left

### Screen B (Right TV) - Team B
- **Round 1:** Word Search (Purple theme)
- **Round 2:** Memory Match (Purple theme)
- Shows: "📺 SCREEN B" indicator in top-right

## How Synchronization Works

The screens use **BroadcastChannel API** to communicate. They automatically sync:
- ✅ Game start/stop
- ✅ Timer countdown (synced every 5 seconds)
- ✅ Round transitions
- ✅ Task switching overlay
- ✅ End screen and replay

**Important:** Both screens must be on the same computer/browser for sync to work.

## Setup Instructions for Two TVs

1. **Connect both TVs** to your computer (via HDMI, DisplayPort, etc.)
2. **Extend your display** (not mirror) in Windows Display Settings
3. **Open the launcher** page
4. **Launch both screens** using the launcher
5. **Drag Screen A** window to the left TV
6. **Drag Screen B** window to the right TV
7. **Press F11** on each window for fullscreen
8. **Click "TAP TO START"** on either screen to begin!

## Keyboard Shortcuts (in launcher)
- **1** - Launch Screen A only
- **2** - Launch Screen B only
- **Space** - Launch both screens

## Testing Before Your Event

### Test the sync:
1. Launch both screens side-by-side on your main monitor
2. Start the game on one screen
3. Verify both screens start together
4. Check that the timer counts down in sync
5. Verify task switching works on both screens

### Test on actual TVs:
1. Set up your two TVs as described above
2. Run a full game session
3. Test F11 fullscreen on each screen
4. Verify visibility from viewing distance

## Troubleshooting

### Screens not syncing?
- Make sure both windows are from the same browser (don't mix Chrome + Firefox)
- Refresh both windows
- Check that BroadcastChannel is supported in your browser

### Can't see the full screen?
- Press F11 to enter fullscreen mode
- Adjust browser zoom (Ctrl+0 to reset, Ctrl+- to zoom out)
- The game auto-scales to fit your screen

### Timer is drifting?
- The screens sync every 5 seconds
- Small drift (1-2 seconds) is normal
- Refresh both screens to reset

### One screen is blank?
- Check the URL has `?screen=left` or `?screen=right`
- Make sure you dragged the right window to the right TV

## Technical Details

- **Resolution:** Each screen is 1920x1080 (Full HD)
- **Sync Method:** BroadcastChannel API (browser-to-browser communication)
- **Theme Colors:** Screen A = Teal (#4ECDC4), Screen B = Purple (#C080D8)
- **Timer:** Syncs every 5 seconds to prevent drift
- **Audio:** Each screen plays its own sound effects

## Original Single-Screen Mode

To use the original single wide-screen mode:
- Simply open `index.html` without any URL parameters
- Or use: `http://localhost:8000/index.html`

---

**Enjoy your dual-screen Focus Frenzy experience!** 🎮✨
