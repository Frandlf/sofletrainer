type ShortcutKey = Pick<KeyboardEvent, 'key' | 'repeat' | 'isComposing' | 'ctrlKey' | 'altKey' | 'metaKey' | 'shiftKey'>;

export class DoubleSpaceShortcut {
  private lastSpaceAt: number | null = null;

  reset(): void {
    this.lastSpaceAt = null;
  }

  handle(event: ShortcutKey, now: number, enabled: boolean): 'ignored' | 'waiting' | 'triggered' {
    if (!enabled || event.key !== ' ' || event.isComposing
      || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) {
      this.reset();
      return 'ignored';
    }
    if (event.repeat) {
      this.reset();
      return 'waiting';
    }
    const elapsed = this.lastSpaceAt === null ? Infinity : now - this.lastSpaceAt;
    if (elapsed >= 0 && elapsed <= 500) {
      this.reset();
      return 'triggered';
    }
    this.lastSpaceAt = now;
    return 'waiting';
  }
}
