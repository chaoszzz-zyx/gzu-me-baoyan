import { Bookmark, Plus } from 'lucide-react';
import { imageSource } from '@/lib/assets';
import { withBasePath } from '@/lib/paths';
import { NavLink, Topbar } from '@/components/motion';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const logo = imageSource('universities/logos/gzu') ?? '/images/site-mark.svg';
  return <div className="site-shell">
    <Topbar><nav className="wrap nav" aria-label="全站导航">
      <NavLink className="site-brand" href="/home/"><img src={withBasePath(logo)} width={39} height={39} alt="" /><span>贵大机械 <b>·</b> 保研经验站</span></NavLink>
      <div className="nav-center"><NavLink href="/bookmarks/"><Bookmark size={17} />我的收藏</NavLink></div>
      <div className="nav-right"><NavLink href="/contribute/" className="button button-primary nav-submit"><Plus size={17} />分享经验 / 登记入面</NavLink></div>
    </nav></Topbar>
    <main className="main-content">{children}</main>
    <footer className="footer"><div className="wrap footer-inner">
      <span>贵州大学机械工程学院保研经验开源共享站 · 薪火相传</span>
      <NavLink href="/">重温雪景封面</NavLink>
    </div></footer>
  </div>;
}
