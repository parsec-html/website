export interface SocialCard {
  title: string;
  subtitle?: string;
  /** Shown bottom-left, e.g. "docs.parsec.tools". */
  host: string;
  /** Pixels; 1200x630 unless given. */
  width?: number;
  height?: number;
}

export function renderSocialCard(card: SocialCard): Promise<Buffer>;
