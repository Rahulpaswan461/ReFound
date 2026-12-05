/** True when a home-screen shortcut should be ignored: typing, a modifier, or another layer is open. */
export function shortcutBlocked(event: KeyboardEvent): boolean {
  if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented || event.isComposing) return true;
  const target = event.target as HTMLElement | null;
  if (target?.closest?.('input, textarea, select, [contenteditable="true"]')) return true;
  return !!document.querySelector('.menu, .panel, .veil');
}
