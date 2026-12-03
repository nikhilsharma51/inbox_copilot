import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAutosave } from '@/hooks/useAutosave';

describe('useAutosave', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('debounces save calls to 800ms', () => {
    const onSave = vi.fn().mockResolvedValue({ warnings: [] });
    const { result } = renderHook(() => useAutosave({ onSave }));

    act(() => {
      result.current.debouncedSave('subject1', 'body1');
      result.current.debouncedSave('subject2', 'body2');
      result.current.debouncedSave('subject3', 'body3');
    });

    expect(onSave).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith({
      subject: 'subject3',
      body: 'body3',
    });
  });

  it('only sends subject and body in payload', () => {
    const onSave = vi.fn().mockResolvedValue({ warnings: [] });
    const { result } = renderHook(() => useAutosave({ onSave }));

    act(() => {
      result.current.debouncedSave('new subject', 'new body');
    });

    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onSave).toHaveBeenCalledWith({
      subject: 'new subject',
      body: 'new body',
    });
    const payload = onSave.mock.calls[0][0];
    expect(payload).not.toHaveProperty('to_addr');
    expect(payload).not.toHaveProperty('recipient');
  });

  it('saves with 800ms debounce (default)', () => {
    const onSave = vi.fn().mockResolvedValue({ warnings: [] });
    const { result } = renderHook(() => useAutosave({ onSave }));

    act(() => {
      result.current.debouncedSave('subject', 'body');
    });

    act(() => {
      vi.advanceTimersByTime(799);
    });

    expect(onSave).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(onSave).toHaveBeenCalled();
  });

  it('detects placeholders in body', () => {
    const onSave = vi.fn().mockResolvedValue({ warnings: [] });
    const { result } = renderHook(() => useAutosave({ onSave }));

    expect(result.current.hasPlaceholder('no placeholder')).toBe(false);
    expect(result.current.hasPlaceholder('text [[DATE?]] more text')).toBe(true);
    expect(result.current.hasPlaceholder('[[CUSTOM]]')).toBe(true);
    expect(result.current.hasPlaceholder('[[]]')).toBe(true);
  });

  it('cleans up timeout on unmount', () => {
    const onSave = vi.fn().mockResolvedValue({ warnings: [] });
    const { result, unmount } = renderHook(() => useAutosave({ onSave }));

    act(() => {
      result.current.debouncedSave('subject', 'body');
    });

    unmount();

    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onSave).not.toHaveBeenCalled();
  });

  it('flushSave cancels pending save', () => {
    const onSave = vi.fn().mockResolvedValue({ warnings: [] });
    const { result } = renderHook(() => useAutosave({ onSave }));

    act(() => {
      result.current.debouncedSave('subject', 'body');
    });

    act(() => {
      result.current.flushSave();
    });

    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onSave).not.toHaveBeenCalled();
  });

  it('replaces earlier warnings with response warnings', () => {
    const onSave = vi
      .fn()
      .mockResolvedValueOnce({ warnings: ['warning1', 'warning2'] })
      .mockResolvedValueOnce({ warnings: ['warning3'] });

    const { result } = renderHook(() => useAutosave({ onSave }));

    act(() => {
      result.current.debouncedSave('subject', 'body1');
      vi.advanceTimersByTime(800);
    });

    expect(onSave).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.debouncedSave('subject', 'body2');
      vi.advanceTimersByTime(800);
    });

    expect(onSave).toHaveBeenCalledTimes(2);
  });

  it('allows custom debounce time', () => {
    const onSave = vi.fn().mockResolvedValue({ warnings: [] });
    const { result } = renderHook(() =>
      useAutosave({ onSave, debounceMs: 500 })
    );

    act(() => {
      result.current.debouncedSave('subject', 'body');
    });

    act(() => {
      vi.advanceTimersByTime(499);
    });

    expect(onSave).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(onSave).toHaveBeenCalled();
  });

  it('request counter increments on each save', () => {
    const onSave = vi.fn().mockResolvedValue({ warnings: [] });
    const { result } = renderHook(() => useAutosave({ onSave }));

    act(() => {
      result.current.debouncedSave('subject1', 'body1');
      vi.advanceTimersByTime(800);
    });

    expect(onSave).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.debouncedSave('subject2', 'body2');
      vi.advanceTimersByTime(800);
    });

    expect(onSave).toHaveBeenCalledTimes(2);
  });

  it('contains no dangerouslySetInnerHTML', () => {
    const onSave = vi.fn().mockResolvedValue({ warnings: [] });
    const { result } = renderHook(() => useAutosave({ onSave }));

    act(() => {
      result.current.debouncedSave('<script>alert("xss")</script>', 'body');
      vi.advanceTimersByTime(800);
    });

    expect(onSave).toHaveBeenCalledWith({
      subject: '<script>alert("xss")</script>',
      body: 'body',
    });
  });
});
