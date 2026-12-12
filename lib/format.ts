export function dateLabel(date: string) {
  return new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeZone: 'Asia/Shanghai' }).format(new Date(date));
}

export function sizeLabel(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  return bytes < 1024 ** 2 ? (bytes / 1024).toFixed(1) + ' KB' : (bytes / 1024 ** 2).toFixed(1) + ' MB';
}

