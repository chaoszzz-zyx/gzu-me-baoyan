import { SnowCover } from '@/components/snow-cover';
import { imageSource } from '@/lib/assets';

export default function CoverPage() {
  return <SnowCover background={imageSource('gate-snow-bg') ?? '/images/gate-snow-bg.jpg'} />;
}
