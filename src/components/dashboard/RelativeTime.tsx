import React from 'react';
import { useNow } from '../../hooks/useNow';
import { formatRelativeSeconds } from '../../utils/deviceFormat';

/** "5 dtk lalu" label with its own clock so the parent page does not re-render every second. */
export const RelativeTime: React.FC<{ iso: string }> = ({ iso }) => {
  const nowMs = useNow(1000);
  return <>{formatRelativeSeconds(iso, nowMs)}</>;
};
