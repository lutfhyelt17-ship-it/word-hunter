import type { ArtAsset } from './ArtAsset';
import { ENVIRONMENT_ART } from './environmentArt';
import { HUNTER_ART } from './hunterArt';
import { TARGET_ART } from './targetArt';

/** Daftar seluruh gambar yang dibuat saat game dimuat. */
export const ALL_ART: ArtAsset[] = [...ENVIRONMENT_ART, ...HUNTER_ART, ...TARGET_ART];
