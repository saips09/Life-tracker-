import { Health } from '../lib/types';
import { Palette } from '../theme';

export const healthColor = (c: Palette): Record<Health, string> => ({ healthy: c.good, okay: c.okay, unhealthy: c.bad, neutral: c.ink30 });
export const healthLabel: Record<Health, string> = { healthy: 'Healthy', okay: 'Okay', unhealthy: 'Treat', neutral: 'Neutral' };
