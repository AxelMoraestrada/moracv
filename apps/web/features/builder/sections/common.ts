import { MONTHS_ES, DateRange, ResumeData } from '@moracv/shared';
import type { Edit } from '../state/useResumeDraft';

export interface SectionProps { data: ResumeData; edit: Edit }

export const today = () => ({ month: MONTHS_ES[new Date().getMonth()], year: new Date().getFullYear() });
export const newRange = (): DateRange => ({ start: today(), end: 'en_curso' });
export const lines = (s: string) => s.split('\n');
