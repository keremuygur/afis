# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: zero-dependency Node.js server (built-in modules only, no npm install, no internet) serving plain HTML/CSS/JS. Chosen because the business must run fully offline on one Windows PC and TVs must open it from a browser over the local network.

## Users

- **Owner / manager** of a cafe, restaurant or bar. Sets up screens once, edits prices and menus, uploads photos and videos, plans what plays when. Uses the admin panel on the server PC or on a phone on the same Wi-Fi, usually in a hurry between services.
- **Staff** occasionally flip a screen to a campaign ("happy hour now") or mark an item as sold out.
- **Guests** never touch it: they read the TV screens from a distance, often standing in a queue or at the bar.

## Product Purpose

Turn ordinary TVs into digital menu and advertising boards with minimal intervention. One PC on the local network acts as the server; every TV opens a web address (or the open port) once and then plays forever: menus, photos and videos in a loop, with transitions, on a schedule. Success means the owner changes a price on the phone and every TV shows it within seconds, without anyone walking to a TV.

## Positioning

Fully local: no cloud account, no subscription, no data leaves the building. Menus are live web renderings from one shared menu catalog, so a price lives in exactly one place.

## Operating Context

- Server: a Windows PC in the back office, started with a double-click launcher, left running.
- TVs: mixed devices (old Smart TV built-in browsers, Android TV boxes, Fire Stick, mini PCs). Landscape or portrait mounting, sometimes a portrait-mounted TV whose device still outputs landscape.
- No sound needed. Content is fixed menus, still photos and silent videos.

## Capabilities and Constraints

- Screen creation and pairing (TV shows a code, admin binds it), landscape/portrait plus rotation.
- Fixed menu templates with color palettes and custom colors; business logo with background removal.
- Shared menu catalog (categories, items, prices with size variants, tags, sold out).
- Media library (image, video upload).
- Playlists with per-item duration and transitions; schedules (time of day, weekdays).
- Live control: see what each screen plays, next/reload/identify/blackout, push an item now.
- Must never contact the internet. No external fonts, CDNs, analytics or update checks.
- Must survive the server restarting and TVs losing Wi-Fi (TVs keep looping their last known content).

## Brand Commitments

None yet: each business brings its own name, logo and colors. The tool itself stays neutral so the business brand leads on the TVs.

## Evidence on Hand

No real menus, photos or logos supplied. Sample content (mixed cafe/bar/restaurant) is synthetic demonstration data, labelled as sample, to be replaced by the business.

## Product Principles

1. Set up once, then hands off: every TV-side action must be avoidable.
2. One source of truth: a price or item is edited in one place and shows everywhere.
3. The guest's distance reading wins on the TV: legibility over decoration.
4. Offline is the normal state, not a fallback.
5. Fast for a busy owner on a phone: common edits in two taps.

## Accessibility & Inclusion

Turkish UI. Admin usable on a phone (touch targets ≥ 44px). TV boards legible at several meters (large type, strong contrast in every palette).
