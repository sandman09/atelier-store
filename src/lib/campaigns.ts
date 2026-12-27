/*
 * Editorial images for the homepage. Products live in the database; see
 * src/lib/catalog.ts. Photos are from Unsplash.
 */

import type { Photo } from "./product";

/* The query string must match `images.remotePatterns` in next.config.ts. */
export function unsplash(id: string) {
  return `https://images.unsplash.com/photo-${id}?w=2400&q=80&fm=jpg`;
}

export const campaigns = {
  winter: {
    src: unsplash("1760337934036-83d1dd595378"),
    alt: "Two models against a deep red wall, one in a black fringed top, the other in a dark tailored blazer",
    position: "4% 6%",
  },
  leather: {
    src: unsplash("1654707636750-ab67a11b21b7"),
    alt: "Burgundy leather tote on a round table beside an open magazine and a small white vase",
  },
  evening: {
    src: unsplash("1762776867699-fd56ec2b3d02"),
    alt: "Model reclining on a sofa in low light, wearing a striped satin top and a black skirt",
    position: "38% 30%",
  },
} satisfies Record<string, Photo>;

export const collections: { slug: string; name: string; photo: Photo }[] = [
  {
    slug: "outerwear",
    name: "Outerwear",
    photo: {
      src: unsplash("1676716105765-e19fe6a01851"),
      alt: "Woman in profile walking down a street in a belted khaki trench coat",
      position: "50% 20%",
    },
  },
  {
    slug: "knitwear",
    name: "Knitwear",
    photo: {
      src: unsplash("1627674237710-a620513a1bfa"),
      alt: "Woman with closed eyes wrapped in a chunky sand-colored knit",
    },
  },
];
