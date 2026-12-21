import type { backgroundFields, batches, tipFields } from './catalog';

export type Background = Record<(typeof backgroundFields)[number][0], string>;
export const avatars = ['teal', 'blue', 'rose', 'amber', 'violet'] as const;
export type Person = Background & {
  id: string; name: string; grade: string; avatar: (typeof avatars)[number]; photo?: string;
};

export type Batch = (typeof batches)[number];
type Entry = { id: string; authorId: string; major: string; university: string; batch: Batch; year: number; interview_level: string; college: string };
export type LocalAttachment = { type: 'file' | 'image'; name: string; path: string; size?: number };
export type CloudAttachment = { type: 'cloud'; name: string; url: string; code?: string };
export type Attachment = LocalAttachment | CloudAttachment;
export type Post = Entry & Record<(typeof tipFields)[number][0], string> & {
  date: string; process: string; interview: string; attachments: Attachment[];
};
export type FeedPost = Post & { author: Person };
export type Shortlist = Entry & { note: string };
export type ShortlistEntry = Shortlist & { author: Person };
export type SiteConfig = {
  experienceFormUrl: string; shortlistFormUrl: string;
  contactEmail: string; repositoryUrl: string; donateEnabled: boolean;
};
