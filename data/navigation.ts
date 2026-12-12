/**
 * Navigation destinations. Labels live in the dictionary (`nav.items`),
 * keyed by `id`. Hash links on "/" resolve to home sections.
 */
export const navTargets: Record<string, string> = {
  collections: "/collections",
  bespoke: "/bespoke",
  leonardo: "/leonardo-da-vinci-cut",
  craftsmanship: "/#craftsmanship",
  references: "/references",
  maison: "/#maison",
  contact: "/contact",
};

/** Pages whose first screen is dark — the transparent header uses light type there. */
export const darkHeroPaths = ["/", "/leonardo-da-vinci-cut", "/bespoke"] as const;
