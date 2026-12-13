import { MapPin } from 'lucide-react';
import type { CSSProperties } from 'react';
import { majors } from '@/lib/catalog';
import { countPosts, posts, site } from '@/lib/content';
import { imageSource } from '@/lib/assets';
import { withBasePath } from '@/lib/paths';
import { Architecture } from '@/components/visuals';
import { DonateSupport, RecentExperience, TrackCard } from '@/components/home';
import { HeroScene } from '@/components/motion';

const motto = '明德至善 · 博学笃行';

export default function HomePage() {
  const counts = countPosts();
  const photo = imageSource('gzu-me-bg');
  return <div className="wrap home">
    <HeroScene className="home-hero" label="贵大机械学子自发共建保研经验分享站">
      {photo ? <img className="hero-image" src={withBasePath(photo)} alt="" fetchPriority="high" /> : <Architecture />}
      <div className="hero-shade" />
      <div className="hero-body">
        <h1><span className="hero-kicker"><i aria-hidden="true" />贵大机械学子自发共建<span className="sr-only"> · </span></span>保研经验<span className="hero-highlight">分享</span></h1>
        <p className="hero-motto"><span className="sr-only">{motto}</span><span className="ink-motto" aria-hidden="true">
          {Array.from(motto, (letter, index) => <i key={index} style={{ '--i': index } as CSSProperties}>{letter === ' ' ? '\u00a0' : letter}</i>)}
        </span></p>
      </div>
      <div className="hero-caption"><MapPin size={15} />花溪西校区 · 励行楼</div>
    </HeroScene>
    <section className="tracks" aria-labelledby="tracks-title">
      <div className="section-heading"><h2 id="tracks-title">选择专业通道</h2></div>
      <div className="track-grid">{majors.map((major) => <TrackCard key={major.id} major={major} count={counts[major.id] ?? 0} />)}</div>
      <RecentExperience items={posts.slice(0, 8).map(({ id, major, university, batch, interview_level, author }) => ({ id, major, university, batch, interview_level, name: author.name }))} />
    </section>
    {site.donateEnabled && <DonateSupport />}
  </div>;
}
