import type { ArtAsset } from './ArtAsset';
import { ENVIRONMENT_ART } from './environmentArt';
import { FX_ART } from './fxArt';
import { isFaceless } from './artStyle';
import { HUNTER_ART } from './hunterArt';
import { HUNTER_KID_ART } from './hunterKidArt';
import { TARGET_ART } from './targetArt';

/** Daftar seluruh gambar yang dibuat saat game dimuat. */
export const ALL_ART: ArtAsset[] = [...ENVIRONMENT_ART, ...(isFaceless ? HUNTER_KID_ART : HUNTER_ART), ...TARGET_ART, ...FX_ART];
