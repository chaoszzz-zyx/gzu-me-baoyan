import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronRight, ClipboardList, GitPullRequest, Mail } from 'lucide-react';
import { ContributionFormFromUrl } from '@/components/contribute';
import { site } from '@/lib/content';

export const metadata = { title: '分享经验与登记入面' };

export default function ContributePage() {
  const channels = [
    { title: '在线问卷', href: site.questionnaireUrl, icon: ClipboardList, hint: '复制表单生成的内容，或按问卷填写。' },
    { title: '站长邮箱', href: site.contactEmail ? 'mailto:' + site.contactEmail + '?subject=' + encodeURIComponent('贵大机械保研经验站投稿') : '', icon: Mail, hint: site.contactEmail },
    { title: 'GitHub 共建', href: site.repositoryUrl, icon: GitPullRequest, hint: '在仓库发 Issue 或提交 Pull Request。' },
  ].filter(({ href }) => href);
  return <div className="wrap page contribute-page">
    <nav className="breadcrumb" aria-label="面包屑"><Link href="/home/">首页</Link><ChevronRight size={14} /><span>分享经验 / 登记入面</span></nav>
    <div className="page-heading"><h1>分享经验与登记入面</h1><p>把你的面试经历或入面背景整理成可直接转发的投稿。</p></div>
    <div className="contribute-layout">
      <Suspense fallback={<div className="form-panel" role="status">正在加载投稿表单…</div>}>
        <ContributionFormFromUrl year={new Date().getFullYear()} />
      </Suspense>
      <aside className="contribute-channels" aria-labelledby="channels-heading">
        <h2 id="channels-heading">投稿方式</h2>
        {channels.map(({ title, href, icon: Icon, hint }) => <a className="contribute-channel" key={title} href={href}
          target={href.startsWith('mailto:') ? undefined : '_blank'} rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}>
          <Icon size={18} /><span><strong>{title}</strong><small>{hint}</small></span><ArrowUpRight size={15} />
        </a>)}
        {site.repositoryUrl && <a className="text-button" href={site.repositoryUrl + '/issues/new'} target="_blank" rel="noopener noreferrer">发起投稿 Issue <ArrowUpRight size={15} /></a>}
        {!channels.length && <p>站长尚未填写在线收稿方式。复制后，可通过你已有的 QQ、微信或邮件联系方式，把内容发给站长。</p>}
        <p className="muted">经验与资料会作为公开网页发布。可用昵称，避免填写联系方式、准考证号等个人信息。</p>
      </aside>
    </div>
  </div>;
}
