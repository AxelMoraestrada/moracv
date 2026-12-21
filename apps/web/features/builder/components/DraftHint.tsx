'use client';
import { useEffect, useState } from 'react';
import { TemplateKind } from '@moracv/shared';
import { draftKey } from '../state/useResumeDraft';

/** Avisa si ya hay un borrador guardado en este navegador para esa plantilla. */
export function DraftHint({ kind }: { kind: TemplateKind }) {
  const [has, setHas] = useState(false);
  useEffect(() => { try { setHas(!!localStorage.getItem(draftKey(kind))); } catch { /* sin acceso */ } }, [kind]);
  return <span className="mt-4 block min-h-5 text-xs font-medium text-crimson">{has ? 'Tienes un borrador guardado: continuarás donde lo dejaste.' : ''}</span>;
}
