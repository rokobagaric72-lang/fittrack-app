import {
  computeProgress,
  deriveTaskViews,
  generateJourney,
  nextBestAction,
  upcomingDeadlines,
  type JourneyProgress,
  type TaskView,
} from '@newhere/domain';
import { useMemo } from 'react';
import { useAppStore } from '@/store/appStore';
import { useToday } from './useToday';

export interface JourneyData {
  views: TaskView[];
  progress: JourneyProgress;
  next: TaskView | null;
  deadlines: TaskView[];
}

/** Personal journey derived deterministically from onboarding answers + task states. */
export function useJourney(): JourneyData | null {
  const profile = useAppStore((s) => s.profile);
  const consent = useAppStore((s) => s.consentPersonalization);
  const taskStates = useAppStore((s) => s.taskStates);
  const today = useToday();

  const journey = useMemo(() => (profile && consent ? generateJourney(profile, today) : null), [profile, consent, today]);

  return useMemo(() => {
    if (!journey) return null;
    const views = deriveTaskViews(journey, taskStates, today);
    return { views, progress: computeProgress(views), next: nextBestAction(views), deadlines: upcomingDeadlines(views) };
  }, [journey, taskStates, today]);
}
