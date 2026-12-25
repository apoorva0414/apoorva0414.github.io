/*  EVERYTHING YOU NEED TO FILL IN, IN ONE PLACE

    HOW IT WORKS
      ready: false    Only you can see it, by adding ?preview to the web address.
      ready: true     Everyone can see it.
      Anything not ready is left out, and the walk closes up around it. There is never a gap.

    GOOD TO KNOW
      - Write between the quote marks, and keep the comma at the end of each line.
      - To use a double quote inside your words, put a \ before it:  "She said \"stay\"."
      - Lines that still say "Your ... here" are never shown to visitors, even when ready is true.
      - Pictures go in the folder called "photos". Then write their names here, in quotes, with
        commas between them:   ["langkawi-1.jpg", "langkawi-2.jpg"]
      - If you make a typing mistake, the site still works, and ?preview tells you something is wrong.
      - Anyone can open this file if they know where to look, so keep private things out of it.
*/


/* ------------------------------------------------------------------
   1. THE CLIMB: one human detail for each career chapter
   Optional. One short line that isn't on your CV.
   ------------------------------------------------------------------ */
export const humanDetails = {
  "The spark":      { text: "Your human detail here", ready: false },
  "The steep bit":  { text: "Your human detail here", ready: false },
  "The side path":  { text: "Your human detail here", ready: false },
  "First camp":     { text: "Your human detail here", ready: false },
  "The long ridge": { text: "Your human detail here", ready: false },
  "Then it rained": { text: "Your human detail here", ready: false },
  "The teahouse":   { text: "Your human detail here", ready: false },
  "Base camp":      { text: "Your human detail here", ready: false },
  "The last climb": { text: "Your human detail here", ready: false },
};


/* ------------------------------------------------------------------
   2. THE DETOUR: Langkawi, between Base camp and The last climb
   ------------------------------------------------------------------ */
export const detour = {
  place: "Langkawi",
  note: "Detour: my first solo trip",     // the handwritten line above the name
  photos: [],                             // up to 5
  caption: "Your line here",
  story: "Your story here",
  coffee: "Your coffee here",             // what you drank there. Leave as "" to skip it.
  ready: false,
};


/* ------------------------------------------------------------------
   3. THE BAG: what else is in there
   Visitors see the bag once at least two of these five are ready.
   ------------------------------------------------------------------ */

/* The button that leads from "Get in touch" to the bag */
export const invitation = "That’s the work stuff. There’s more in the bag.";

export const bag = {
  cup: {
    line: "Something I love",
    text: "Your coffee cup story here",
    ready: false,
  },
  sketchbook: {
    line: "Something I’m bad at, and doing anyway",
    text: "Your sketchbook story here",
    drawings: [],                         // scans of your drawings, oldest first: "Attempt 1", "Attempt 2"...
    ready: false,
  },
  passport: {
    line: "Something that changed my mind",
    text: "Your passport story here",
    ready: false,                         // the trips that spread out after it are in part 4
  },
  heels: {
    line: "Something I refuse to give up",
    text: "Your kitten heels story here",
    ready: false,
  },
  list: {
    line: "Something I haven’t done yet",
    text: "Your list story here",
    ready: false,
  },
};

/* The scribbled list. Each line becomes a star at the very end, in this order. */
export const wishes = [
  "See the northern lights",
  "Trek to Annapurna Base Camp",
  "Stand at Machu Picchu",
  "Go to the Azores",
  "Learn a handstand",
  "Try coffee from all over the world",
  "Learn to draw manga",
];


/* ------------------------------------------------------------------
   4. THE PASSPORT'S TRIPS, spread out as postcards
   size: "large" has room for several photos. "small" shows one.
   Visitors see these only once the bag is showing and the passport in part 3 is ready too.
   Every place name also shows on the big postcard near the end, ready or not.
   ------------------------------------------------------------------ */
export const trips = [
  {
    place: "Japan",
    size: "large",
    photos: [],
    caption: "Your Japan line here",
    ready: false,
  },
  {
    place: "Spain",
    size: "large",
    note: "On a GNAM trip",
    moments: [                            // one photo and one line for each city
      { name: "Madrid",  photo: "", line: "Your Madrid line here" },
      { name: "Toledo",  photo: "", line: "Your Toledo line here" },
      { name: "Sevilla", photo: "", line: "Your Sevilla line here" },
    ],
    caption: "Your Spain line here",
    ready: false,
  },
  { place: "Seychelles",  size: "small", photos: [], caption: "Your Seychelles line here",  ready: false },
  { place: "Bali",        size: "small", photos: [], caption: "Your Bali line here",        ready: false },
  { place: "Turkey",      size: "small", photos: [], caption: "Your Turkey line here",      ready: false },
  { place: "Thailand",    size: "small", photos: [], caption: "Your Thailand line here",    ready: false },
  { place: "South Korea", size: "small", photos: [], caption: "Your South Korea line here", ready: false },
];


/* ------------------------------------------------------------------
   5. THE LOOK BACK: the handwritten line on the big postcard
   ------------------------------------------------------------------ */
export const postcard = "Your postcard line here";
