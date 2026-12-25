---
name: Afiş
description: Local signage control for restaurants, cafes and bars
colors:
  stage-black: "#000000"
  white: "#ffffff"
  ground: "#0e0e10"
  panel: "#161618"
  field: "#1f1f22"
  raised: "#2a2a2f"
  raised-hover: "#37373d"
  hairline: "#26262a"
  hairline-strong: "#4a4a52"
  ink: "#f3f3f4"
  ink-soft: "#a8a8af"
  ink-faint: "#8b8b92"
  on-light: "#111113"
  live-green: "#35c46a"
  frozen-amber: "#f0b53d"
  playhead-red: "#ff453a"
  delete-text: "#ff8a80"
  delete-fill: "#d3302a"
  light-ground: "#f0f0f2"
  light-panel: "#ffffff"
  light-tile: "#ebebee"
  light-raised: "#dfdfe4"
  light-raised-hover: "#cfcfd6"
  light-hairline: "#dadae0"
  light-hairline-strong: "#aeaeb7"
  light-ink: "#16161a"
  light-ink-soft: "#52525a"
  light-ink-faint: "#63636c"
  light-live-green: "#1c9a4b"
  light-frozen-dot: "#d98a00"
  light-frozen-text: "#875800"
  light-playhead-red: "#d92d20"
  light-delete-text: "#b3261e"
typography:
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  subtitle:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "0.90625rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "0.90625rem"
    fontWeight: 400
    lineHeight: 1.45
  small:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.45
  name:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.45
  button:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.2
  micro:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.2
  code:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "1.625rem"
    fontWeight: 600
    letterSpacing: "0.3em"
rounded:
  track: "3px"
  thumb: "4px"
  inner: "6px"
  control: "8px"
  segmented: "9px"
  row: "10px"
  switch: "11px"
  sheet: "16px"
components:
  button:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-hover:
    backgroundColor: "{colors.raised-hover}"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-light}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-delete:
    textColor: "{colors.delete-text}"
    rounded: "{rounded.control}"
    height: "36px"
  button-delete-armed:
    backgroundColor: "{colors.delete-fill}"
    textColor: "#ffffff"
  input:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "6px 10px"
    height: "36px"
  segmented:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.segmented}"
    padding: "3px"
  segmented-selected:
    backgroundColor: "{colors.raised-hover}"
    textColor: "{colors.ink}"
    rounded: "{rounded.inner}"
---

# Design System: Afiş

## Overview

**Creative North Star: "The control room"**

The panel is a dark room with the TVs switched on; in the light theme it is the same room by day. The only bright, colourful things in it are the pictures the TVs are showing; the interface around them is grey, quiet and flat. One TV gets the stage with its transport controls and its strip of content below. All TVs together get a wall, with the day's plan underneath.

It is a working tool used in a hurry, so it uses controls people already know from video players and editing software: play, pause, seek, a strip of clips, a playhead.

This system covers the admin panel (`public/yonetim`) and the TV's pairing and playback bar (`public/tv`). The boards shown to guests (`public/ortak/pano.css`) have their own templates, fonts and palettes and must not inherit anything from here.

**Key characteristics:**
- Dark by default, with a light theme and an automatic setting (Kurulum, Görünüm), remembered per device
- Colour only reports state
- The system font everywhere, no display face
- Flat surfaces separated by tone
- Real, live board previews instead of icons or illustrations

## Colors

Near-neutral greys with a faint cool cast, and three signal colours. The values below are the dark theme.

### Neutral
- **Stage black** (#000000): behind a TV picture, never as a page background.
- **Ground** (#0e0e10): page background and the area around a stage.
- **Panel** (#161618): side lists, settings panel, notes.
- **Field** (#1f1f22): inputs and segmented controls.
- **Raised** (#2a2a2f), **Raised hover** (#37373d): buttons, selected rows, clips.
- **Hairline** (#26262a) and **Hairline strong** (#4a4a52): dividers and input borders.
- **Ink** (#f3f3f4), **Ink soft** (#a8a8af), **Ink faint** (#8b8b92): text. All three reach 4.5:1 on Ground and Panel.

### Signals
- **Live green** (#35c46a): this TV is on air.
- **Frozen amber** (#f0b53d): frozen, blacked out, sold out.
- **Playhead red** (#ff453a): the playhead and the current time.
- **Delete** (#ff8a80 as text, #d3302a filled once armed).

### Light theme
The same roles with the tones turned over: a pale grey Ground, white Panel, and Raised a step darker than both. The primary button, the current block and the notice are near-black. Inputs and the chosen half of a segmented control are white. Signals are darker so they hold on white; the amber fill behind "Karart" and "Tükendi" stays the same in both.

`public/yonetim/gorunum.js` runs in the `<head>` and sets `data-tema` on `<html>` before the first paint. The TV page never loads it.

### Named Rules
**The Signal Rule.** A colour appears only when it reports a state. The primary button is black or white, never coloured.

**The Picture Rule.** Anything that sits on a picture (transport buttons, duration badge, studio selection frame) keeps the dark values in both themes, because the picture underneath does not change. Those selectors share the token block with `:root` at the top of `panel.css`.

**The Role Rule.** Write a role (`--alan`, `--yuzen`, `--sari-z`), never a colour value, in a component. A value with no role breaks in the other theme.

## Typography

**Font:** the platform's own UI font. No downloads, no fallback flash.

### Hierarchy
- **Title** (700, 1.1875rem, 1.2, -0.015em): page and panel titles, category names.
- **Subtitle** (600, 0.90625rem): groups inside a panel.
- **Body** (400, 0.90625rem, 1.45): everything else.
- **Name** (600, 1rem): a TV's name on the wall.
- **Small** (400, 0.8125rem): durations, counts, hints.
- **Micro** (400, 0.75rem): rail labels, times above the strip and the day plan.
- **Code** (600, 1.625rem, 0.3em): the four-digit pairing code. Sign-in and waiting-TV codes sit just under it at 1.25 to 1.375rem.

Digits that change or line up (times, durations, prices, codes) use tabular figures. Inputs are 16px on touch devices so phones do not zoom in.

## Layout

- A 76px rail with labelled icons on the left; below 860px it becomes a bottom bar with five entries and a sheet for the rest.
- Ekranlar and Akışlar: list, stage, settings panel. The settings panel sits beside the stage on wide windows, slides over it below 1240px and fills the screen on a phone.
- The stage keeps the TV's own shape, 16:9 or 9:16.
- Clip width follows duration, between 112px and 300px.
- Pages use 20px side padding, 16px on a phone. Dividers separate groups; boxes are not nested.
- Checked from 360px to 1440px with long, unbreakable names.

## Elevation & Depth

Tone does the work: Ground, Panel, Field, Raised. The only shadow is for things that float over the page.

**Shadow vocabulary:** `0 12px 32px -8px rgba(0, 0, 0, 0.7)`, or `rgba(18, 18, 26, 0.32)` in the light theme, for notices, sheets and the panel when it covers the stage.

## Shapes

8px for controls, 6px for clips and the buttons inside a segmented control (whose shell is 9px so the corners run parallel), 10px for list rows and popovers, 4px for pictures, 16px on the top corners of a phone sheet. Board pictures have no border in the dark theme; in the light one, small pictures get a 1px line at 10% black so pale boards keep their edge.

## Components

### Buttons
One pair: full contrast for the page's main action (white on dark, near-black on light), grey for the rest. Text-only for low-stakes actions. Pressing scales to 0.97. On touch devices they are 44px tall.

### Delete
Press once and the button fills red while a small bubble next to it asks the question; press again to delete. The button never changes size.

### Segmented control
For two to five choices that are always visible, such as Yatay/Dikey or Tek/Hepsi.

### Clip strip
Content in play order, each clip as wide as its duration. Inside a clip the content repeats as whole 16:9 frames, the first drawn and the rest copied, like an editing timeline; the frame box never widens its clip. Drag to reorder; on touch, hold first. The playhead runs across the strip in step with the TV.

### TV transitions
Twelve ways in, grouped in the picker by family: fades (soft, through black), slides from four sides, pushes, wipes, and zooms in and out, plus none. Each one moves only transform and opacity, and the new item arrives in 650 to 900ms; slides, pushes and wipes use `cubic-bezier(0.32, 0.72, 0, 1)`. Under reduced motion every one becomes a fade. Changing the picker or pressing İzle plays the previous item and then this one for seven seconds: in the stage, or inside the settings panel when the panel covers the stage.

### Day plan
One row per TV from 00:00 to 24:00, one block per playlist. The current block is white (near-black in the light theme) and a red line marks the time.

### Notices
A full-contrast pill at the top centre, or above the bottom bar on a phone.

### Motion
State changes only, 140 to 280ms, `cubic-bezier(0.23, 1, 0.32, 1)`; sheets use `cubic-bezier(0.32, 0.72, 0, 1)`. Nothing animates when a page opens. Reduced motion removes the movement.

## Do's and Don'ts

### Do:
- **Do** show the real board or photo wherever content is named.
- **Do** write short, plain Turkish that says what will happen: "Ekranı bağla", "TV'de göster".
- **Do** keep a half-filled form, the scroll position and the focus when another device changes the data.
- **Do** hide hover-only controls behind `(hover: hover) and (pointer: fine)` and give touch another way in.

### Don't:
- **Don't** add gradients, glows, tinted shadows or a second accent colour.
- **Don't** put small caps labels above headings or cards inside cards.
- **Don't** load a font, script or image from the internet.
- **Don't** restyle the guests' boards from the panel's stylesheet.
