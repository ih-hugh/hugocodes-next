// Public titles only. Availability describes what a visitor can access today.
export const studioUrl = "https://bytfrontier.com";
export const company = "Frontier Tech Solutions LLC";
export const tradeName = "BytFrontier";

interface Game {
  name: string;
  image: string;
  alt: string;
  description: string;
  status: "TestFlight signup" | "Play a puzzle" | "Beta signup" | "In development";
  url: string;
  artClass?: string;
}

export const games: Game[] = [
  {
    name: "Ballout Pixel HD",
    image: "ballout-pixel-hd.webp",
    alt: "Jet rises for a dunk on a sunny outdoor court.",
    description: "Draft a squad for a pickup game or play four quarters under the arena lights.",
    status: "TestFlight signup",
    url: "https://playballout.com/",
    artClass: "object-[65%_center]",
  },
  {
    name: "Sandseam",
    image: "sandseam.webp",
    alt: "A glowing orange block crumbles into grains on a dune of colored sand.",
    description: "Blocks crumble into sand. Connect one color across the board to clear a seam.",
    status: "TestFlight signup",
    url: "https://sandseam.vercel.app/",
    artClass: "object-[68%_center]",
  },
  {
    name: "Postcard Word Search",
    image: "postcard-word-search.jpg",
    alt: "Cherry blossoms frame a postcard view of Mount Fuji.",
    description: "Find hidden words to restore color to 96 postcards, each with a note on the back.",
    status: "Play a puzzle",
    url: "https://postcard-word-search.vercel.app/#game",
  },
  {
    name: "Acts of Dawn",
    image: "acts-of-dawn.webp",
    alt: "Oriel flies above the waterfalls and domes of Bethany.",
    description: "Choose a Calling, ride a winged mount and battle spirits in Bethany in A.D. 3037.",
    status: "Beta signup",
    url: "https://acts-of-dawn.vercel.app/",
  },
  {
    name: "SoulSkaters",
    image: "soulskaters.webp",
    alt: "Marlo grabs a skate in midair above the harbor of Overkeel.",
    description: "Land tricks to earn ink, then draw a rail under your skates when the rooftop ends.",
    status: "Beta signup",
    url: "https://soulskaters.vercel.app/",
    artClass: "object-[75%_center]",
  },
  {
    name: "HydroBlitz",
    image: "hydroblitz.webp",
    alt: "Rua reaches for the ball beneath the surface of an underwater arena.",
    description: "Chain passes underwater, leap out of the sphere and shoot for the ring in 5v5.",
    status: "Beta signup",
    url: "https://hydroblitz.vercel.app/",
    artClass: "object-[76%_center]",
  },
  {
    name: "Food Brigade",
    image: "food-brigade.webp",
    alt: "A chef in a red neckerchief overlooks the town.",
    description: "Match ingredients to put your chefs to work before the next order is due.",
    status: "In development",
    url: `${studioUrl}/games/food-brigade`,
    artClass: "object-[center_24%]",
  },
  {
    name: "Along the Way",
    image: "along-the-way.webp",
    alt: "A fishing boat crosses the Sea of Galilee at sunset.",
    description: "Step into stories from Scripture, from Jacob at the ford to the shores of Galilee.",
    status: "In development",
    url: `${studioUrl}/games/along-the-way`,
    // This game's landscape atlas contains three panoramas. Frame the middle one.
    artClass: "scale-[3.15] origin-[68%_50%]",
  },
];

interface StudioApp {
  name: string;
  icon: string;
  description: string;
  status: "Live" | "Public beta" | "In development";
  url: string;
}

export const studioApps: StudioApp[] = [
  {
    name: "Iris",
    icon: "iris.svg",
    description: "A personal AI agent in Telegram that works with your inbox, calendar and code.",
    status: "Live",
    url: "https://iris.bytfrontier.com/",
  },
  {
    name: "MacroCrafter",
    icon: "macrocrafter.png",
    description: "Turn a plain-language request into a macro for World of Warcraft or Final Fantasy XIV.",
    status: "Live",
    url: "https://www.macrocrafter.io/",
  },
  {
    name: "Frontier Terminal",
    icon: "frontier-terminal.svg",
    description: "A market research assistant that follows a watchlist and sends briefings to Telegram or Discord.",
    status: "Public beta",
    url: "https://www.frontier-terminal.com/",
  },
  {
    name: "Hearth",
    icon: "hearth.svg",
    description: "Plan meals around what’s in the kitchen and follow each recipe hands-free on iPhone.",
    status: "In development",
    url: `${studioUrl}/apps/hearth`,
  },
  {
    name: "Mindful Ops",
    icon: "mindful-ops.png",
    description: "An iPhone notebook for daily plans, habits and reflections with an on-device assistant.",
    status: "In development",
    url: `${studioUrl}/apps/mindful-ops`,
  },
];
