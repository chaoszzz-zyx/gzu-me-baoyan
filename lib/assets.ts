import { statSync } from 'node:fs';
import { join } from 'node:path';
import type { University } from './catalog';

export function imageSource(name: string) {
  for (const extension of ['webp', 'jpg', 'jpeg', 'png', 'svg']) {
    const relative = '/images/' + name + '.' + extension;
    const file = statSync(join(process.cwd(), 'public', relative), { throwIfNoEntry: false });
    if (file?.isFile() && file.size) return relative;
  }
}

export function universityAssets(university: University) {
  const useUcas = university.tier === 'ucas' && university.id !== 'ucas';
  const parentLogo = university.id === 'cas-ioa-east' ? imageSource('universities/logos/cas-ioa') : undefined;
  return {
    logo: imageSource('universities/logos/' + university.id) ?? parentLogo ?? (useUcas ? imageSource('universities/logos/ucas') : undefined),
    banner: imageSource('universities/banners/' + university.id) ?? (useUcas ? imageSource('universities/banners/ucas') : undefined),
  };
}
