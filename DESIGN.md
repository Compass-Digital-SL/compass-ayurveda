# Lilywick design notes

A fictional ayurveda house in Colombo, made by Compass Digital as a showcase. Batch 3 lane: every page has its own fonts, colours, story, nav and form.

## Tokens

| Token | Value | Use |
| --- | --- | --- |
| `--ground` | `#3A120C` | very dark earth red, the page ground |
| `--ground-deep` | `#260B07` | stage, fog, footer |
| `--text` | `#F6E9DF` | body text |
| `--text-2` / `--text-3` | `#DCC1B2` / `#C09F91` | secondary text |
| `--lily` | `#A497FF` | the one UI accent: blue water lily violet |
| `--lily-deep` | `#7C6EF0` | pressed accent |
| `--flame` | `#F2B25A` | lamp light only (lit rings in the nav, 3D flames) |

Gold and brass appear only as light and metal inside the 3D scene. Earlier pages already own brass (yacht), ochre (safari) and saffron (restaurant) as their accents, so the UI accent here is violet.

- Display: Rozha One 400. Headlines, ring numbers, the wordmark.
- Body: Sora 400 and 600.
- Spacing: an 8 px base. Chapters are 200svh tall (the centre 150svh) under `.has3d`.
- Motion: camera eases between 13 keys; nothing snaps. Reduced motion shows the still layout and the lotus already open.

## Story

A visit is a ritual of five rings walked inward: the lamp at the door, a first talk, herbs ground in front of you, warm oil, a quiet room, then the still water at the centre. The 3D camera starts top-down over a brass mandala, spirals in and down, lights each ring's clay lamps, and pushes into that ring's photo petal. Oil drops fall into the central pool. It is not a "one day" story; time of day plays no part.

## Parts

- Hero: circular running type around the lily photo, with the ring lines behind it.
- Nav: the ring map. A top-right button of five nested rings shows where you are (lit rings, current ring in violet). It opens a full-screen ring map with each stop on a ring.
- Gallery: "The house, in six petals", a CSS 3D lotus whose photo petals open as you scroll. Each petal opens a viewer.
- Form: ola-leaf strips. One field per strip; each strip is tied onto a bundle as you go, and the last step builds a WhatsApp or email message. No payment, no health details asked.

## Do and don't

- Do keep the still layout (`:root:not(.has3d)`) complete: it is what phones without WebGL and reduced-motion users see.
- Do keep sample sessions labelled as sample and keep "not medical advice".
- Don't add prices, cures, outcomes, reviews or ratings.
- Don't reuse this page's fonts, violet accent, ring story, ring-map nav or ola-leaf form on another Compass Digital page.
