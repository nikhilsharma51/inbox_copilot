export function relativeTime(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) {
    const days = Math.floor(seconds / 86400);
    return days === 1 ? 'yesterday' : `${days}d ago`;
  }

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0]?.toUpperCase())
    .filter(Boolean)
    .join('')
    .slice(0, 2);
}

export function avatarColor(
  sender: string
): 'forest' | 'terracotta' | 'sage' | 'ink' | 'paper' | 'surface' {
  const colors = ['forest', 'terracotta', 'sage', 'ink', 'paper', 'surface'] as const;
  let hash = 0;

  for (let i = 0; i < sender.length; i++) {
    hash = ((hash << 5) - hash) + sender.charCodeAt(i);
    hash = hash & hash;
  }

  return colors[Math.abs(hash) % colors.length];
}

export function parseSender(sender: string): { name: string; email: string } {
  const match = sender.match(/^(.+?)\s*<(.+?)>$/);

  if (match) {
    return {
      name: match[1].trim(),
      email: match[2].trim(),
    };
  }

  return {
    name: sender,
    email: sender,
  };
}

export function parseNeedsReply(value: string | boolean): boolean {
  if (typeof value === 'boolean') return value;
  return ['true', 'yes', '1', 'needs_reply'].includes(String(value).toLowerCase());
}

export function parsePriority(value: string | number): number {
  const num = parseInt(String(value), 10);
  return isNaN(num) ? 0 : Math.max(0, Math.min(4, num));
}

export function parseConfidence(value: string | number): number {
  const num = parseFloat(String(value));
  return isNaN(num) ? 0 : Math.max(0, Math.min(1, num));
}
