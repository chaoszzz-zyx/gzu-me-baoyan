import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { BookmarkList } from '@/components/bookmarks';
import { posts } from '@/lib/content';

export const metadata = { title: '我的收藏' };
export default function BookmarksPage() {
  const previews = posts.map(({ id, major, university, year, batch, interview_level, college, process, author }) => ({
    id, major, university, year, batch, interview_level, college, process: process.slice(0, 260), name: author.name,
  }));
  return <div className="wrap page narrow-page">
    <nav className="breadcrumb" aria-label="面包屑"><Link href="/home/">首页</Link><ChevronRight size={14} /><span>我的收藏</span></nav>
    <div className="page-heading"><h1>我的收藏</h1><p>收藏保存在当前浏览器。</p></div>
    <BookmarkList posts={previews} />
  </div>;
}
