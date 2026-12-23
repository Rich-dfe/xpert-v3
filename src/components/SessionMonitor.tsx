"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

// Only warn once the session is this close to expiring.
const WARNING_MINUTES = 10;

export default function SessionMonitor() {
  const { data: session } = useSession();

  const [minutesRemaining, setMinutesRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (!session?.expiresAt) {
      return;
    }

    const updateCounter = () => {
      const now = Math.floor(Date.now() / 1000);

      const remaining = Math.floor(
        (session.expiresAt - now) / 60
      );

      setMinutesRemaining(remaining);
    };

    updateCounter();

    const timer = setInterval(updateCounter, 60000);

    return () => clearInterval(timer);

  }, [session]);

  if (minutesRemaining === null || minutesRemaining > WARNING_MINUTES) {
    return null;
  }

  return (
    minutesRemaining > 0 ? <div className="text-sm text-amber-700 dark:text-amber-400">Session: {minutesRemaining} mins remaining</div> : <div className="text-sm text-destructive animate-pulse">Session Expired: {Math.abs(minutesRemaining)} mins ago</div>
  );
}