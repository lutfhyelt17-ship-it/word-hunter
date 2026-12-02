import Phaser from 'phaser';
import type { ArtAsset } from '../art/ArtAsset';
import { artScale } from '../art/TextureFactory';

/**
 * Menaruh satu bagian gambar ke dalam container, dengan posisi dihitung
 * dari koordinat art aslinya relatif terhadap titik acuan (anchor).
 * Hasilnya: 1 satuan art = 1 satuan container.
 */
export function addPart(
  scene: Phaser.Scene,
  parent: Phaser.GameObjects.Container,
  asset: ArtAsset,
  anchor: { x: number; y: number },
): Phaser.GameObjects.Image {
  const [bx, by] = asset.box;
  const img = scene.add
    .image(bx - anchor.x, by - anchor.y, asset.key)
    .setOrigin(0, 0)
    .setScale(artScale(asset.key));
  parent.add(img);
  return img;
}

export function findArt(list: ArtAsset[], key: string): ArtAsset {
  const a = list.find((x) => x.key === key);
  if (!a) throw new Error(`Art "${key}" tidak ditemukan`);
  return a;
}
