import Link from 'next/link';
import { ChevronRight, MapPin, Plus } from 'lucide-react';
import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import { Architecture, Crest, UniversityTierBadge } from '@/components/visuals';
import { ExperienceFeed } from '@/components/experience';
import { HeroScene } from '@/components/motion';
import { findMajor, findUniversity, majors, universities } from '@/lib/catalog';
import { universityAssets } from '@/lib/assets';
import { posts, shortlists } from '@/lib/content';
import { contributionPath, withBasePath } from '@/lib/paths';

type Props = { params: Promise<{ major: string; universityId: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return majors.flatMap(({ id }) => universities.map((school) => ({ major: id, universityId: school.id })));
}
export async function generateMetadata({ params }: Props) {
  return { title: findUniversity((await params).universityId)?.name || '高校经验' };
}

export default async function UniversityPage({ params }: Props) {
  const { major: majorId, universityId } = await params;
  const major = findMajor(majorId);
  const university = findUniversity(universityId);
  if (!major || !university) notFound();
  const assets = universityAssets(university);
  const submit = contributionPath('post', majorId, universityId);
  const register = contributionPath('shortlist', majorId, universityId);
  const sameSchool = (record: { major: string; university: string }) => record.major === majorId && record.university === universityId;
  return <div className="wrap page">
    <nav className="breadcrumb" aria-label="面包屑"><Link href="/home/">首页</Link><ChevronRight size={14} /><Link href={'/majors/' + majorId}>{major.name}</Link><ChevronRight size={14} /><span>{university.name}</span></nav>
    <HeroScene className="university-hero" style={{ '--university-color': university.color } as CSSProperties}>
      {assets.banner ? <img className="hero-image" src={withBasePath(assets.banner)} alt="" fetchPriority="high" /> : <Architecture />}
      <div className="hero-shade" />
      <div className="university-hero-body">
        <span className="hero-crest" style={{ viewTransitionName: 'school-' + university.id }}><Crest university={university} logo={assets.logo} size={72} /></span>
        <div><p><MapPin size={14} />{university.province}{university.admissions === 'ustc' && <span> / 中科大招生</span>}</p>
          <h1>{university.name}</h1><div><UniversityTierBadge tier={university.tier} /><span className="chip">{major.name}</span></div></div>
        <Link className="button button-light" href={submit}><Plus size={17} />分享该校经验</Link>
      </div>
    </HeroScene>
    <ExperienceFeed key={majorId + ':' + universityId} posts={posts.filter(sameSchool)} shortlists={shortlists.filter(sameSchool)}
      submit={submit} register={register} school={university} logo={assets.logo} />
  </div>;
}
