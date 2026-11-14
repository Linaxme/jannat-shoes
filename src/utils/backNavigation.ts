import { useEffect, useRef } from 'react';

type BackHandler = {
  id: symbol;
  onBack: () => void;
};

const handlerStack: BackHandler[] = [];

export function registerBackHandler(onBack: () => void): () => void {
  const id = Symbol('back-handler');
  handlerStack.push({ id, onBack });
  if (typeof window !== 'undefined' && (!window.history.state || !window.history.state.lixaGuard)) {
    window.history.pushState({ lixaGuard: true }, '');
  }
  return () => {
    const idx = handlerStack.findIndex((h) => h.id === id);
    if (idx !== -1) {
      handlerStack.splice(idx, 1);
    }
  };
}

export function consumeTopBackHandler(): boolean {
  if (handlerStack.length === 0) return false;
  const top = handlerStack[handlerStack.length - 1];
  if (top) {
    top.onBack();
    return true;
  }
  return false;
}

/**
 * Registers a step-by-step back handler while `isActive` is true.
 * Supports nested modals (LIFO order: most recently opened modal closes first).
 */
export function useBackHandler(isActive: boolean, onBack: () => void): void {
  const callbackRef = useRef(onBack);
  callbackRef.current = onBack;

  useEffect(() => {
    if (!isActive) return;
    const unregister = registerBackHandler(() => {
      callbackRef.current();
    });
    return unregister;
  }, [isActive]);
}
