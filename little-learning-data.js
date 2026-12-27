/* Little Learning — the lessons.
 *
 * Every fact here was looked up rather than remembered, and every page says
 * where it came from. That matters more than it sounds: a lot of the "facts"
 * everybody knows about space went out of date years ago. Saturn had 83 moons
 * in 2023. It has 293 now, and that number will be wrong again soon — which is
 * a better thing to teach a reader than any single number.
 *
 * `s` on a fact is the index of its source in that lesson's `sources` list.
 */
window.LESSONS = (function () {
  "use strict";

  var subjects = {

    /* ---------------------------------------------------------- SPACE -- */
    space: {
      title: "Space",
      icon: "\uD83E\uDE90",
      blurb: "Planets, moons, and a lot of empty.",
      big: "Space is mostly nothing at all.",
      bigWhy: "If you shrank the Sun to the size of a beach ball, the nearest star would still be 4,000 kilometres away. Almost everything in between is empty.",
      widget: "solar",
      facts: [
        { t: "The Sun holds more than 99% of all the stuff in the solar system. Everything else — every planet, moon, comet and rock — shares the last 1%.", s: 0 },
        { t: "A day on Venus is longer than its year. It takes 243 Earth days to spin once, but only 225 to go around the Sun.", s: 0 },
        { t: "Jupiter is so big you could fit about 1,300 Earths inside it.", s: 0 },
        { t: "Saturn has 293 confirmed moons. Jupiter has 115. Those numbers keep going up, because people are still finding them.", s: 1 },
        { t: "Nobody knows the final number of moons. Every year astronomers spot more, and some turn out to be mistakes and get taken off the list again.", s: 1 },
        { t: "Mars has the tallest volcano in the solar system. Olympus Mons is about 22 km high — roughly two and a half Mount Everests.", s: 0 },
        { t: "Neptune's winds blow at over 2,000 km/h. That is faster than any wind that has ever blown on Earth.", s: 0 },
        { t: "Mercury is closest to the Sun, but Venus is hotter. Venus has a thick blanket of air that traps the heat.", s: 0 },
        { t: "It takes sunlight about 8 minutes to reach Earth. When you look at the Sun you are seeing it as it was 8 minutes ago.", s: 0 },
        { t: "Uranus is tipped over on its side. It rolls around the Sun like a ball instead of spinning like a top.", s: 0 }
      ],
      weird: [
        { t: "It rains diamonds on Neptune and Uranus. The pressure squeezes carbon so hard it turns into them.", s: 2 },
        { t: "There is a planet made largely of gas that would float if you found a bath big enough. Saturn is less dense than water.", s: 0 },
        { t: "Footprints left on the Moon will probably still be there in a million years. There is no wind to blow them away." , s: 3 }
      ],
      words: [
        { w: "Orbit", d: "The path one thing takes when it goes around another. Earth orbits the Sun." },
        { w: "Moon", d: "Anything that orbits a planet. A planet can have hundreds." },
        { w: "Gravity", d: "The pull that every heavy thing has. The heavier it is, the harder it pulls." },
        { w: "Light year", d: "How far light travels in a year. Not a length of time — a distance." },
        { w: "Astronomer", d: "Someone whose job is studying space." }
      ],
      quiz: [
        { q: "Which planet has the most moons?", a: ["Jupiter", "Saturn", "Earth"], c: 1,
          why: "Saturn, with 293 confirmed. Jupiter is second with 115 — and it keeps changing." },
        { q: "How long does sunlight take to reach Earth?", a: ["8 seconds", "8 minutes", "8 hours"], c: 1,
          why: "About 8 minutes. The Sun you can see is always 8 minutes old." },
        { q: "What is strange about a day on Venus?", a: ["It is longer than its year", "It never ends", "It is only 2 hours"], c: 0,
          why: "Venus takes 243 Earth days to spin once, but only 225 to orbit the Sun." }
      ],
      games: [
        { n: "Voyager: Operation Alien City", u: "alien-city.html", why: "fly out there yourself" },
        { n: "Night Sky", u: "night-sky.html", why: "find real constellations" },
        { n: "Grand Tour", u: "grand-tour.html", why: "visit every planet" },
        { n: "Planet Lab", u: "planets.html", why: "build one" }
      ],
      sources: [
        { n: "NASA — Planetary Fact Sheet", u: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/" },
        { n: "NASA / EarthSky — moon counts, 2026", u: "https://earthsky.org/space/more-moons-for-jupiter-and-saturn-total-satellite-discoveries/" },
        { n: "NASA Science — Uranus and Neptune", u: "https://science.nasa.gov/uranus/" },
        { n: "NASA — Apollo landing sites", u: "https://science.nasa.gov/moon/" }
      ],
      planets: [
        { n: "Sun",     r: 42, c: "#ffd34d", d: "A star. 99.8% of everything in the solar system is the Sun.", f: "Hot enough at the core to fuse hydrogen into helium — that is where sunlight comes from." },
        { n: "Mercury", r: 7,  c: "#9a8e86", d: "The smallest planet, and the closest to the Sun.", f: "No air at all, so it bakes in the day and freezes at night." },
        { n: "Venus",   r: 11, c: "#e3b964", d: "The hottest planet, about 465°C.", f: "Its day is longer than its year, and it spins backwards." },
        { n: "Earth",   r: 12, c: "#4a90d9", d: "The only place we know of with life.", f: "71% of it is covered in water." },
        { n: "Mars",    r: 9,  c: "#c9633f", d: "The rusty one. Red because the dirt is full of iron.", f: "Home to Olympus Mons, the tallest volcano we know of." },
        { n: "Jupiter", r: 30, c: "#d6a471", d: "The biggest planet. 1,300 Earths would fit inside.", f: "The Great Red Spot is a storm that has raged for centuries." },
        { n: "Saturn",  r: 26, c: "#e7cf9a", d: "The one with the rings, and 293 moons.", f: "Less dense than water. It would float." },
        { n: "Uranus",  r: 18, c: "#8fd3e0", d: "Tipped on its side, rolling around the Sun.", f: "It rains diamonds down there." },
        { n: "Neptune", r: 17, c: "#3f61c4", d: "The windiest place in the solar system.", f: "Winds over 2,000 km/h — faster than any storm on Earth." }
      ]
    },

    /* -------------------------------------------------------- BIOLOGY -- */
    biology: {
      title: "Biology",
      icon: "\uD83C\uDF31",
      blurb: "Every living thing, and how they fit together.",
      big: "Most living things are too small to see.",
      bigWhy: "When people picture life on Earth they think of animals. But bacteria alone may make up most of the species there are, and nearly all of them are invisible.",
      widget: "tree",
      facts: [
        { t: "About 1.5 to 2.2 million species have been found and given names.", s: 0 },
        { t: "Scientists think there may be around 8.7 million species in total — so most have never been found.", s: 0 },
        { t: "Some estimates go much higher, because bacteria are so hard to count. Experts' guesses range from 3 million to 100 million.", s: 0 },
        { t: "All life is sorted into three big groups called domains: Bacteria, Archaea, and Eukarya. You are in Eukarya.", s: 1 },
        { t: "You are more closely related to a mushroom than a mushroom is to a plant.", s: 1 },
        { t: "Your body has roughly as many bacterial cells as human ones. Most of them are helping.", s: 2 },
        { t: "Every living thing you have ever seen uses DNA to store its instructions. Trees, whales, you, and the mould on old bread.", s: 1 },
        { t: "A blue whale's heart is about the size of a small car, and you could hear it beat from two miles away.", s: 3 },
        { t: "Tardigrades — tiny animals under a millimetre long — have survived being put in outer space.", s: 3 },
        { t: "Trees talk to each other through fungus in the soil, swapping sugar and warnings about insects.", s: 3 }
      ],
      weird: [
        { t: "There is a jellyfish that can age backwards. When hurt, Turritopsis dohrnii turns back into a baby and starts again.", s: 3 },
        { t: "Octopuses have three hearts and blue blood.", s: 3 },
        { t: "Some bacteria living in deep-sea vents never need sunlight. They eat chemicals from the rock instead.", s: 1 }
      ],
      words: [
        { w: "Species", d: "One particular kind of living thing. Dogs are one species. Cats are another." },
        { w: "Cell", d: "The smallest piece of a living thing that is itself alive. You are made of trillions." },
        { w: "DNA", d: "The instructions for building a living thing, stored inside nearly every cell." },
        { w: "Domain", d: "The biggest grouping in biology. There are only three." },
        { w: "Organism", d: "Any single living thing — a bear, a bacterium, a blade of grass." }
      ],
      quiz: [
        { q: "How many domains of life are there?", a: ["Three", "Seven", "Hundreds"], c: 0,
          why: "Three: Bacteria, Archaea and Eukarya. Everything alive is in one of them." },
        { q: "Roughly how many species have been named?", a: ["About 5,000", "About 2 million", "About 2 billion"], c: 1,
          why: "Around 1.5 to 2.2 million — and that may be a small fraction of the real total." },
        { q: "How many hearts does an octopus have?", a: ["One", "Two", "Three"], c: 2,
          why: "Three. Two pump blood to the gills and one to the rest of the body." }
      ],
      games: [
        { n: "Legendary Pets", u: "pets.html", why: "look after a creature" },
        { n: "Game of Life", u: "life.html", why: "watch cells live and die" },
        { n: "Planet Crafter", u: "terraform.html", why: "make a world liveable" }
      ],
      sources: [
        { n: "Mora et al., PLoS Biology — How Many Species Are There on Earth?", u: "https://journals.plos.org/plosbiology/article?id=10.1371/journal.pbio.1001127" },
        { n: "Thompson Rivers University — Diversity of Life", u: "https://humanbiology.pressbooks.tru.ca/chapter/2-4-diversity-of-life/" },
        { n: "NIH / PMC — human and bacterial cell counts", u: "https://pmc.ncbi.nlm.nih.gov/articles/3160336" },
        { n: "Natural History Museum", u: "https://www.nhm.ac.uk/discover.html" }
      ],
      branches: [
        { n: "Bacteria",  c: "#6fbf73", d: "Single cells, no nucleus. Everywhere — soil, sea, your gut.", f: "There may be more bacteria in one spoon of soil than people on Earth." },
        { n: "Archaea",   c: "#7fb4d6", d: "Look like bacteria, but are their own domain entirely.", f: "Many live where nothing else can: boiling springs, acid, salt lakes." },
        { n: "Animals",   c: "#e08a5a", d: "Move, eat other things. You are one.", f: "About 1.5 million species named; most of them are insects." },
        { n: "Plants",    c: "#5aa469", d: "Make their own food out of sunlight.", f: "Around 390,000 species, and they made the oxygen you are breathing." },
        { n: "Fungi",     c: "#c98fbf", d: "Not plants. Closer relatives of yours than of trees.", f: "The largest living thing on Earth is a fungus in Oregon, several kilometres across." },
        { n: "Protists",  c: "#e0b45a", d: "The leftovers — mostly single-celled, mostly in water.", f: "Includes the algae that make a large share of the world's oxygen." }
      ]
    },

    /* ------------------------------------------------------ CHEMISTRY -- */
    chemistry: {
      title: "Chemistry",
      icon: "\u2697\uFE0F",
      blurb: "What everything is made of.",
      big: "Everything is built from 118 pieces.",
      bigWhy: "Every object you have ever touched — this screen, the air, you — is made from the same short list of elements, arranged differently.",
      widget: "table",
      facts: [
        { t: "There are 118 confirmed elements. That is the complete list of basic ingredients we know of.", s: 0 },
        { t: "The first 94 occur naturally on Earth. The last 24 have only ever been made in laboratories.", s: 0 },
        { t: "The made-up ones usually last a tiny fraction of a second before falling apart.", s: 0 },
        { t: "Hydrogen is the most common element in the universe — about 75% of all ordinary matter.", s: 1 },
        { t: "You are mostly oxygen by weight, then carbon, then hydrogen. Mostly because you are mostly water.", s: 1 },
        { t: "The heaviest element on the table, oganesson, is named after a scientist who was still alive when they named it. That is rare.", s: 0 },
        { t: "Helium was found in the Sun before it was found on Earth — spotted in sunlight in 1868.", s: 1 },
        { t: "Gold is unreactive, which is why treasure dug out of the ground is still shiny after thousands of years.", s: 1 },
        { t: "Almost every atom in you heavier than hydrogen was made inside a star that exploded.", s: 1 },
        { t: "Carbon can bond with itself in long chains. That is why it is the backbone of every living thing.", s: 1 }
      ],
      weird: [
        { t: "Diamond and pencil lead are both pure carbon. The only difference is how the atoms are stacked.", s: 1 },
        { t: "Gallium melts in your hand. It is a metal with a melting point below body temperature.", s: 1 },
        { t: "Francium is so rare that there is probably less than 30 grams of it in the whole Earth's crust at any moment.", s: 0 }
      ],
      words: [
        { w: "Atom", d: "The smallest piece of an element that is still that element." },
        { w: "Element", d: "A substance made of only one kind of atom. There are 118." },
        { w: "Molecule", d: "Two or more atoms joined together. Water is two hydrogen and one oxygen." },
        { w: "Reaction", d: "When atoms rearrange themselves into something new. Burning is one." },
        { w: "Periodic table", d: "The chart of all the elements, sorted so similar ones line up." }
      ],
      quiz: [
        { q: "How many elements are confirmed?", a: ["92", "118", "1,000"], c: 1,
          why: "118. The first 94 are natural; the rest were made in labs." },
        { q: "What are diamond and pencil lead both made of?", a: ["Carbon", "Silicon", "Iron"], c: 0,
          why: "Both are pure carbon. Only the arrangement of the atoms differs." },
        { q: "Which element is most common in the universe?", a: ["Oxygen", "Iron", "Hydrogen"], c: 2,
          why: "Hydrogen — about three quarters of all ordinary matter." }
      ],
      games: [
        { n: "Potion Lab", u: "potion-lab.html", why: "mix things and see" },
        { n: "Contraption", u: "contraption.html", why: "build a machine" }
      ],
      sources: [
        { n: "IUPAC — Periodic Table of the Elements", u: "https://iupac.org/what-we-do/periodic-table-of-elements/" },
        { n: "Royal Society of Chemistry — Periodic Table", u: "https://www.rsc.org/periodic-table" }
      ],
      elements: [
        { z: 1,  s: "H",  n: "Hydrogen",  g: "nonmetal", f: "The lightest and most common element in the universe." },
        { z: 2,  s: "He", n: "Helium",    g: "noble",    f: "Found in the Sun before it was found on Earth." },
        { z: 6,  s: "C",  n: "Carbon",    g: "nonmetal", f: "Every living thing is built around it. Also diamonds." },
        { z: 7,  s: "N",  n: "Nitrogen",  g: "nonmetal", f: "78% of the air you are breathing right now." },
        { z: 8,  s: "O",  n: "Oxygen",    g: "nonmetal", f: "The most common element in your body by weight." },
        { z: 11, s: "Na", n: "Sodium",    g: "alkali",   f: "A metal that explodes in water. Half of table salt." },
        { z: 13, s: "Al", n: "Aluminium", g: "metal",    f: "Once more precious than gold, because it was hard to purify." },
        { z: 17, s: "Cl", n: "Chlorine",  g: "halogen",  f: "A poisonous gas. The other half of table salt." },
        { z: 26, s: "Fe", n: "Iron",      g: "transition", f: "Makes your blood red, and the Earth's core." },
        { z: 29, s: "Cu", n: "Copper",    g: "transition", f: "One of the first metals people ever used." },
        { z: 31, s: "Ga", n: "Gallium",   g: "metal",    f: "Melts in your hand." },
        { z: 47, s: "Ag", n: "Silver",    g: "transition", f: "The best conductor of electricity of any element." },
        { z: 79, s: "Au", n: "Gold",      g: "transition", f: "So unreactive that ancient treasure is still shiny." },
        { z: 80, s: "Hg", n: "Mercury",   g: "transition", f: "The only metal that is liquid at room temperature." },
        { z: 82, s: "Pb", n: "Lead",      g: "metal",     f: "Heavy, soft, and poisonous. The Romans used it for pipes." },
        { z: 92, s: "U",  n: "Uranium",   g: "actinide",  f: "The heaviest element found in any real quantity in nature." },
        { z: 118,s: "Og", n: "Oganesson", g: "noble",     f: "The heaviest known element. Lasts less than a thousandth of a second." }
      ]
    },

    /* ----------------------------------------------------- THE WORLD -- */
    world: {
      title: "The World",
      icon: "\uD83C\uDF0D",
      blurb: "Countries, continents and where things are.",
      big: "There are 193 countries in the United Nations.",
      bigWhy: "195 if you count the Holy See and Palestine, which are observers rather than members. People genuinely disagree about the number, which is why you see different answers.",
      widget: "map",
      facts: [
        { t: "193 countries are members of the United Nations. The newest is South Sudan, which joined in 2011.", s: 0 },
        { t: "Russia is the biggest country. It is so wide it covers 11 time zones.", s: 1 },
        { t: "The smallest country is Vatican City. You could walk across it in about twenty minutes.", s: 1 },
        { t: "Asia has more people than every other continent put together.", s: 1 },
        { t: "Antarctica has no countries and no permanent population — just scientists taking turns.", s: 1 },
        { t: "The Pacific Ocean is bigger than all the land on Earth added together.", s: 1 },
        { t: "Canada has more lakes than the rest of the world combined.", s: 1 },
        { t: "Africa is far bigger than most maps make it look. Flat maps stretch things near the poles and shrink things near the middle.", s: 1 },
        { t: "There are only two countries that are landlocked inside another landlocked country: Liechtenstein and Uzbekistan.", s: 1 },
        { t: "Mount Everest is the highest point above sea level, but Mauna Kea in Hawaii is taller from base to top — most of it is underwater.", s: 1 }
      ],
      weird: [
        { t: "Australia is wider than the Moon. The Moon is about 3,400 km across; Australia is about 4,000.", s: 1 },
        { t: "If you dug straight down through the Earth from most of Australia, you would come out in the Atlantic Ocean, not China.", s: 1 },
        { t: "There is a place where you can stand in three countries at once. There are several, actually — they are called tripoints.", s: 1 }
      ],
      words: [
        { w: "Continent", d: "One of the huge landmasses. Most lists say there are seven." },
        { w: "Country", d: "A place with its own government and borders." },
        { w: "Capital", d: "The city where a country's government sits." },
        { w: "Equator", d: "The imaginary line around the middle of the Earth." },
        { w: "Landlocked", d: "A country with no coast at all." }
      ],
      quiz: [
        { q: "How many countries are in the United Nations?", a: ["150", "193", "250"], c: 1,
          why: "193 members. 195 if you count the two observer states." },
        { q: "Which continent has no countries?", a: ["Antarctica", "Australia", "Europe"], c: 0,
          why: "Antarctica. No government, no permanent residents — only scientists on rotation." },
        { q: "What is the smallest country?", a: ["Monaco", "Vatican City", "Malta"], c: 1,
          why: "Vatican City, at about 0.49 square kilometres." }
      ],
      games: [
        { n: "World Quiz", u: "world-quiz.html", why: "test yourself on countries" },
        { n: "Country Maker", u: "country-maker.html", why: "invent your own" },
        { n: "World", u: "dot-world.html", why: "explore a made-up one" },
        { n: "Antarctic Star-Map", u: "starmap.html", why: "the continent with no countries" }
      ],
      sources: [
        { n: "United Nations — Member States", u: "https://www.un.org/en/about-us/member-states" },
        { n: "CIA World Factbook", u: "https://www.cia.gov/the-world-factbook/" }
      ],
      continents: [
        { n: "Africa",        pop: "1.5 billion", cn: 54, f: "The second biggest continent, and the youngest — half its people are under 20.", big: "Algeria", small: "Seychelles" },
        { n: "Asia",          pop: "4.8 billion", cn: 49, f: "More people live here than on all the other continents combined.", big: "Russia (partly)", small: "Maldives" },
        { n: "Europe",        pop: "745 million", cn: 44, f: "The second smallest continent, but packed with countries.", big: "Russia (partly)", small: "Vatican City" },
        { n: "North America", pop: "600 million", cn: 23, f: "Stretches from the Arctic to the tropics.", big: "Canada", small: "St Kitts and Nevis" },
        { n: "South America", pop: "440 million", cn: 12, f: "Home to the Amazon, the largest rainforest on Earth.", big: "Brazil", small: "Suriname" },
        { n: "Oceania",       pop: "45 million",  cn: 14, f: "Mostly ocean. Thousands of islands scattered across the Pacific.", big: "Australia", small: "Nauru" },
        { n: "Antarctica",    pop: "about 1,000 in summer", cn: 0, f: "No countries, no permanent population, and the coldest place on Earth.", big: "—", small: "—" }
      ]
    },

    /* ------------------------------------------------------ DINOSAURS -- */
    dinosaurs: {
      title: "Dinosaurs",
      icon: "\uD83E\uDD95",
      blurb: "The 186 million years before us.",
      big: "Dinosaurs are not extinct. You have probably eaten one.",
      bigWhy: "Birds are dinosaurs — the only branch that survived. Everything else on this page died out 66 million years ago.",
      widget: "timeline",
      facts: [
        { t: "Dinosaurs ruled for about 186 million years. Humans have been around for roughly 300,000.", s: 0 },
        { t: "The age of dinosaurs is called the Mesozoic, and it had three parts: Triassic, Jurassic and Cretaceous.", s: 0 },
        { t: "An asteroid hit what is now Mexico about 66 million years ago and ended it.", s: 1 },
        { t: "Stegosaurus and Tyrannosaurus never met. More time separates them than separates T. rex from you.", s: 0 },
        { t: "Birds are dinosaurs. They are the one branch of the family that made it through.", s: 2 },
        { t: "Many dinosaurs had feathers, including close relatives of T. rex.", s: 2 },
        { t: "The biggest dinosaurs weighed as much as a dozen elephants.", s: 2 },
        { t: "We find new species constantly — roughly one new kind of dinosaur is named every week or two.", s: 2 },
        { t: "The extinction that ended them was not the worst one. The Permian extinction, before dinosaurs existed, killed about 90% of animal species.", s: 1 },
        { t: "Dinosaur bones are not bone any more. The original material was slowly replaced by rock.", s: 2 }
      ],
      weird: [
        { t: "Some dinosaurs swallowed stones on purpose to help grind up food in their stomachs.", s: 2 },
        { t: "T. rex had a bite strong enough to crush a car.", s: 2 },
        { t: "There were no flowers for most of the age of dinosaurs. Flowering plants only turned up near the end.", s: 0 }
      ],
      words: [
        { w: "Fossil", d: "The remains of something ancient, turned to stone." },
        { w: "Extinct", d: "When every last one of a kind of animal has died." },
        { w: "Mesozoic", d: "The era when dinosaurs lived. Three periods, 186 million years." },
        { w: "Palaeontologist", d: "A scientist who studies fossils." },
        { w: "Asteroid", d: "A lump of rock orbiting the Sun. One of them ended the dinosaurs." }
      ],
      quiz: [
        { q: "Are dinosaurs extinct?", a: ["Yes, all of them", "No — birds are dinosaurs", "Only the big ones died"], c: 1,
          why: "Birds are the surviving branch. Every other dinosaur line died out." },
        { q: "How long ago did the asteroid hit?", a: ["6 million years", "66 million years", "600 million years"], c: 1,
          why: "About 66 million years ago, at the end of the Cretaceous." },
        { q: "Which two never met?", a: ["Stegosaurus and T. rex", "T. rex and Triceratops", "Diplodocus and Allosaurus"], c: 0,
          why: "Stegosaurus died out about 80 million years before T. rex appeared." }
      ],
      games: [
        { n: "Legendary Pets", u: "pets.html", why: "raise a creature of your own" },
        { n: "The Lost & Found Detective Agency", u: "mystery.html", why: "work out what happened" }
      ],
      sources: [
        { n: "USGS — The Mesozoic Era", u: "https://www.usgs.gov/youth-and-education-in-science/mesozoic" },
        { n: "US National Park Service — Extinction Events", u: "https://home.nps.gov/subjects/fossils/extinction-events.htm" },
        { n: "Natural History Museum — When did dinosaurs live?", u: "https://www.nhm.ac.uk/discover/when-did-dinosaurs-live.html" }
      ],
      periods: [
        { n: "Triassic",   from: 252, to: 201, c: "#c98f5a",
          d: "Dinosaurs appear, small and outnumbered. The world is one giant continent called Pangaea.",
          star: "Coelophysis — slim, fast, about 3 metres long." },
        { n: "Jurassic",   from: 201, to: 145, c: "#6aa86f",
          d: "The giants arrive. Pangaea breaks apart and the climate turns warm and wet.",
          star: "Brachiosaurus — tall enough to look into a fourth-floor window." },
        { n: "Cretaceous", from: 145, to: 66,  c: "#5a8fc9",
          d: "The most famous ones, and the last. Flowers appear. Then the asteroid.",
          star: "Tyrannosaurus rex — 12 metres long, with a bite that could crush a car." }
      ]
    }
  };

  var categories = [
    { id: "science",   name: "Science",   subjects: ["space", "biology", "chemistry"] },
    { id: "geography", name: "Geography", subjects: ["world"] },
    { id: "history",   name: "History",   subjects: ["dinosaurs"] }
  ];

  return { categories: categories, subjects: subjects };
})();
