'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { emptyResume, isResumeData, ResumeData, TemplateKind, templateKindOf, WizardDraft } from '@moracv/shared';

/** Cada plantilla tiene su propio borrador. La clave de "sin experiencia" conserva el nombre original (no se pierden borradores). */
export const draftKey = (kind: TemplateKind) => (kind === 'sin-experiencia' ? 'moracv:draft:v1' : `moracv:draft:v1:${kind}`);

/** Guarda un CV como borrador de SU plantilla (para abrirlo al cambiar de plantilla). */
export function storeDraft(data: ResumeData) {
  const kind = templateKindOf(data);
  try {
    localStorage.setItem(draftKey(kind), JSON.stringify({ step: 0, data, savedAt: new Date().toISOString() } satisfies WizardDraft));
  } catch { /* sin acceso al almacenamiento */ }
}

export type Edit = (fn: (draft: ResumeData) => void) => void;

/**
 * Borrador local-first: todo vive en localStorage; no se envía nada al servidor.
 * `hydrated` evita mostrar un formulario vacío antes de leer el borrador guardado.
 */
export function useResumeDraft(kind: TemplateKind = 'sin-experiencia') {
  const KEY = draftKey(kind);
  const [data, setData] = useState<ResumeData>(() => emptyResume(kind));
  const [hydrated, setHydrated] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [storageError, setStorageError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const draft = JSON.parse(raw) as WizardDraft;
        if (isResumeData(draft?.data) && templateKindOf(draft.data) === kind) {
          setData(draft.data);
          setSavedAt(draft.savedAt);
        }
      }
    } catch {
      /* borrador dañado: se empieza en blanco */
    }
    setHydrated(true);
  }, [KEY, kind]);

  // Guardado con pausa de 400 ms para no escribir en cada tecla.
  useEffect(() => {
    if (!hydrated) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      try {
        const savedAtNow = new Date().toISOString();
        localStorage.setItem(KEY, JSON.stringify({ step: 0, data, savedAt: savedAtNow } satisfies WizardDraft));
        setSavedAt(savedAtNow);
        setStorageError(false);
      } catch {
        setStorageError(true); // modo privado o almacenamiento lleno
      }
    }, 400);
    return () => clearTimeout(timer.current);
  }, [data, hydrated, KEY]);

  const edit: Edit = useCallback((fn) => {
    setData((prev) => {
      const next = structuredClone(prev);
      fn(next);
      next.meta.updatedAt = new Date().toISOString();
      return next;
    });
  }, []);

  const replace = useCallback((next: ResumeData) => setData(next), []);
  const clear = useCallback(() => {
    setData(emptyResume(kind));
    try { localStorage.removeItem(KEY); } catch { /* sin acción */ }
    setSavedAt(null);
  }, [kind, KEY]);

  return { data, edit, replace, clear, hydrated, savedAt, storageError, isValidFile: isResumeData };
}

export const newId = () => crypto.randomUUID();
