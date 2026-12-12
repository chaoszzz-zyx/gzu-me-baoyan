import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { MajorSwitcher, UniversityGrid } from '@/components/university-grid';
import { findMajor, majors, universities } from '@/lib/catalog';
import { countPosts, countShortlistedPeople } from '@/lib/content';
import { universityAssets } from '@/lib/assets';

type Props = { params: Promise<{ major: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return majors.map(({ id }) => ({ major: id }));
}
export async function generateMetadata({ params }: Props) {
  return { title: findMajor((await params).major)?.name || '目标高校' };
}

export default async function MajorPage({ params }: Props) {
  const major = findMajor((await params).major);
  if (!major) notFound();
  const schools = universities.map((school) => ({ ...school, ...universityAssets(school) }));
  return <div className="wrap page selector">
    <div className="page-top"><nav className="breadcrumb" aria-label="面包屑"><Link href="/home/">首页</Link><ChevronRight size={14} /><span>{major.name}</span></nav>
      <MajorSwitcher major={major.id} /></div>
    <div className="page-heading"><h1>选择目标高校</h1><p>{major.description}</p></div>
    <UniversityGrid key={major.id} major={major.id} schools={schools} counts={countPosts(major.id)}
      shortlistCounts={countShortlistedPeople(major.id)} />
  </div>;
}
