# Changelog

The current version is shown in the bottom-right corner of the app.

## v1.31
- "Talk to me" understands you much better: your voice is now always turned into text by Whisper (free, via the Cloudflare helper) instead of the browser's own speech recognition. It is recorded in pieces cut at your natural pauses, so each piece is a whole sentence, and Whisper is told your life area names so it spells them right
- On computers you still see a live grey caption while you talk; the proper text replaces it a moment later. If the helper can't turn speech into text, the caption is used instead
- Tidy-up when you press Stop: the helper reads your whole voice note again in one go, applies any corrections ("make that a 5k", "scratch that"), puts each thing in the right place, and rewrites it as a short clear phrase. The live results are replaced by the tidied ones, and one Undo takes back the whole voice note
- Typed or pasted text and uploaded voice notes are also read in one go
- The panel now sits exactly where the editing panel is, so opening it never moves or resizes the poster
- Clicking "Talk to me" again closes the panel (the button stays highlighted while it is open)
- Tidier panel: one full-width record button, the timer on one line, and evenly sized buttons that line up
- cloudflare-worker.js: Whisper gets a voice-activity filter and hints, and /interpret has a new "whole voice note" mode. Paste it into the Cloudflare dashboard again to turn these on. Until then the app still works, without the tidy-up step

## v1.30
- The app now uses the picture and voice helper's current address (the old Cloudflare address stopped working). Pictures, voice notes and the smart helper all work again
- The simple backup reader (used only when the smart helper is down) understands more: "call it …" sets the title, "my name is …" signs the poster, and "… run a 10k and I'll feel strong" is split into a goal and a feeling. In all five languages
- Tested with the real helper: voice notes in English and Spanish are turned into text and fill in the wheel

## v1.29
- New "🎙 Talk to me" button (top bar on desktop; microphone at the top right on phones). Just talk about your goals and the wheel fills itself in as you speak
- Live: each sentence goes on the wheel a moment after you say it. On a computer the panel sits beside the wheel and each change lights up; on a phone the close-up wheel turns to the part being filled in
- Change things as you go, just by saying so: "change that to a 5k", "delete the one about jogging", "scratch that". There is also an Undo button, and a list of every change
- Say it all in one go or bit by bit: record as many voice notes as you like. You can also upload a voice note, or type or paste text instead
- New life areas are added when something doesn't fit the existing ones, up to 10
- Limits are explained: up to 3 minutes per voice note (with a countdown for the last 15 seconds), voice note files up to 15 MB, a message when the wheel is full (10 sections), and a message when something is too long to fit in its ring
- Works in all five languages, and the tour has a new step for it
- Live speech-to-text uses the browser's own free speech recognition (Chrome, Edge, Safari). In other browsers, and for uploads, your voice is turned into text by the free Cloudflare helper (Whisper)
- The free Cloudflare helper (Llama) works out what goes where. If it isn't available, a simple built-in reader fills in what it can and says so
- cloudflare-worker.js: two new free routes, /transcribe and /interpret. Paste it into the Cloudflare dashboard to turn on the smart helper. Pictures work as before

## v1.28
- AI collage can no longer fail with "The picture service didn't respond". Each picture now tries four free engines in turn, with no keys or sign-in:
  1. The Cloudflare picture service (best pictures)
  2. The public FLUX.1 [schnell] demo on Hugging Face (good pictures; small free allowance per visitor)
  3. Pollinations (simpler pictures; one at a time, waits and retries when busy; its name in the corner is cut off)
  4. Drawn by the app itself: soft colours of the life area, a picture symbol that matches the goal, and the goal in handwriting. This always works, so the collage always finishes
- An engine that fails twice is skipped for the rest of that collage, so backups kick in quickly
- If the app had to draw some pictures itself, a short message says so and suggests "Make a new one" later
- Pictures are downloaded as data, so the finished collage can always be saved as one file
- cloudflare-worker.js: now tries five Cloudflare models in turn (FLUX.2 klein, FLUX.1 schnell, SDXL Lightning, DreamShaper 8 LCM, SDXL). Paste it into the Cloudflare dashboard to use it

## v1.27
- Language flag moved to the top left: first item in the top bar on desktop, and to the left of "Fill in / Whole poster" on phones. Its menu opens from the left

## v1.26
- Languages: English, Spanish, French, Portuguese and Greek. A small flag button switches language (top-right on desktop; beside "Fill in / Whole poster" on phones). The choice is remembered, and the page also follows the browser's language on a first visit
- Everything is translated: buttons, menus, editing window, messages, both tours, the poster (title, legend, Signed, Date, ring placeholders, life area names), the example wheel and the collage window. Dates use the local style
- Default title and life area names switch language with the page; anything you typed yourself is kept
- Shareable links open in a set language: add ?lang=es, ?lang=fr, ?lang=pt or ?lang=el to the address
- Greek uses matching fonts that include Greek letters (Manrope, GFS Didot, Playpen Sans); they only download when needed
- Exported file names follow the language (Greek names are spelt in Latin letters)
- Long signed names and dates now shrink to fit their line instead of running over
- Export menu widens for longer labels on desktop; the ticked size in the size list now lines up properly
- The AI picture prompt stays in English (the picture maker understands English best); goals can be written in any language

## v1.25
- Browser tab icon: a small colour wheel with the pink heart, matching the poster (SVG, plus PNG and Apple home-screen versions)

## v1.24
- The poster date now shows today's date every time the page loads, unless the person has picked a date themselves (a picked date is kept)

## v1.23
- Sections can be removed again: "Remove this section" in the editing window (and "Remove section" on phones). The wheel redraws with fewer, larger slices; at least 3 sections stay
- Removal lasts for this visit only: everything, including text, is still saved, so refreshing the page brings all sections back. ⋯ → "Restore removed sections" brings them back straight away

## v1.22
- Background colour control moved to the poster's bottom-right corner, labelled "Background colour"
- Reset button next to it (shown once the background has been changed) returns to the original colour; also under ⋯ on phones

## v1.21
- Background colour wheel is back (bottom-left corner of the poster, colour version only)
- Every poster colour now adapts to the chosen background: light backgrounds get dark text, dark backgrounds get light text and deeper slice colours; all text is checked for contrast (at least 4.5:1) and adjusted automatically

## v1.20
- Removed the poster background colour picker (desktop and phone); posters use the standard background again

## v1.19
- Background colour is now a single small colour wheel in the poster's bottom-left corner (colour version only); the palette pill is gone. Phones keep the choices under ⋯

## v1.18
- Poster background palette (colour version only): small palette in the bottom-right on desktop, and under ⋯ on phones; 8 soft presets plus a rainbow picker for any colour. The wheel's tints blend with the chosen background, and exports use it too

## v1.17
- cloudflare-worker.js upgraded to FLUX.2 [klein] 4B (better prompt following), with automatic fallback to Flux Schnell; accepts picture sizes
- Collage requests now send the picture size for each tile
- One-click demo links: #collage-demo (desktop) and #collage-demo-phone build the example collage automatically

## v1.16
- AI collage rebuilt:
  - Pictures now show the goal itself (objects, place, activity) instead of generic portraits; goals are no longer quoted, so no stray text
  - Cartoon style by default; storybook, 3D animated, watercolour and realistic photo also available
  - All pictures are blended into one seamless collage with soft, overlapping edges (no more separate polaroids)
  - ⚙ next to each collage item in the Export menu opens the settings: style, editable prompt (with reset), optional life area names

## v1.15
- Fixed the gap in the "Show Example" label and capitalised Example

## v1.14
- AI collage connected to the free Cloudflare Workers AI picture service: fast, no sign-in, three pictures made at a time

## v1.13
- Dedicated phone tour (12 steps) covering the close-up wheel, area arrows, ring tabs, text box, Next/Back, title/signature/date, Whole poster, example, Export and More
- Goals, Steps and Feelings colour-coded (blue, orange, pink) on phone tabs and text box, and on the desktop editor labels
- Phone buttons coloured: area arrows match the area colour, Next is green, Fill in / Whole poster switch is blue

## v1.12
- New phone interface (desktop unchanged):
  - "Fill in" view: a close-up of the current slice that turns as you move around the wheel, with one text box at a time
  - Goals / Steps / Feelings tabs, Next and Back, ‹ › to change area, swipe the wheel to jump between areas, tap a ring to go straight to it
  - "Whole poster" view shows everything at a glance; tapping a slice jumps back to filling it in
  - Title, signature and date links under the card
  - Output format and colour choices moved into the ⋯ menu on phones
  - First-time phone visitors start with the Phone output format
- Tour adapts to phone or desktop

## v1.11
- Exported files are named after the person (signed name, or the name in a title like "Maria’s Goals") and include the size, e.g. grant-rogers-goal-wheel-desktop-1920x1080.png
- Export and ⋯ menus sit slightly lower, with a gap below the top bar

## v1.10
- The editing window hides while the Export (or ⋯) menu is open and comes back when it closes
- Example wheel is titled "Sam’s Goals"
- Shorter first tour step

## v1.9
- Each Export item (desktop wallpaper, phone wallpaper, AI collage desktop, AI collage phone) has a ▾ to pick its size: common PC screen sizes, popular iPhone, Samsung and Pixel models, or a custom size
- Phone layout now adapts to any phone shape, and the phone preview matches the chosen phone
- Removed the duplicate "This is an example" banner above the poster

## v1.8
- Poster fills much more of the screen and sits right next to the editing window
- Editing window is always open on desktop (Hobbies → Goals selected at the start); no close button
- Enter on the last ring moves to the next area
- Example mode shows a short note in the editing window
- Added cloudflare-worker.js: free AI picture service (Cloudflare Workers AI) for the collage

## v1.7
- Larger wheel, legend, signature and date on both desktop and phone; phone wheel moved up
- Removed the "Update on" reminder text
- Toolbar: "✓ Get started" and "Show example" on the left; output format, colour/black & white, Export and ⋯ on the right
- "Colours" label removed
- Version label moved to the bottom-right corner

## v1.6
- "Getting started" (green) replaces "Show me how" and sits far left, followed by Output format, Colours and Show example
- Colour-coded toolbar controls
- The poster no longer moves when the section editor opens
- Tour highlights each part of the wheel in its own arc shape
- AI collage rebuilt: one picture per goal, arranged as a polaroid-style collage, generated from the Export menu (desktop or phone)
- Removed the PDF export, the separate collage button and the hint text under the poster

## v1.5
- Generate AI collage is now one click: no sign-in, the picture appears with a Download button for desktop (landscape) or phone (portrait)
- New cog next to the button (and in the collage window) for style, wording and generator settings
- Puter generators (GPT Image 2, Nano Banana Pro) remain as optional higher-quality choices

## v1.4
- Version number shown in the app

## v1.3
- "Show example" tick box with a filled-in sample wheel (your own wheel is never overwritten)

## v1.2
- "Show me how" guided tour
- Upload a picture of your signature (background removed automatically)
- Life areas can no longer be removed; missing original areas are restored
- Export menu: desktop wallpaper, phone wallpaper, A4 PDF (landscape for Desktop, portrait for Phone)
- Legend headings GOALS, STEPS, FEELINGS; colour legend matches the wheel
- Area names 20% larger

## v1.1
- Single-screen layout with a top toolbar
- Editors open only when you click a part of the poster
- Compact A4-shaped desktop poster; neutral legend

## v1.0
- First release: goal wheel with curved text, colour and black-and-white styles, wallpaper and PDF downloads, AI collage
