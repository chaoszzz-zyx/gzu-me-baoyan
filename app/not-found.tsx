import Link from 'next/link';

export default function NotFound() {
  return <div className="wrap page"><div className="empty"><h1>找不到这个页面</h1><Link className="button button-primary" href="/home/">返回学院主页</Link></div></div>;
}
