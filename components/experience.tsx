'use client';

import { ContributionLink } from './contribution-link';
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowUpRight, Bookmark, Bus, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, CloudDownload, Copy, DoorOpen, Download, FileText, GraduationCap, Heart, Hotel, Image, Lightbulb, MessageSquareText, Paperclip } from 'lucide-react';
import { batches, tipFields, type University } from '@/lib/catalog';
import { dateLabel, sizeLabel } from '@/lib/format';
import type { Attachment, FeedPost, LocalAttachment, Person, Post, ShortlistEntry } from '@/lib/models';
import { withBasePath } from '@/lib/paths';
import { copyText } from '@/lib/clipboard';
import { toggleLocalId, useLocalIds } from '@/lib/local-interactions';
import { Modal } from './client';
import { Avatar, BackgroundInfo, Crest } from './visuals';
import { SlidingTabs, toast } from './motion';
import { ShortlistSection } from './shortlists';

type PostContent = Pick<Post, 'process' | 'interview' | (typeof tipFields)[number][0]>;
const tipIcons = { transport: Bus, hotel: Hotel, entrance: DoorOpen, other_tip: Lightbulb };
const listMarker = /^(?:(\d+)[.．、)）]|[(（](\d+)[)）]|([①-⑳])|([一二三四五六七八九十]+)[、.．]|([-*•·])\s+)\s*(.+)$/;
const headingPattern = /(?:[:：]\s*(?:[（(][^）)]+[）)])?\s*)$/;

type NoteItem = { kind: 'heading' | 'text'; text: string } | { kind: 'item'; marker: string; text: string };
function parseBlocks(raw: string): NoteItem[][] {
  return raw.trim().split(/\r?\n\s*\r?\n/).map((block) => {
    const rows = block.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    return rows.map((line, index): NoteItem => {
      const match = line.match(listMarker);
      if (match) {
        const marker = match[1] || match[2] || match[3] || match[4] || '•';
        return { kind: 'item', marker, text: match[6] };
      }
      const nextIsItem = index + 1 < rows.length && listMarker.test(rows[index + 1]);
      if ((headingPattern.test(line) && line.length <= 40) || (nextIsItem && line.length <= 36)) {
        return { kind: 'heading', text: line };
      }
      return { kind: 'text', text: line };
    });
  }).filter((block) => block.length > 0);
}

function FormattedNotes({ text, timeline = false }: { text: string; timeline?: boolean }) {
  const blocks = parseBlocks(text);
  const simpleSteps = timeline && blocks.length === 1 && blocks[0].length >= 2
    && blocks[0].every((item) => item.kind === 'text' && item.text.length <= 80);
  if (simpleSteps) {
    return <ol className="timeline">{blocks[0].map((item, index) => <li key={index}>{item.text}</li>)}</ol>;
  }
  return <div className="note-blocks">{blocks.map((block, blockIndex) => (
    <div className="note-block" key={blockIndex}>{block.map((item, itemIndex) =>
      item.kind === 'heading' ? <div className="note-heading" key={itemIndex}>{item.text}</div>
        : item.kind === 'item' ? <div className="note-item" key={itemIndex}><span className="note-marker" aria-hidden="true">{item.marker}</span><span>{item.text}</span></div>
          : <p className="note-text" key={itemIndex}>{item.text}</p>
    )}</div>
  ))}</div>;
}

export function StructuredContent({ post, fold = false }: { post: PostContent; fold?: boolean }) {
  const tips = tipFields.filter(([key]) => post[key]);
  const lineCount = (value: string) => value.split(/\r?\n/).filter((line) => line.trim()).length;
  const body = useRef<HTMLDivElement>(null);
  const id = useId();
  const [height, setHeight] = useState(0);
  const [open, setOpen] = useState(false);
  const long = fold && (lineCount(post.process) + lineCount(post.interview) > 7 || post.process.length + post.interview.length > 255);
  useEffect(() => {
    if (!long || !body.current) return;
    const element = body.current;
    const measure = () => setHeight(element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [long]);
  const canFold = long && (!height || height > 340);
  return <><div id={id} className={canFold ? 'post-fold' : undefined} data-expanded={open} style={canFold && open && height ? { maxHeight: height } : undefined}>
    <div className="structured" ref={body}>
    <section><h3><ClipboardList size={18} />考核流程</h3><FormattedNotes text={post.process} timeline /></section>
    <section><h3><MessageSquareText size={18} />面试真题回忆</h3><FormattedNotes text={post.interview} /></section>
    {tips.length > 0 && <aside className="warm-tip"><h3><Lightbulb size={18} />暖心提示</h3>
      <dl>{tips.map(([key, label]) => { const Icon = tipIcons[key]; return <div key={key}><dt><Icon size={15} />{label}</dt><dd>{post[key]}</dd></div>; })}</dl>
    </aside>}
    </div>
  </div>{canFold && <button className="text-button expand-post" type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
    {open ? '收起全文' : '展开全文'}<ChevronDown size={16} /></button>}</>;
}

function AttachmentList({ files }: { files: Attachment[] }) {
  const [index, setIndex] = useState<number>();
  const touch = useRef<number | undefined>(undefined);
  const images = files.filter((file): file is LocalAttachment => file.type === 'image');
  const preview = index === undefined ? undefined : images[index];
  const count = images.length;
  useEffect(() => {
    if (index === undefined || count < 2) return;
    const keys = (event: KeyboardEvent) => {
      const shift = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
      if (!shift) return;
      event.preventDefault();
      setIndex((value) => ((value ?? 0) + shift + count) % count);
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [index, count]);
  if (!files.length) return null;
  const shift = (amount: number) => setIndex((value) => ((value ?? 0) + amount + count) % count);
  return <section className="attachments"><h3><Paperclip size={17} />复试资料</h3>
    <div className="attachment-grid">{files.map((file, position) => {
      const key = position + ':' + file.name;
      if (file.type === 'cloud') return <div className="download-card cloud-card" key={key}>
        <span className="file-icon"><CloudDownload size={20} /></span>
        <div className="file-details">
          <a href={file.url} target="_blank" rel="noopener noreferrer">{file.name} <ArrowUpRight size={14} /></a>
          {file.code && <div className="cloud-code"><span>提取码 <code>{file.code}</code></span>
            <button className="text-button" type="button" onClick={async () => {
              const copied = await copyText(file.code!);
              toast(copied ? '已复制提取码' : '请手动选择并复制提取码', copied ? 'success' : 'info');
            }}><Copy size={14} />复制提取码</button></div>}
        </div>
      </div>;
      const url = withBasePath(file.path);
      return file.type === 'image' ? <div className="attachment-image" key={key}>
        <button type="button" onClick={() => setIndex(images.indexOf(file))} aria-label={'放大查看 ' + file.name}><img src={url} alt={file.name} loading="lazy" /></button>
        <a href={url} download={file.name}><Image size={16} /><span>{file.name}</span><Download size={15} /></a>
      </div> : <a href={url} download={file.name} className="download-card" key={key}>
        <span className="file-icon"><FileText size={20} /></span><span className="file-details"><strong>{file.name}</strong>
          <small><b>{file.path.split('.').at(-1)?.toUpperCase()}</b>{file.size !== undefined && sizeLabel(file.size)}</small></span><Download size={18} />
      </a>;
    })}</div>
    {preview && <Modal title={preview.name} close={() => setIndex(undefined)} wide className="attachment-lightbox">
      <div className="lightbox-stage" onTouchStart={(event) => { touch.current = event.touches[0]?.clientX; }} onTouchEnd={(event) => {
        if (touch.current === undefined || !event.changedTouches[0]) return;
        const moved = event.changedTouches[0].clientX - touch.current;
        touch.current = undefined;
        if (Math.abs(moved) > 42 && count > 1) shift(moved > 0 ? -1 : 1);
      }}><img className="preview-image" src={withBasePath(preview.path)} alt={preview.name} key={index} /></div>
      {count > 1 && <div className="lightbox-controls"><button type="button" className="icon-button" aria-label="上一张" onClick={() => shift(-1)}><ChevronLeft /></button>
        <span aria-live="polite">{(index ?? 0) + 1} / {count}</span>
        <button type="button" className="icon-button" aria-label="下一张" onClick={() => shift(1)}><ChevronRight /></button></div>}
    </Modal>}
  </section>;
}

type PostFrameData = PostContent & { author: Person; year: number; batch: string; interview_level?: string; college?: string; date: string };
function PostFrame({ post, id, onAuthor, children, footer }: { post: PostFrameData; id?: string; onAuthor?: () => void; children?: ReactNode; footer?: ReactNode }) {
  const author = <><Avatar person={post.author} size={46} /><span><strong>{post.author.name}</strong>
    <small>{[post.author.grade, post.author.undergrad_major].filter(Boolean).join(' · ') || '贵大机械校友'}</small></span></>;
  return <article className="post" id={id}>
    <header className="post-header">{onAuthor ? <button type="button" className="author-button" onClick={onAuthor}
      aria-label={'查看' + post.author.name + '的保研背景'}>{author}</button> : <div className="author-button">{author}</div>}
      <div className="post-meta"><span className="chip">{[post.year, post.batch, post.interview_level].filter(Boolean).join(' · ')}</span><time dateTime={post.date}>{dateLabel(post.date)}</time></div>
    </header>
    <div className="post-body">
      {post.college && <div className="post-target" aria-label="面试学院与专业">
        <GraduationCap size={16} aria-hidden="true" />
        <span>面试方向</span>
        <strong>{post.college}</strong>
      </div>}
      <StructuredContent post={post} fold />
      {children}
    </div>
    {footer}
  </article>;
}

function Experience({ post }: { post: FeedPost }) {
  const [viewAuthor, setViewAuthor] = useState(false);
  const [burst, setBurst] = useState(0);
  const liked = useLocalIds('likes').includes(post.id);
  const bookmarked = useLocalIds('bookmarks').includes(post.id);

  function toggle(kind: 'likes' | 'bookmarks') {
    const result = toggleLocalId(kind, post.id);
    if (kind === 'likes' && result.active) setBurst((value) => value + 1);
    if (!result.persisted) toast('浏览器未允许本地存储，本次操作仅在当前页面保留。', 'info');
  }

  return <PostFrame post={post} id={'post-' + post.id} onAuthor={() => setViewAuthor(true)} footer={<>
    <div className="post-actions">
      <button type="button" className={liked ? 'is-liked' : ''} aria-label="点赞" aria-pressed={liked} onClick={() => toggle('likes')}>
        <span className="action-glyph"><Heart size={19} />{liked && burst > 0 && <span key={burst} className="heart-burst" aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => <i key={index} style={{ '--spark-angle': index * 45 + 'deg' } as CSSProperties} />)}
        </span>}</span>点赞 <span className="action-count"><span key={String(liked)}>{liked ? 1 : 0}</span></span>
      </button>
      <button type="button" className={bookmarked ? 'is-bookmarked' : ''} aria-label="收藏" aria-pressed={bookmarked} onClick={() => toggle('bookmarks')}>
        <Bookmark size={19} />{bookmarked ? '已收藏' : '收藏'}
      </button>
    </div>
    {viewAuthor && <Modal title="作者保研背景" close={() => setViewAuthor(false)}><BackgroundInfo author={post.author} /></Modal>}
  </>}><AttachmentList files={post.attachments} /></PostFrame>;
}

const shortlistTab = '入营门槛参考';

export function ExperienceFeed({ posts, shortlists, submit, register, school, logo }: {
  posts: FeedPost[]; shortlists: ShortlistEntry[];
  submit: string; register: string; school: University; logo?: string;
}) {
  const [batch, setBatch] = useState('全部');
  const [compact, setCompact] = useState(false);
  const feed = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const query = params.get('batch');
    if (query === shortlistTab || params.get('tab') === 'shortlists' || /^#shortlist/.test(window.location.hash)) {
      setBatch(shortlistTab);
    } else {
      setBatch(batches.find((item) => item === query) ?? '全部');
    }
    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const navHeight = document.querySelector('.topbar')?.getBoundingClientRect().height ?? 0;
        const pageHeight = document.documentElement.scrollHeight - window.innerHeight;
        progress.current?.style.setProperty('--reading', String(pageHeight > 0 ? Math.min(1, window.scrollY / pageHeight) : 0));
        setCompact((feed.current?.getBoundingClientRect().top ?? 0) <= navHeight + 2);
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    const resize = new ResizeObserver(update);
    if (feed.current) resize.observe(feed.current);
    window.addEventListener('resize', update, { passive: true });
    return () => { resize.disconnect(); cancelAnimationFrame(frame); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, []);
  const viewingShortlists = batch === shortlistTab;
  const visible = batch === '全部' ? posts : posts.filter((post) => post.batch === batch);
  const totals = Object.fromEntries(batches.map((item) => [item, 0]));
  for (const post of posts) totals[post.batch] = (totals[post.batch] ?? 0) + 1;
  const tabCount = (item: string) => item === '全部' ? posts.length : item === shortlistTab ? shortlists.length : totals[item];
  return <div ref={feed} className="feed" id="experience-feed">
    <span className="reading-progress" ref={progress} aria-hidden="true" />
    <div className="feed-heading">
      <h2>{viewingShortlists ? shortlistTab : '保研经验'}</h2>
      <span>{viewingShortlists ? shortlists.length + ' 条' : visible.length + ' 篇'}</span>
    </div>
    <div className="feed-top sticky-feed" data-compact={compact}>
      <div className="compact-school" aria-hidden={!compact}><div><Crest university={school} logo={logo} size={32} /><strong>{school.name}</strong><span className="chip">{batch}</span></div></div>
      <SlidingTabs className="feed-tabs" label="按批次筛选" active={batch}>{['全部', ...batches, shortlistTab].map((item) => <button key={item} type="button" className={item === batch ? 'active' : ''}
        aria-pressed={item === batch} onClick={() => setBatch(item)}>{item}<small>{tabCount(item)}</small></button>)}</SlidingTabs>
    </div>
    {viewingShortlists ? <ShortlistSection records={shortlists} register={register} />
      : visible.length ? visible.map((post) => <Experience key={post.id} post={post} />)
        : <div className="empty"><ClipboardList size={31} /><h2>这个批次还没有经验分享</h2><ContributionLink href={submit} className="button button-primary">分享经验</ContributionLink></div>}
  </div>;
}
