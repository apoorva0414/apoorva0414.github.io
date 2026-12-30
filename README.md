# apoorva: the night trail

My career story as one walk through a misty forest at night, ending on a summit at dawn. A plain static site: no build step.

## Look at it on your own computer
The page has to be served, not opened by double-clicking. In this folder, run:

```
python3 -m http.server 8765
```

Then open one of these:

- `http://localhost:8765` is what visitors see.
- `http://localhost:8765/?preview` also shows everything that isn't ready yet, with placeholders.
- `http://localhost:8765/?plain` is the version without 3D, for people whose device can't show it or who prefer reduced motion.
- Add a stop's name to go straight there, for example `http://localhost:8765/#rain`.

## What to edit
| To change | Edit |
|---|---|
| Photos on the climb, Langkawi, the bag, my trips, the wishes in the notebook (and the ones crossed out) | `content.js` (notes in the file explain each line), with pictures in `photos/` |
| Any other words | `index.html`: each stop is one `<section>`, in walking order |
| Email | `index.html` (search for the address: it's in the Get in touch panel) and `EMAIL` near the top of `trail.js` |

The contact form opens the visitor's own email app. To send straight from the page instead, make a form at formspree.io and add `action="https://formspree.io/f/your-form-id" method="POST"` to `<form id="contactForm">`.

## How it's put together
- `index.html`: every word on the site
- `trail.css`: the look of the text
- `trail.js`: moving between stops, going back, the progress marker, the panels and the form
- `fill.js`: weaves `content.js` into the walk
- `forest.js`: the 3D world, using three.js (our own copy, in `vendor/`)
- `bag.js`: the backpack and what comes out of it
- `assets/bag/`: pictures of the bag's objects, for the version without 3D
