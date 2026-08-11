/** Producto normalizado proveniente de una tienda aliada (Channel3). */
export interface ExternalProduct {
  externalId: string;
  name: string;
  brand?: string;
  description?: string;
  imageUrl?: string;
  price?: number;
  currency?: string;
  availability?: string;
  sizes?: string[];
  retailer?: string;
  productUrl: string;
  affiliateUrl?: string;
  source: string;
}
