'use client';

import { ContributionLink } from './contribution-link';
import { ArrowUpRight, Plus } from 'lucide-react';
import { useState } from 'react';
import type { ShortlistEntry } from '@/lib/models';
import { Modal } from './client';
import { Avatar, BackgroundInfo } from './visuals';

export function ShortlistSection({ records, register }: {
  records: ShortlistEntry[]; register: string;
}) {
  const [viewing, setViewing] = useState<string>();
  const selected = records.find((record) => record.id === viewing);
  return <section className="shortlist-section" id="shortlists" aria-labelledby="shortlists-heading">
    <div className="shortlist-heading">
      <div><h2 id="shortlists-heading">入营门槛参考</h2>
        <p>{records.length ? '同学自报的入面背景，供申请时参考。' : '这个批次暂无入面记录。'}</p></div>
      <ContributionLink href={register} className="button button-outline shortlist-register"><Plus size={16} aria-hidden="true" />分享入面信息</ContributionLink>
    </div>
    {!!records.length && <div className="shortlist-grid">{records.map((record) => {
      const { author } = record;
      const studies = [author.grade, author.undergrad_major].filter(Boolean).join(' · ');
      return <article className="shortlist-card" id={'shortlist-' + record.id} key={record.id}>
        <div className="shortlist-person">
          <button className="author-button" type="button" aria-label={'查看' + author.name + '的完整背景'} onClick={() => setViewing(record.id)}>
            <Avatar person={author} size={40} />
            <span><strong>{author.name}</strong>{studies && <small>{studies}</small>}</span>
          </button>
          {author.ranking && <strong className="rank-capsule" aria-label={'专业排名 ' + author.ranking}>{author.ranking}</strong>}
        </div>
        <div className="shortlist-meta"><span className="chip">{[record.year, record.batch, record.interview_level].filter(Boolean).join(' · ')}</span>{record.college && <span>{record.college}</span>}</div>
        {(author.research || author.competitions || author.honors) && <div className="shortlist-summaries">
          {author.research && <p className="shortlist-summary" title={author.research}><strong>科研</strong> {author.research}</p>}
          {author.competitions && <p className="shortlist-summary" title={author.competitions}><strong>竞赛</strong> {author.competitions}</p>}
          {author.honors && <p className="shortlist-summary" title={author.honors}><strong>荣誉</strong> {author.honors}</p>}
        </div>}
        {record.note && <p className="shortlist-note">{record.note}</p>}
        <button className="text-button shortlist-background" type="button" onClick={() => setViewing(record.id)}>查看完整背景 <ArrowUpRight size={15} /></button>
      </article>;
    })}</div>}
    {selected && <Modal title="作者保研背景" close={() => setViewing(undefined)}><BackgroundInfo author={selected.author} /></Modal>}
  </section>;
}
