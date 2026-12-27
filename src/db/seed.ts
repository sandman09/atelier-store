/*
 * Fills an empty database with the starting catalogue: npm run db:seed
 * Existing categories and products are left as they are, so it is safe to rerun.
 */

import { loadEnvConfig } from "@next/env";
import { unsplash } from "../lib/campaigns";
import type { Photo } from "../lib/product";
import { categories, products } from "./schema";

const categoryNames = {
  bags: "Bags",
  eyewear: "Eyewear",
  knitwear: "Knitwear",
  outerwear: "Outerwear",
  shoes: "Shoes",
  tailoring: "Tailoring",
};

type SeedProduct = {
  slug: string;
  name: string;
  detail: string;
  /** Whole euros; stored as cents. */
  price: number;
  category: keyof typeof categoryNames;
  stock: number;
  isNew?: boolean;
  photo: Photo;
  views: Photo[];
  description: string;
  features: string[];
};

const newArrivals: SeedProduct[] = [
  {
    slug: "boucle-jacket",
    name: "Double-breasted jacket",
    detail: "Ivory wool bouclé",
    price: 1450,
    category: "outerwear",
    stock: 6,
    isNew: true,
    photo: {
      src: unsplash("1680690395101-1b2a56c0ac21"),
      alt: "Ivory double-breasted wool jacket worn over a dark top and pale trousers",
    },
    views: [
      {
        src: unsplash("1680690599369-8878cf3eeb59"),
        alt: "The ivory jacket worn open, showing its wide lapel and patch pocket",
      },
    ],
    description:
      "A cropped, double-breasted jacket with a wide lapel and an easy, rounded shoulder. Cut roomy enough to wear over a knit.",
    features: ["Wool bouclé", "Double-breasted front", "Two patch pockets"],
  },
  {
    slug: "patent-slingback",
    name: "Slingback pump",
    detail: "Black crackled patent",
    price: 690,
    category: "shoes",
    stock: 8,
    isNew: true,
    photo: {
      src: unsplash("1789110519431-0a9bf0af5074"),
      alt: "Black patent slingback with a pointed toe and a rounded heel",
    },
    views: [
      {
        src: unsplash("1789110519431-0a9bf0af5074"),
        alt: "Close-up of the rounded heel and slingback strap",
        closeUp: { scale: 1.9, origin: "8% 56%" },
      },
    ],
    description:
      "A pointed slingback in crackled patent, set on a low, sculptural heel. The elasticated strap keeps it easy to slip on.",
    features: ["Crackled patent leather", "Rounded low heel", "Elasticated slingback strap"],
  },
  {
    slug: "top-handle-crossbody",
    name: "Top-handle crossbody",
    detail: "Taupe smooth leather",
    price: 1290,
    category: "bags",
    stock: 5,
    photo: {
      src: unsplash("1665832102613-5b94286ec041"),
      alt: "Taupe leather crossbody bag worn with a cream coat",
      position: "50% 100%",
    },
    views: [
      {
        src: unsplash("1665832102316-9fd8e8f77c88"),
        alt: "The taupe bag held in front by its top handle",
        position: "50% 80%",
      },
    ],
    description:
      "A structured bag with a rigid top handle and a long strap, so it carries by hand or across the body.",
    features: ["Smooth calf leather", "Top handle and long shoulder strap", "Gold-tone hardware"],
  },
  {
    slug: "belted-overshirt",
    name: "Belted overshirt",
    detail: "Slate cotton twill",
    price: 780,
    category: "outerwear",
    stock: 7,
    isNew: true,
    photo: {
      src: unsplash("1601762603339-fd61e28b698a"),
      alt: "Slate blue belted overshirt with full sleeves",
    },
    views: [
      {
        src: unsplash("1601762603339-fd61e28b698a"),
        alt: "Close-up of the full sleeve and twill fabric",
        closeUp: { scale: 1.9, origin: "80% 60%" },
      },
    ],
    description:
      "A sharp collar, full sleeves and a self-tie belt that draws in the waist. Wear it closed as a dress or open as a light coat.",
    features: ["Cotton twill", "Full sleeves with buttoned cuffs", "Self-tie belt"],
  },
  {
    slug: "herringbone-coat",
    name: "Single-breasted coat",
    detail: "Black and white wool tweed",
    price: 1890,
    category: "outerwear",
    stock: 0,
    photo: {
      src: unsplash("1722858958066-97deb3471c89"),
      alt: "Black and white tweed coat on a wooden hanger",
    },
    views: [
      {
        src: unsplash("1722859030367-b92e95026c59"),
        alt: "The tweed coat hanging in a white wardrobe below a round case",
      },
    ],
    description:
      "A straight, single-breasted coat in a dense black and white weave, lined in black.",
    features: ["Wool tweed", "Notch lapel", "Fully lined in black"],
  },
  {
    slug: "block-heel-mule",
    name: "Block-heel mule",
    detail: "Tan calf leather",
    price: 620,
    category: "shoes",
    stock: 9,
    photo: {
      src: unsplash("1718365837137-13cbd931068a"),
      alt: "Pair of tan leather mules with block heels on a stone step",
      position: "50% 80%",
    },
    views: [
      {
        src: unsplash("1718365839003-b76ab753c61e"),
        alt: "The tan mules worn on stone steps, seen from the side",
        position: "50% 80%",
      },
      {
        src: unsplash("1718365839293-820018fcc82c"),
        alt: "The tan mules worn mid-step with a white skirt",
        position: "50% 80%",
      },
    ],
    description:
      "An open square toe and a broad leather strap on a steady block heel.",
    features: ["Tan calf leather", "Covered block heel", "Open square toe"],
  },
  {
    slug: "round-optical-frame",
    name: "Round optical frame",
    detail: "Black acetate",
    price: 340,
    category: "eyewear",
    stock: 12,
    photo: {
      src: unsplash("1686165862816-ed104011f9a9"),
      alt: "Round black eyeglass frames, folded, on a white surface",
    },
    views: [
      {
        src: unsplash("1686165863154-b8f9d69add82"),
        alt: "The round black frames seen from above at an angle",
      },
    ],
    description:
      "A slim, round frame with a light bridge and straight temples. Made to take prescription lenses.",
    features: ["Black acetate", "Round shape", "Prescription-ready"],
  },
  {
    slug: "pointed-pump",
    name: "Pointed pump",
    detail: "Black calf leather",
    price: 650,
    category: "shoes",
    stock: 4,
    photo: {
      src: unsplash("1596703263926-eb0762ee17e4"),
      alt: "Black pointed stiletto pump hanging from a fingertip",
    },
    views: [
      {
        src: unsplash("1596702876489-9d11e5806161"),
        alt: "Pair of black pointed pumps on a yellow cushion",
        position: "50% 80%",
      },
      {
        src: unsplash("1596702874230-b5706dfb5bc7"),
        alt: "The black pumps in profile on a yellow cushion",
        position: "50% 80%",
      },
    ],
    description:
      "The classic high pump: a pointed toe, a clean topline and a slender heel.",
    features: ["Black calf leather", "Pointed toe", "Stiletto heel"],
  },
];

const leatherGoods: SeedProduct[] = [
  {
    slug: "crescent-bag",
    name: "Crescent bag",
    detail: "Black polished leather",
    price: 1590,
    category: "bags",
    stock: 3,
    isNew: true,
    photo: {
      src: unsplash("1758542988969-39a10168b2ce"),
      alt: "Slouchy black leather crescent bag against a white wall",
      position: "50% 70%",
    },
    views: [
      {
        src: unsplash("1758542988969-39a10168b2ce"),
        alt: "Close-up of the gathered, polished leather",
        position: "50% 70%",
        closeUp: { scale: 1.8, origin: "35% 62%" },
      },
    ],
    description:
      "A soft, gathered crescent that keeps its curve when full. The leather is polished to a quiet shine.",
    features: ["Polished leather", "Zip closure", "Gathered top"],
  },
  {
    slug: "market-tote",
    name: "Market tote",
    detail: "Cognac waxed leather",
    price: 1150,
    category: "bags",
    stock: 2,
    photo: {
      src: unsplash("1624687943971-e86af76d57de"),
      alt: "Cognac leather tote hanging from a cabinet door",
    },
    views: [
      {
        src: unsplash("1624687943971-e86af76d57de"),
        alt: "Close-up of the riveted handles and waxed leather",
        closeUp: { scale: 2, origin: "50% 42%" },
      },
    ],
    description:
      "An open, upright tote in waxed leather that lightens where it creases and deepens with wear.",
    features: ["Waxed leather", "Riveted double handles", "Open top"],
  },
  {
    slug: "pleated-top-handle",
    name: "Pleated top-handle bag",
    detail: "Black grained leather",
    price: 1420,
    category: "bags",
    stock: 6,
    photo: {
      src: unsplash("1628149453636-23e882b3c1fc"),
      alt: "Hand holding a black pleated bag by its handles",
    },
    views: [
      {
        src: unsplash("1628149453636-23e882b3c1fc"),
        alt: "Close-up of the vertical pleats",
        closeUp: { scale: 2, origin: "45% 88%" },
      },
    ],
    description:
      "A wide, softly pleated body between two slim handles. It holds a day’s worth of things without losing its line.",
    features: ["Grained leather", "Vertical pleats", "Two rolled handles"],
  },
  {
    slug: "penny-loafer",
    name: "Penny loafer",
    detail: "Chestnut calf leather",
    price: 720,
    category: "shoes",
    stock: 10,
    photo: {
      src: unsplash("1777987601447-266e128de448"),
      alt: "Pair of chestnut leather penny loafers on a black stool",
      position: "50% 60%",
    },
    views: [
      {
        src: unsplash("1777987601447-266e128de448"),
        alt: "Close-up of the penny strap and apron seam",
        position: "50% 60%",
        closeUp: { scale: 1.9, origin: "65% 65%" },
      },
    ],
    description:
      "A traditional penny loafer with a raised apron seam and a low stacked heel, finished in a deep chestnut.",
    features: ["Chestnut calf leather", "Penny strap", "Low stacked heel"],
  },
];

const menswear: SeedProduct[] = [
  {
    slug: "relaxed-blazer",
    name: "Relaxed blazer",
    detail: "Aubergine wool",
    price: 1680,
    category: "tailoring",
    stock: 1,
    isNew: true,
    photo: {
      src: unsplash("1792963763771-f63acfe8ed3c"),
      alt: "Man in an aubergine wool blazer holding white calla lilies",
    },
    views: [
      {
        src: unsplash("1792963763771-f63acfe8ed3c"),
        alt: "Close-up of the lapel, buttons and textured aubergine wool",
        closeUp: { scale: 1.9, origin: "25% 62%" },
      },
    ],
    description:
      "A boxy, single-breasted blazer in deep aubergine, with a dropped shoulder and a longer line.",
    features: ["Wool", "Single-breasted, four buttons", "Relaxed fit"],
  },
  {
    slug: "shawl-collar-knit",
    name: "Shawl-collar knit",
    detail: "Charcoal marled wool",
    price: 790,
    category: "knitwear",
    stock: 7,
    photo: {
      src: unsplash("1506794778202-cad84cf45f1d"),
      alt: "Man in a charcoal marled shawl-collar sweater",
    },
    views: [
      {
        src: unsplash("1506794778202-cad84cf45f1d"),
        alt: "Close-up of the buttoned collar and marled knit",
        closeUp: { scale: 2, origin: "40% 95%" },
      },
    ],
    description:
      "A heavyweight sweater with a deep, buttoned shawl collar that stands up on its own.",
    features: ["Marled wool", "Buttoned shawl collar", "Ribbed knit"],
  },
  {
    slug: "suede-loafer",
    name: "Suede loafer",
    detail: "Sand suede",
    price: 690,
    category: "shoes",
    stock: 5,
    photo: {
      src: unsplash("1556004583-d2aaffbba592"),
      alt: "Sand suede penny loafers worn with dark trousers",
      position: "50% 75%",
    },
    views: [
      {
        src: unsplash("1556004583-d2aaffbba592"),
        alt: "Close-up of the suede upper and tonal sole",
        position: "50% 75%",
        closeUp: { scale: 2, origin: "50% 72%" },
      },
    ],
    description:
      "An unfussy loafer in sand suede with a tonal sole. Good with denim, better with flannel.",
    features: ["Sand suede", "Penny strap", "Tonal sole"],
  },
  {
    slug: "notch-lapel-blazer",
    name: "Notch-lapel blazer",
    detail: "Black wool flannel",
    price: 1540,
    category: "tailoring",
    stock: 4,
    photo: {
      src: unsplash("1713267471503-0e9ac8e79467"),
      alt: "Man in profile wearing a black blazer, white shirt and tie",
    },
    views: [
      {
        src: unsplash("1713267472011-ca7317abec65"),
        alt: "The black blazer worn open with matching trousers in a field",
      },
      {
        src: unsplash("1713267469694-47f99f26a30b"),
        alt: "The black blazer seen from behind",
      },
    ],
    description:
      "A straight black blazer in soft flannel, cut long and easy through the body.",
    features: ["Wool flannel", "Notch lapel", "Relaxed fit"],
  },
];

const catalogue = [
  ...newArrivals.map((p) => ({ ...p, homeSection: "new_in" as const })),
  ...leatherGoods.map((p) => ({ ...p, homeSection: "leather" as const })),
  ...menswear.map((p) => ({ ...p, homeSection: "menswear" as const })),
];

async function main() {
  // ./index reads DATABASE_URL on import, so load the env files first.
  loadEnvConfig(process.cwd());
  const { db } = await import("./index");

  await db
    .insert(categories)
    .values(Object.entries(categoryNames).map(([slug, name]) => ({ slug, name })))
    .onConflictDoNothing({ target: categories.slug });

  const rows = await db.select().from(categories);
  const categoryIds = new Map(rows.map(({ slug, id }) => [slug, id]));

  const added = await db
    .insert(products)
    .values(
      catalogue.map(({ price, category, ...product }, index) => ({
        ...product,
        categoryId: categoryIds.get(category)!,
        priceCents: price * 100,
        sortOrder: index + 1,
      })),
    )
    .onConflictDoNothing({ target: products.slug })
    .returning({ slug: products.slug });

  console.log(
    `Added ${added.length} products; ${catalogue.length - added.length} already existed.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
