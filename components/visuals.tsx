import type { CSSProperties } from 'react';
import { Landmark } from 'lucide-react';
import { backgroundFields, universityTierLabels, type University } from '@/lib/catalog';
import { identityLabels, type Person } from '@/lib/models';
import { withBasePath } from '@/lib/paths';

export function Avatar({ person, size = 42 }: { person: Person; size?: number }) {
  return <span className={'avatar avatar-' + person.avatar} style={{ '--avatar-size': size + 'px' } as CSSProperties}>
    {person.photo ? <img src={withBasePath(person.photo)} alt="" /> : Array.from(person.name)[0]}
  </span>;
}

export function BackgroundInfo({ author }: { author: Person }) {
  return <div className="background-card"><div className="person-summary"><Avatar person={author} size={54} /><div><strong>{author.name}</strong><p>{author.grade || '贵州大学机械工程学院'}</p></div>
    {author.identity && <span className={author.identity === 'admitted' ? 'identity-seal' : 'identity-preparing'}>{identityLabels[author.identity]}</span>}
  </div>
    <dl className="background-fields">
      {backgroundFields.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>
        {key === 'ranking' && author.ranking ? <strong className="rank-capsule">{author.ranking}</strong> : author[key] || '未填写'}{key === 'undergrad_major' && author.grade ? ' · ' + author.grade : ''}
      </dd></div>)}
    </dl>
  </div>;
}

export function Crest({ university, logo, size = 50 }: { university: University; logo?: string; size?: number }) {
  return <span className="crest" style={{ '--crest-size': size + 'px', color: university.color } as CSSProperties}>
    {logo ? <img src={withBasePath(logo)} width={size} height={size} loading={size < 60 ? 'lazy' : 'eager'} decoding="async" alt="" />
      : university.tier === 'institute' ? <Landmark className="crest-placeholder" aria-hidden="true" />
      : <svg viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="37" fill="white" stroke="currentColor" strokeWidth="2" />
      <circle cx="40" cy="40" r="31" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M20 34l20-12 20 12M26 35v11m9-11v11m10-11v11m9-11v11M22 48h36" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <text x="40" y="61" textAnchor="middle" fill="currentColor" fontSize="9" fontWeight="bold">{university.aliases[0].slice(0, 5)}</text>
    </svg>}
  </span>;
}

export function UniversityTierBadge({ tier }: { tier: University['tier'] }) {
  return <span className={'chip tier-' + tier}>{universityTierLabels[tier]}</span>;
}

export function Architecture() {
  return <svg className="architecture" viewBox="0 0 920 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g fill="none" stroke="white" strokeWidth="1" opacity=".42">
      <path d="M29 231h876M55 253h827M106 274h729M187 298h565M120 232l405-183m259 184L525 49M525 49v252" opacity=".4"/>
      <path d="M109 231v-51l94-42 123 23v70m-217-51 217 23m-204 17h181M327 231v-88l198-94 259 85v97m-457-88 457 21m-259-115v182M361 158v73m42-78v78m44-83v83m42-88v88m71-88v88m50-84v84m48-80v80m50-76v76m42-73v73"/>
      <path d="M343 185h423M343 210h423m19 21v-49l64-14 53 17v46m-117-28 117 5"/>
      <circle cx="727" cy="57" r="28" opacity=".5" />
    </g>
  </svg>;
}
