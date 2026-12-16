import { Bookmark, Plus } from 'lucide-react';
import { imageSource } from '@/lib/assets';
import { withBasePath } from '@/lib/paths';
import { NavLink, Topbar } from '@/components/motion';
import { SiteVisitStats } from '@/components/visit-stats';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const logo = imageSource('universities/logos/gzu') ?? '/images/site-mark.svg';
  return <div className="site-shell">
    <Topbar><nav className="wrap nav" aria-label="全站导航">
      <NavLink className="site-brand" href="/home/"><img src={withBasePath(logo)} width={39} height={39} alt="" /><span>贵大机械 <b>·</b> 保研经验站</span></NavLink>
      <div className="nav-center"><NavLink href="/bookmarks/"><Bookmark size={17} />我的收藏</NavLink></div>
      <div className="nav-right"><NavLink href="/contribute/" className="button button-primary nav-submit"><Plus size={17} />分享经验 / 入面信息</NavLink></div>
    </nav></Topbar>
    <main className="main-content">{children}</main>
    <footer className="footer"><div className="wrap footer-inner">
      <span>贵大机械学子自发维护 · 民间保研经验共享站（非官方）</span>
      <div className="footer-right">
        <SiteVisitStats />
        <NavLink href="/">返回欢迎页</NavLink>
      </div>
    </div></footer>
  </div>;
}
