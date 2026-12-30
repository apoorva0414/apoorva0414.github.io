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
   1. PHOTOS ON THE CLIMB: up to four for each stop
   Two hang side by side. With three or four, the prints turn round every few seconds to show the others:
   the 1st and 3rd share one print, the 2nd and 4th share the other.
   Where two texts share a screen there is one larger print, which shows them all in turn.
   They hang from the lantern post. The summit has no photo; the one on the home page is photos/home.jpg.
   "about" is optional: a few words on what the photos show, read aloud to people who can't see them.
   "Then it rained" has no photos on purpose. Langkawi's are in part 2.
   ------------------------------------------------------------------ */
export const climbPhotos = {
  "The spark":                       { photos: ["spark-1.jpg"], about: "", ready: true },
  "The steep bit and The side path": { photos: [], about: "", ready: false },
  "First camp":                      { photos: ["first-camp-1.jpg"], about: "", ready: true },
  "The long ridge":                  { photos: ["long-ridge-1.jpg"], about: "", ready: true },
  "The teahouse and Base camp":      { photos: ["teahouse-1.jpg", "teahouse-2.jpg", "teahouse-3.jpg"], about: "", ready: true },
  "The last climb":                  { photos: ["last-climb-1.jpg", "last-climb-2.jpg", "last-climb-3.jpg"], about: "", ready: true },
};


/* ------------------------------------------------------------------
   2. THE DETOUR: Langkawi, between Base camp and The last climb
   ------------------------------------------------------------------ */
export const detour = {
  place: "Langkawi",
  note: "Detour: my first solo trip",     // the handwritten line above the name
  photos: ["langkawi-1.jpg", "langkawi-2.jpg"],     // one or two
  caption: "I went to slow down. It worked.",
  story: "I lost an hour in a bookshop, swam and read until very tanned, ate amazing rendang at a no-frills roadside stall and found my beach shack for nightly sunsets. On my last night, Chinese New Year celebrations filled the street right outside my hotel. Going solo was easier than I expected, but leaving was bittersweet.",
  ready: true,
};


/* ------------------------------------------------------------------
   3. THE BAG: what else is in there
   Visitors can open the bag once at least two of the four things are ready.
   Things that share a screen: tumbler and ghungroo, passport and trips. The list has one to itself.
   ------------------------------------------------------------------ */
export const bag = {
  tumbler: {
    line: "Something I love",
    text: [                               // one line of quotes for each paragraph
      "Coffee, chai, cocktails: I’m a beverage person, and I’ve bonded with many people over a good one. On hard days, knowing there’s great coffee waiting in the evening steadies me. I love making it as much as drinking it.",
      "Also love anime, especially The Tatami Galaxy, a show all about wondering where another path would have led.",
    ],
    ready: true,
  },
  ghungroo: {
    line: "Something I refuse to give up",
    text: [
      "Early in my career, I thought I had to be very serious, even a bit masculine, to be taken seriously. I’ve learnt better. So I’m keeping my burgundy lipsticks, my new perfumes and my skincare ritual. I learnt Kathak for about five years at school, and I’m finding my way back to it. Cooking is on the comeback list too.",
      "I will also keep laughing far too loudly and dancing to Bollywood songs as if nobody’s watching, even when somebody very much is.",
    ],
    ready: true,
  },
  passport: {
    line: "Something I’m always trying to fill",
    text: "There is always a next trip being planned. Usually more than one.",
    // No "ready" here: the passport appears as soon as one of the trips in part 4 is ready.
  },
  list: {
    line: "Something I haven’t done yet",
    ready: true,
  },
};

/* What is written in the notebook. When something is done, move its line from "wishes" to "done" and it gets crossed out.
   The handwriting shrinks to fit, so new lines can be added to either. */
export const done = [
  "Do a masters abroad",
  "Attend a BTS concert",
  "See cherry blossoms in Japan",
];
export const wishes = [
  "See the northern lights",
  "Trek to Annapurna Base Camp",
  "Learn salsa, then work up to samba",
  "Bake one proper chocolate layer cake",
  "Hear a Ghibli score played by a live orchestra",
  "Buy my parents a house in the mountains",
  "Help at least one underprivileged girl through her education",
  "Build something real that’s all mine, and that people actually use",
];


/* ------------------------------------------------------------------
   4. THE PASSPORT'S TRIPS, one big photo at a time
   A trip can have up to 4 photos: they share one print, the first one largest. With "moments", each has a print of its own. A trip needs at least one photo to show.
   "size" only matters on the simpler page without 3D, where the trips are postcards ("large" has room for several photos).
   ------------------------------------------------------------------ */
/* The photos are shown one at a time, in this order. This is how many seconds each one stays before the next.
   A trip with several photos on one print stays twice as long. After an arrow, a photo stays 4 seconds longer. The pause button stops it. */
export const secondsPerPhoto = 2;

export const trips = [
  {
    place: "Japan",
    size: "large",
    photos: ["japan-1.jpg", "japan-2.jpg", "japan-3.jpg", "japan-4.jpg"],     // up to 4
    caption: "A clear-sky Mt Fuji, okonomiyaki I still love, and the few cherry blossoms that survived the rain.",
    ready: true,
  },
  {
    place: "Spain",
    size: "large",
    note: "On GNAM exchange",
    moments: [                            // one photo and one line for each city
      { name: "Madrid",  photo: "madrid.jpg", line: "Museum days" },
      { name: "Toledo",  photo: "toledo.jpg", line: "Carcamusas, then a very long walk for the whole view." },
      { name: "Sevilla", photo: "sevilla.jpg", line: "Street flamenco" },
    ],
    caption: "Gorgeous art and architecture, even better friends, tinto de verano every other hour.",
    ready: true,
  },
  // Tall photos first (Japan and Spain above, then these two), wide photos after, so the prints change shape only once
  { place: "Thailand",    size: "small", photos: ["thailand.jpg"], caption: "I ate khao soi in Chiang Mai, tried my first boba and finally understood the hype.",    ready: true },
  { place: "South Korea", size: "small", photos: ["south-korea.jpg"], caption: "BTS fan on a K-drama high. Hanbok, barbecue, Busan.", ready: true },
  { place: "Seychelles",  size: "small", photos: ["seychelles.jpg"], caption: "My first trip abroad. No beach has beaten it yet.",  ready: true },
  { place: "Bali",        size: "small", photos: ["bali.jpg"], caption: "My parents’ first trip abroad. Regretted the hike to Kelingking until we saw the waves.",        ready: true },
  { place: "Turkey",      size: "small", photos: ["turkey.jpg"], caption: "Apple tea, baklava, balloons over Cappadocia and the best sunset of my life.",      ready: true },
  { place: "Langkawi",    size: "small", photos: ["langkawi-card.jpg"], caption: "Sunsets from my favourite beach shack.",    ready: true },
];

/* On a small postcard a photo is trimmed to fit. This says which part to keep: how far across, then how far down.
   A photo that isn't listed keeps its middle. Tapping the postcard shows more of it. */
export const keep = {
  "japan-1.jpg": "50% 18%",
  "japan-2.jpg": "70% 78%",
  "japan-3.jpg": "50% 72%",
  "japan-4.jpg": "50% 60%",
  "madrid.jpg": "50% 62%",
  "toledo.jpg": "50% 38%",
  "sevilla.jpg": "50% 30%",
  "south-korea.jpg": "50% 48%",
  "thailand.jpg": "50% 62%",
  "turkey.jpg": "50% 22%",
};
