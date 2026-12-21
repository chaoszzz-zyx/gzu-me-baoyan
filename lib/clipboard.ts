export async function copyText(text: string) {
  if (navigator.clipboard) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch { /* A temporary selection also supports local previews without HTTPS. */ }
  }
  const opener = document.activeElement;
  const target = document.createElement('textarea');
  target.value = text;
  target.readOnly = true;
  target.style.cssText = 'position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none';
  (opener?.closest('dialog[open]') ?? document.body).append(target);
  target.select();
  try { return document.execCommand('copy'); }
  catch { return false; }
  finally {
    target.remove();
    if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
  }
}
