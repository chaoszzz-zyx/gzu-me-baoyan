'use client';

import { ArrowUpRight, ClipboardCopy, FileJson, FileText } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useRef, useState, type FormEvent } from 'react';
import { backgroundFields, batches, findMajor, findUniversity, majors, tipFields } from '@/lib/catalog';
import { copyText } from '@/lib/clipboard';
import { identityLabels, type Attachment, type Person, type Post, type Shortlist } from '@/lib/models';
import { ErrorLine } from './client';
import { SlidingTabs, toast } from './motion';
import { UniversityPicker } from './university-picker';

type Tab = 'post' | 'shortlist';
type Output = { markdown: string; json: string };

type EditorProps = { year: number; forms: Record<Tab, string> };

export function ContributionEditor(props: EditorProps) {
  // Export the default form in static HTML until the browser can apply URL presets.
  return <Suspense fallback={<div inert><ContributionForm {...props} initialTab="post" initialMajor={majors[0].id} initialUniversity="" /></div>}>
    <ContributionFormFromUrl {...props} />
  </Suspense>;
}

function ContributionFormFromUrl(props: EditorProps) {
  const query = useSearchParams();
  const major = findMajor(query.get('major') ?? '')?.id ?? majors[0].id;
  const university = findUniversity(query.get('university') ?? '')?.id ?? '';
  return <ContributionForm key={query.toString()} initialTab={query.get('tab') === 'shortlist' ? 'shortlist' : 'post'}
    initialMajor={major} initialUniversity={university} {...props} />;
}

function ContributionForm({ initialTab, initialMajor, initialUniversity, year, forms }: EditorProps & {
  initialTab: Tab; initialMajor: string; initialUniversity: string;
}) {
  const [tab, setTab] = useState(initialTab);
  const [university, setUniversity] = useState(initialUniversity);
  const [error, setError] = useState('');
  const [output, setOutput] = useState<Output>();
  const picker = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLTextAreaElement>(null);
  const contributionId = useRef<string | undefined>(undefined);

  async function copy(value: string, success: string) {
    const copied = await copyText(value);
    toast(copied ? success : '未能自动复制，请从下方文本框手动复制。', copied ? 'success' : 'info');
    if (!copied) requestAnimationFrame(() => { result.current?.focus(); result.current?.select(); });
  }

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (key: string) => String(form.get(key) ?? '').trim();
    const target = findUniversity(university);
    if (!target) {
      setError('请从搜索结果中选择目标高校。');
      picker.current?.querySelector('input')?.focus();
      return;
    }
    if (!read('name') || (tab === 'post' && (!read('process') || !read('interview')))) {
      setError('请填写显示名以及本类型要求的正文。');
      return;
    }
    const link = read('cloudUrl');
    const attachments: Attachment[] = [];
    if (tab === 'post' && link) {
      try {
        const parsed = new URL(link);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
        attachments.push({ type: 'cloud', name: read('cloudName') || '网盘复试资料', url: parsed.href, code: read('cloudCode') });
      } catch {
        setError('网盘地址请填写完整的 http:// 或 https:// 链接。');
        return;
      }
    }
    if (tab === 'post' && !link && (read('cloudName') || read('cloudCode'))) {
      setError('请补充资料对应的网盘链接。');
      return;
    }

    setError('');
    contributionId.current ??= typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Date.now().toString(36);
    const id = contributionId.current;
    const selectedIdentity = read('identity');
    const identity = selectedIdentity === 'admitted' || selectedIdentity === 'preparing' ? selectedIdentity : '';
    const author: Person = {
      id: 'author-' + id, name: read('name'), grade: read('grade'), avatar: 'teal', identity,
      ...Object.fromEntries(backgroundFields.map(([key]) => [key, read(key)])) as Pick<Person, (typeof backgroundFields)[number][0]>,
    };
    const batch = batches.find((value) => value === read('batch')) ?? '夏令营';
    const entry = { id: tab + '-' + id, authorId: author.id, major: read('major'), university: target.id, batch, year: Number(read('year')) };
    const title = tab === 'post' ? '面试经验投稿' : '入面未参营登记';
    let bundle: { author: Person; post: Post } | { author: Person; shortlist: Shortlist };
    const body = ['# ' + title + ' · ' + target.name,
      findMajor(entry.major)?.name + ' · ' + entry.year + ' · ' + batch,
      '## 作者背景',
      [author.name, author.grade, identity && identityLabels[identity]].filter(Boolean).join(' · '),
      backgroundFields.map(([key, label]) => '- ' + label + '：' + (author[key] || '未填写')).join('\n')];
    if (tab === 'post') {
      const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
      const post: Post = {
        ...entry, date, process: read('process'), interview: read('interview'), attachments,
        ...Object.fromEntries(tipFields.map(([key]) => [key, read(key)])) as Pick<Post, (typeof tipFields)[number][0]>,
      };
      bundle = { author, post };
      body.push('## 考核流程', post.process, '## 面试真题回忆', post.interview);
      const tips = tipFields.filter(([key]) => post[key]);
      if (tips.length) body.push('## 暖心提示', tips.map(([key, label]) => '- ' + label + '：' + post[key]).join('\n'));
      const cloud = attachments[0];
      if (cloud?.type === 'cloud') body.push('## 资料链接', cloud.name + '：' + cloud.url + (cloud.code ? ' · 提取码 ' + cloud.code : ''));
    } else {
      const shortlist = { ...entry, college: read('college'), note: read('note') };
      bundle = { author, shortlist };
      if (shortlist.college) body.push('## 入面学院或方向', shortlist.college);
      if (shortlist.note) body.push('## 未参营备注', shortlist.note);
    }
    const json = JSON.stringify(bundle, null, 2);
    const markdown = [...body, '## 可用于维护内容的 JSON', '```json\n' + json + '\n```'].join('\n\n');
    setOutput({ markdown, json });
    await copy(markdown, '已复制投稿内容');
  }

  return <section className="form-panel contribute-editor" aria-label="投稿内容生成器">
    <SlidingTabs label="投稿类型" className="pills contribute-tabs" active={tab}>
      <button type="button" className={'pill' + (tab === 'post' ? ' active' : '')} aria-pressed={tab === 'post'}
        onClick={() => { setTab('post'); setError(''); setOutput(undefined); }}>分享面试经验贴</button>
      <button type="button" className={'pill' + (tab === 'shortlist' ? ' active' : '')} aria-pressed={tab === 'shortlist'}
        onClick={() => { setTab('shortlist'); setError(''); setOutput(undefined); }}>入面信息</button>
    </SlidingTabs>
    {forms[tab] && <a className="text-button wps-direct" href={forms[tab]} target="_blank" rel="noopener noreferrer">
      直接通过 WPS 表单填写 <ArrowUpRight size={16} />
    </a>}
    <form className="fields" onSubmit={generate} onChange={() => { setError(''); if (output) setOutput(undefined); }}>
      <fieldset><legend>目标院校</legend>
        <div className="field-grid">
          <label>专业通道<select name="major" defaultValue={initialMajor}>{majors.map(({ id, name }) =>
            <option key={id} value={id}>{name}</option>)}</select></label>
          <div ref={picker}><UniversityPicker value={university} onSelect={(id) => { setUniversity(id); setOutput(undefined); }} /></div>
          <label>批次<select name="batch" defaultValue="夏令营">{batches.map((batch) => <option key={batch}>{batch}</option>)}</select></label>
          <label>年份<input name="year" type="number" inputMode="numeric" min={2000} max={2100} required defaultValue={year} /></label>
        </div>
      </fieldset>
      <fieldset className="fields" hidden={tab !== 'post'} disabled={tab !== 'post'}>
        <legend>经验内容</legend>
          <label>考核流程<textarea name="process" rows={4} maxLength={10000} required placeholder="按时间写下签到、笔试、面试等环节，每个环节单独一行" /></label>
          <label>面试真题回忆<textarea name="interview" rows={4} maxLength={10000} required placeholder="每道题单独一行" /></label>
          <details className="contribute-details"><summary>暖心提示与资料链接（选填）</summary><div className="field-grid">
            {tipFields.map(([key, label]) => <label key={key}>{label}<input name={key} maxLength={1200} /></label>)}
            <label>网盘资料链接<input type="url" name="cloudUrl" placeholder="https://…" maxLength={2000} /></label>
            <label>资料名称<input name="cloudName" maxLength={120} /></label>
            <label>提取码<input name="cloudCode" maxLength={30} /></label>
          </div></details>
      </fieldset>
      <fieldset className="fields" hidden={tab !== 'shortlist'} disabled={tab !== 'shortlist'}>
        <legend>入面信息</legend>
          <label>入面学院或方向 <small>选填</small><input name="college" maxLength={120} /></label>
          <label>未参营备注 <small>选填</small><textarea name="note" rows={3} maxLength={600} placeholder="如与另一场考核时间冲突" /></label>
      </fieldset>
      <fieldset><legend>作者背景卡</legend><div className="field-grid">
        <label>显示名<input name="name" maxLength={40} required placeholder="可使用昵称" /></label>
        <label>年级<input name="grade" maxLength={20} placeholder="如 2022 级" /></label>
        <label>当前身份<select name="identity"><option value="">暂不填写</option><option value="admitted">已上岸</option><option value="preparing">努力中</option></select></label>
        {backgroundFields.map(([key, label]) => <label key={key}>{label}
          {key === 'honors' && <small> 选填</small>}
          {key === 'research' || key === 'competitions' || key === 'honors'
            ? <textarea name={key} rows={2} maxLength={1200} placeholder={key === 'honors' ? '国家奖学金、校级优秀毕业生、三好学生等' : undefined} />
            : <input name={key} maxLength={120} />}
        </label>)}
      </div></fieldset>
      <ErrorLine error={error} />
      <div className="form-actions"><button className="button button-primary"><ClipboardCopy size={17} />生成并一键复制投稿内容</button></div>
    </form>
    {output && <section className="contribute-output fields" aria-label="生成的投稿内容">
      <h2>投稿内容已生成</h2>
      <p className="muted">将内容发给站长，或粘贴到仓库 Issue。写入内容文件后，站点会在下次部署时更新。</p>
      <div className="row-actions">
        <button type="button" className="button button-outline" onClick={() => copy(output.markdown, '已复制 Markdown')}><FileText size={16} />复制 Markdown</button>
        <button type="button" className="button button-outline" onClick={() => copy(output.json, '已复制 JSON')}><FileJson size={16} />复制 JSON</button>
      </div>
      <label>Markdown 预览<textarea ref={result} readOnly rows={8} value={output.markdown} /></label>
      <details><summary>查看标准 JSON</summary><label className="sr-only" htmlFor="contribute-json">标准 JSON</label><textarea id="contribute-json" readOnly rows={8} value={output.json} /></details>
    </section>}
  </section>;
}
