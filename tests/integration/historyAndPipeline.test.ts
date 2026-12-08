import { describe, expect, it } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useHistory } from '@/hooks/useHistory';
import { getActiveEntitlements, MONETIZATION_FLAGS } from '@/config/app.config';
import { AI_MODEL_LIST } from '@/config/models.config';

describe('History state, entitlements & model registry integration', () => {
  it('supports undo, redo, and reset cleanly', () => {
    const { result } = renderHook(() => useHistory('initial'));

    act(() => result.current.push('step-1'));
    act(() => result.current.push('step-2'));
    expect(result.current.present).toBe('step-2');
    expect(result.current.canUndo).toBe(true);

    act(() => result.current.undo());
    expect(result.current.present).toBe('step-1');
    expect(result.current.canRedo).toBe(true);

    act(() => result.current.redo());
    expect(result.current.present).toBe('step-2');

    act(() => result.current.reset('clean'));
    expect(result.current.present).toBe('clean');
    expect(result.current.canUndo).toBe(false);
  });

  it('keeps monetization disabled in v1 and verifies all model licenses', () => {
    expect(MONETIZATION_FLAGS.enabled).toBe(false);
    expect(getActiveEntitlements().tier).toBe('free');

    for (const model of AI_MODEL_LIST) {
      expect(['Apache-2.0', 'MIT']).toContain(model.license);
      expect(model.revision.length).toBe(40);
      expect(model.downloadUrl).toContain(model.revision);
    }
  });
});
