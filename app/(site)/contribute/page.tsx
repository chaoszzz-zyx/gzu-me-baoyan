import Link from 'next/link';
import { ArrowUpRight, ChevronRight, ClipboardList, ContactRound, GitPullRequest, Mail } from 'lucide-react';
import { ContributionEditor } from '@/components/contribute';
import { site } from '@/lib/content';

export const metadata = { title: '分享经验与入面信息' };

export default function ContributePage() {
  const channels = [
    { title: '保研经验投稿（WPS 表单）', href: site.experienceFormUrl, icon: ClipboardList, hint: '分享面试流程、真题回忆，支持上传复试资料。', form: true },
    { title: '入面信息投稿（WPS 表单）', href: site.shortlistFormUrl, icon: ContactRound, hint: '分享入面未参营背景，供学弟学妹参考入营门槛。', form: true },
    { title: '站长邮箱', href: site.contactEmail ? 'mailto:' + site.contactEmail + '?subject=' + encodeURIComponent('贵大机械保研经验站投稿') : '', icon: Mail, hint: site.contactEmail },
    { title: 'GitHub 共建', href: site.repositoryUrl, icon: GitPullRequest, hint: '在仓库发 Issue 或提交 Pull Request。' },
  ].filter(({ href }) => href);
  return <div className="wrap page contribute-page">
    <nav className="breadcrumb" aria-label="面包屑"><Link href="/home/">首页</Link><ChevronRight size={14} /><span>分享经验 / 入面信息</span></nav>
    <div className="page-heading"><h1>分享经验与入面信息</h1><p>选择一种方式即可，在线填表或用站内生成器整理投稿。</p></div>
    <div className="contribute-layout">
      <aside className="contribute-channels" aria-labelledby="channels-heading">
        <h2 id="channels-heading">投稿方式</h2>
        {channels.map(({ title, href, icon: Icon, hint, form }) => <a className={form ? 'contribute-channel wps-channel' : 'contribute-channel'} key={title} href={href}
          target={href.startsWith('mailto:') ? undefined : '_blank'} rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}>
          <Icon size={18} /><span><strong>{title}</strong><small>{hint}</small></span><ArrowUpRight size={15} />
        </a>)}
        {site.repositoryUrl && <a className="text-button" href={site.repositoryUrl + '/issues/new'} target="_blank" rel="noopener noreferrer">发起投稿 Issue <ArrowUpRight size={15} /></a>}
        {!channels.length && <p>站长尚未填写在线收稿方式。复制后，可通过你已有的 QQ、微信或邮件联系方式，把内容发给站长。</p>}
        <p className="muted">经验与资料会作为公开网页发布。可用昵称，避免填写联系方式、准考证号等个人信息。</p>
      </aside>
      <ContributionEditor year={new Date().getFullYear()} forms={{ post: site.experienceFormUrl, shortlist: site.shortlistFormUrl }} />
    </div>
  </div>;
}
