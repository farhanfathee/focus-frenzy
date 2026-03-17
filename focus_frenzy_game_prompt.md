# Focus Frenzy -- Neurodivergent Interactive Game

Project: Room 2 -- Focus Frenzy\
Target Resolution: **3840 x 1080** (Two 1920x1080 pages side-by-side)\
Platform: Web-based interactive experience\
Input: Touchscreen or Mouse

------------------------------------------------------------------------

# Objective

Create an interactive game demonstrating **task switching and executive
functioning challenges**.

Participants are divided into **two teams**:

-   Team A starts with **Task 1 -- Memory Match**
-   Team B starts with **Task 2 -- Word Search**

After **2 minutes**, both teams are **forced to switch tasks**.

The purpose is to simulate how **task switching disrupts focus**,
reflecting experiences common for neurodivergent individuals.

------------------------------------------------------------------------

# Layout

Total canvas size:

**3840 x 1080**

Split into two sections:

LEFT PAGE\
0 → 1920px

RIGHT PAGE\
1920px → 3840px

Both pages run independently but **share one global timer**.

------------------------------------------------------------------------

# Page Structure

## LEFT SCREEN (1920x1080)

Title:\
**TASK 1 -- MEMORY MATCH**

Game mechanic: Match **picture cards with text cards**.

Grid layout: **4 x 4 grid (16 cards)**

Card types:

-   8 picture cards
-   8 text cards

Example pairs:

Apple ↔ Image of Apple\
Car ↔ Image of Car\
Dog ↔ Image of Dog\
Tree ↔ Image of Tree\
Sun ↔ Image of Sun\
Book ↔ Image of Book\
Chair ↔ Image of Chair\
Fish ↔ Image of Fish

Interaction:

Tap / click to flip card.

Rules:

If picture matches correct text → remain revealed\
If incorrect → flip back after **1 second**

Goal:

Match all pairs.

Visual Style:

Large cards\
High contrast\
Minimal animation\
Soft calming colors\
Clear readable fonts

------------------------------------------------------------------------

# RIGHT SCREEN (1920x1080)

Title:\
**TASK 2 -- WORD SEARCH**

Game mechanic: Find hidden words in a letter grid.

Grid size:

**12 x 12 letters**

Font:

Use **dyslexia-friendly font (OpenDyslexic or similar)**.

Words to find:

FOCUS\
BRAIN\
TASK\
ATTENTION\
THINK\
MEMORY\
LEARN\
SWITCH\
MIND\
ENERGY

Word placement:

Horizontal\
Vertical\
Diagonal

Interaction:

Drag across letters to select a word.

Correct selection:

Highlight the word\
Mark it completed in the word list

Goal:

Find all **10 words**.

------------------------------------------------------------------------

# Global Timer

Display timer at the **top center across both screens**.

Timer duration:

**2 minutes countdown**

When timer reaches zero:

Display overlay message:

**"Switch Tasks!"**

Then swap the games:

Left screen → Word Search\
Right screen → Memory Match

Timer resets to **2:00**.

------------------------------------------------------------------------

# End Condition

After the second timer finishes:

Display final screen across both displays:

**"Did switching tasks make it harder to focus?"**

Explanation text:

Executive functioning is about how the brain manages attention and task
switching.\
For many neurodivergent individuals, frequent switching can make tasks
more challenging.

Encourage reflection on how the experience felt.

------------------------------------------------------------------------

# Accessibility Requirements

Design must support neurodivergent users:

Large UI elements\
Low visual clutter\
Clear instructions\
Gentle transitions\
Readable typography\
Colorblind-safe palette

Avoid:

Fast flashing animations\
Overwhelming visual effects

------------------------------------------------------------------------

# Visual Style

Modern exhibition style.

Suggested colors:

Soft teal\
Neutral background\
High contrast interactive elements

Fonts:

Headings → Bold sans-serif\
Word search → OpenDyslexic

------------------------------------------------------------------------

# Technical Requirements

Single **HTML application**.

Use:

HTML\
CSS\
JavaScript

Must run:

Offline\
On touchscreen kiosk\
On large displays / LED walls

No responsive layout required (fixed 3840x1080 canvas).

------------------------------------------------------------------------

# Optional Enhancements

Sound feedback for correct matches\
Subtle animation when a word is found\
Progress indicator\
Confetti when game completed

------------------------------------------------------------------------

# Deliverables

Provide:

index.html\
style.css\
script.js

All files must work together with **no external dependencies**.

------------------------------------------------------------------------

# Important

The game must:

1.  Run smoothly on touchscreen displays
2.  Be understandable within seconds
3.  Work reliably in exhibition environments
4.  Clearly separate the two tasks visually
