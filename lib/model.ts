/** Produk yang punya model 3D di toko. Produk lain tampil dengan fotonya. */
export const slugModel = ["croissant", "brownies", "bun-keju-stroberi", "cookie-cokelat"] as const;

export type SlugModel = (typeof slugModel)[number];

export const punyaModel = (slug: string): slug is SlugModel => (slugModel as readonly string[]).includes(slug);
