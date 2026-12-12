import Link from 'next/link';
import type { ReactNode } from 'react';

export function ContributionLink({ href, className, children }: {
  href: string; className: string; children: ReactNode;
}) {
  return href
    ? <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}</a>
    : <Link className={className} href="/contribute/">{children}</Link>;
}
