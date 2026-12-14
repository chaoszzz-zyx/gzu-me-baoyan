'use client';

import Link from 'next/link';
import { ArrowUpRight, BookmarkX } from 'lucide-react';
import { feedPath, findMajor, findUniversity } from '@/lib/catalog';
import { useLocalIds, toggleLocalId } from '@/lib/local-interactions';
import type { Post } from '@/lib/models';
import { toast } from './motion';

export type BookmarkPreview = Pick<Post, 'id' | 'major' | 'university' | 'year' | 'batch' | 'interview_level' | 'college' | 'process'> & { name: string };

export function BookmarkList({ posts }: { posts: BookmarkPreview[] }) {
  const selected = useLocalIds('bookmarks');
  const entries = [...selected].reverse().flatMap((id) => {
    const post = posts.find((post) => post.id === id);
    return post ? [post] : [];
  });
  return <>
    <p className="bookmark-total" aria-live="polite">已收藏 {entries.length} 篇保研经验</p>
    {entries.length ? <div className="dashboard-list">{entries.map((post) => <article className="dashboard-row bookmark-row" key={post.id}>
      <div><h2><Link href={feedPath(post.major, post.university) + '/#post-' + post.id}>{findUniversity(post.university)?.name}<ArrowUpRight size={17} /></Link></h2>
        <p>{[post.name, findMajor(post.major)?.name, post.year, post.batch, post.interview_level, post.college].filter(Boolean).join(' · ')}</p>
        <p className="bookmark-excerpt">{post.process}</p></div>
      <button type="button" className="text-button" onClick={() => {
        const result = toggleLocalId('bookmarks', post.id);
        toast(result.persisted ? '已取消收藏' : '本次取消仅在当前页面保留', result.persisted ? 'success' : 'info');
      }}><BookmarkX size={17} />取消收藏</button>
    </article>)}</div>
      : <div className="empty"><BookmarkX size={30} /><h2>还没有收藏</h2><Link href="/home/" className="button button-primary">浏览专业通道</Link></div>}
  </>;
}
