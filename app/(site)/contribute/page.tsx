import { ArrowRight, ArrowUpRight, ChevronRight, ContactRound, Mail, NotebookPen, ShieldCheck } from 'lucide-react';
import { site } from '@/lib/content';

export const metadata = { title: '分享经验与入面信息' };

const forms = [
  {
    title: '保研经验投稿', href: site.experienceFormUrl, icon: NotebookPen,
    description: '分享考核流程、面试真题回忆与暖心提示，支持上传复试资料（PDF / Word / 图片）。',
  },
  {
    title: '入面信息投稿', href: site.shortlistFormUrl, icon: ContactRound,
    description: '分享成功入面但未参营的院校、批次与个人背景，帮助学弟学妹参考入营门槛。',
  },
];
const steps = ['点击对应表单在线填写提交', '站长在表单后台审核把关', '审核通过后更新展示到对应院校页'];

export default function ContributePage() {
  return <div className="wrap page contribute-page">
    <header>
      <h1>分享经验与入面信息</h1>
      <p>选择与你经历相符的表单，在新标签页填写。</p>
    </header>
    <div className="contribute-cards">
      {forms.map(({ title, href, icon: Icon, description }) => {
        const content = <>
          <span className="contribute-icon"><Icon size={27} strokeWidth={1.6} /></span>
          <h2>{title}</h2>
          <p>{description}</p>
          <strong>{href ? <>打开 WPS 表单 <ArrowRight size={18} /></> : '表单暂未开放'}</strong>
          <svg className="ink-hills" viewBox="0 0 210 80" fill="currentColor" aria-hidden="true">
            <circle cx="153" cy="21" r="9" fill="var(--vermilion)" opacity=".55" />
            <path opacity=".08" d="M0 80Q40 76 76 55T108 39Q117 32 124 41T156 55Q165 56 188 32L210 16V80Z" />
            <path opacity=".13" d="M36 80Q60 70 84 68T135 51L142 50Q155 56 175 46T210 38V80Z" />
            <path opacity=".17" d="M101 80Q140 72 152 65T175 60Q184 60 210 45V80Z" />
          </svg>
        </>;
        return href
          ? <a key={title} className="contribute-card" href={href} target="_blank" rel="noopener noreferrer">{content}</a>
          : <div key={title} className="contribute-card">{content}</div>;
      })}
    </div>
    <ol className="contribute-steps" aria-label="投稿流程">
      {steps.map((step, i) => <li key={step}><span aria-hidden="true">{i + 1}</span>{step}
        {i < steps.length - 1 && <ChevronRight size={16} aria-hidden="true" />}
      </li>)}
    </ol>
    <p className="contribute-privacy"><ShieldCheck size={17} />可用昵称。请勿填写联系方式、证件号或准考证号，也请勿上传涉密原卷。</p>
    <div className="contribute-links">
      {site.repositoryUrl && <a href={site.repositoryUrl} target="_blank" rel="noopener noreferrer">GitHub 仓库 <ArrowUpRight size={14} /></a>}
      {site.contactEmail && <a href={'mailto:' + site.contactEmail}><Mail size={14} /> 站长邮箱</a>}
    </div>
  </div>;
}
