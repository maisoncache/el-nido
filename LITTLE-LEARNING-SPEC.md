# Little Learning — spec for review

His drawing, read back. Nothing here is built yet. Mark it up and I'll build what survives.

---

## 1. What he drew

```
  < Little Lernig >          ← title, underlined
  ┌─────────────────┐
  │   < Sience >    │        ← a category, in angle brackets
  └─────────────────┘
   ┌───────┐ ┌───────┐
   │ SPACE │ │BIOLOGY│
   └───────┘ └───────┘
   ┌───────┐ ┌───────┐
   │GEOGRAFY│ │CEMISTRY│
   └───────┘ └───────┘
   ┌───────┐
   │ + MAKE│               ← he wants to add his own
   └───────┘
```

Two things I want to call out, because they're his ideas and they're good ones:

**He wrote his categories in angle brackets.** `<Sience>`. He's copying the shape of
HTML from watching this stuff get built. I want to make that the actual look of the
thing — category headings rendered as `<Science>` in a code font, in a colour that
says "this is a tag". It's his design language and it costs nothing to honour.

**The `+ Make` box.** He doesn't just want to read, he wants to add. That's the same
instinct behind Make a Cartoon, Make an AI and the HappiShows studio. I'd treat this
as a headline feature, not a nice-to-have.

---

## 2. Where it sits on the hub

The hub already has **39 cards**, and a lot of them cover these exact topics:

| His subject | Games already on the hub |
|---|---|
| Space | The Space Out There, Night Sky, Voyager, Starlight, Grand Tour, Planet Lab, Planet House, Planet Crafter, Planet Tycoon, Space Explorer, Space Shuttle Builder, Antarctic Star-Map |
| Geography | World, Country Maker, World Quiz |
| Chemistry | Potion Lab |
| Biology | Legendary Pets, Game of Life |

So Little Learning should **not** be another game. It's the **reference shelf behind
the games** — the place you go to find out, rather than to play.

And it should point at them. Every subject page ends with a line like
*"Want to fly there? → Open Voyager"*. That makes the hub feel like one thing
instead of 40 separate things, and it quietly drives him back into the games.

---

## 3. Structure

```
Little Learning
  └─ <Science>  <Geography>  <History>  <My Pages>     ← category tabs
       └─ Space · Biology · Chemistry · Earth          ← subject tiles
            └─ a page                                   ← the actual content
```

He put Geography *under* Science. I'd gently lift it out to its own category, because
he specifically wants a world map and that deserves top billing — but **his taxonomy,
his call.** Say the word and Science keeps all four.

Categories are a flat list. Adding one later is a data change, not a rebuild.

---

## 4. What a page looks like

Every subject page, same shape, so he always knows where he is:

1. **The big thing** — one headline fact in large type. *"Space is mostly nothing."*
2. **The interactive bit** — see below. This is the centrepiece.
3. **Facts** — 8–12 short cards. One idea each. Two sentences maximum.
4. **Weird but true** — 3–4 genuinely odd facts. Kids run on these.
5. **Words to know** — 4–5 terms, plainly defined.
6. **Go further** — links to the hub games on that topic.

Reading level: short sentences, concrete nouns, no hedging. Facts a kid can repeat
at dinner and be right.

### The interactive centrepiece per subject

This is what makes it not a wall of text:

| Subject | The thing you can poke |
|---|---|
| **Geography** | A world map. Tap a country → flag, capital, population, one strange fact. |
| **Chemistry** | The periodic table. Tap an element → what it is, where you've met it. |
| **Space** | The solar system to scale. Tap a planet → size, day length, weather. |
| **Biology** | The tree of life. Tap a branch → what lives there, what makes it different. |

All four drawn as SVG, all offline, all touch-sized.

---

## 5. The decision I need from you

**Where do the facts come from?** This is the one real choice, and it changes what
the thing can be.

### Option A — written in, offline *(my recommendation)*

Every fact baked into the site. No network, no external anything.

- Works with no internet, loads instantly
- Keeps the **"no links out to other websites"** promise on the Safe & Private page
- Content Security Policy stays locked to `'self'` as every other page is
- I control the reading level and I can check the facts
- Safe to hand to his class without thinking about it
- **But it's finite.** It's exactly as big as what I write — perhaps 250-400 facts
  across four subjects. If he asks for Madagascar and I didn't write Madagascar,
  it isn't there.

### Option B — live Wikipedia

Fetch articles on demand.

- Effectively infinite
- **But**: the site would have to be allowed to talk to Wikipedia, which breaks the
  self-only policy every other page follows; the safety page's promise would need
  rewriting before you share it with a class; Wikipedia is written for adults and
  has an article on genuinely everything, with no filter between him and it;
  and it needs a live connection.

### Option C — offline, with a "look it up" button that opens Wikipedia in a new tab

- Infinite reach without changing the security policy
- **But** still breaks "no links out", and still drops a young reader into adult
  content with no adult nearby.

### Why I'd go with A

Because of the `+ Make` box he drew. **The finite-ness becomes the feature.**

When he wants a page that isn't there, he doesn't hit a dead end — he writes it. The
app prompts him: *What is it? Three facts. One weird fact. A picture if you like.*
That is a better learning activity than reading somebody else's page, and it's
exactly the thing he already likes doing.

If you want B or C later, it's a switch, not a rewrite. We can also add a
grown-up-only toggle for it.

---

## 6. `+ Make` — his own pages

He writes a page the same shape as the built-in ones, with prompts rather than a
blank box:

- **Title** and which category it belongs in
- **The big thing** — one sentence
- **Facts** — add as many as he likes, one per card
- **Weird but true** — optional
- **A picture** — from the iPad, stored on the device

Saved on the device. Nothing leaves the iPad.

### How his pages sit beside the real ones

This needs care. Two things in tension:

- A learning tool shouldn't let invented facts look identical to checked ones
- His pages must not feel second-class, or he won't make any

So: **his pages get their own category tab, `<My Pages>`, and a small "Made by me"
mark** — styled as a badge he's earned, not a warning label. His pages are listed
first inside their category. The distinction is honest without being a telling-off.

**Export** — a page can be saved out as a file, so he can keep it or you can print it.

---

## 7. Scope

### Build first

- The shell: title, category tabs, subject tiles, page layout, `+ Make`
- **Geography with the full world map** — you asked for it by name, and it's the
  most impressive of the four
- **Space** — his strongest interest, and it links to a dozen existing games
- 10–12 facts and 3–4 weird ones per subject, plus words to know

### Build second

- Chemistry with the periodic table
- Biology with the tree of life
- Deeper country data (every country, not just the well-known ones)

### Maybe, if he asks

- A gentle quiz at the end of a page — **no score, no "wrong"**, just reveal and
  try again. Brain Quest already does scoring; this shouldn't.
- Search across all pages
- A "what did I read" trail, so he can see where he's been

Doing all four subjects at full depth in one go would mean a lot of waiting and a
thinner result. I'd rather give him two that are genuinely good and add the others
while he's using it — but if four shallower ones matter more because he drew four
boxes, that's a fair call and I'll do that instead.

---

## 8. House rules it follows

Same as everything else on the hub:

- One page, no accounts, no sign-in, nothing tracked
- Content Security Policy locked to `'self'`
- Works offline once loaded
- Touch targets 44px and up, iPad-first
- Saves to the device only, in `localStorage` / IndexedDB
- **No name on it** — the public site stays clear of personal details
- Never says "wrong". Nothing on this page grades him.

---

## 9. Questions for you

1. **Content source — A, B, or C?** (I'd say A.)
2. **Geography: its own category, or under Science as he drew it?**
3. **Two subjects done well first, or all four lighter?**
4. **Is `Little Learning` the title?** He spelled it *Little Lernig*. I'll use the
   correct spelling on the page — but I'd like to hide his spelling somewhere as an
   easter egg, if you're happy with that.
5. **Any subject he'd want that isn't on the paper?** The top of the sheet is torn —
   there may have been more categories above `<Science>`.
6. **Does he want the quiz?** Worth asking him directly rather than guessing.
