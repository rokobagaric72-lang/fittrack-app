import { localIsoDate, type IsoDate } from '@newhere/domain';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Today's local calendar date; refreshes when the app returns to the foreground. */
export function useToday(): IsoDate {
  const [today, setToday] = useState(() => localIsoDate(new Date()));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(localIsoDate(new Date()));
    });
    return () => sub.remove();
  }, []);
  return today;
}
