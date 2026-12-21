'use client';
import { useEffect } from 'react';
import { trackVisit } from '@/lib/analytics';

/** Cuenta una visita anónima por sesión (respeta "No rastrear"). No dibuja nada. */
export function TrackVisit() {
  useEffect(() => { trackVisit(); }, []);
  return null;
}
