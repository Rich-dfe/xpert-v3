// ---- Check the user group for authorization tasks ---- 

export function isSuper(user: { groups?: string[] }) {
  return user.groups?.includes("super-user") ?? false;
}

export function isAdmin(user: { groups?: string[] }) {
  return user.groups?.includes("admin") ?? false;
}

export function isUser(user: { groups?: string[] }) {
  return user.groups?.includes("user") ?? false;
}

export function isSuperOrAdmin(user?: { groups?: string[] }) {
  return (user?.groups?.includes("super-user") === true || user?.groups?.includes("admin") === true);
}

// API errors arrive as a JSON string e.g. {"message":"Group not found."}. Return just the message.
export function getApiErrorMessage(error?: Error | null) {
  try {
    return JSON.parse(error?.message ?? "").message || "Please try again.";
  } catch {
    return error?.message || "Please try again.";
  }
}

export function calculateStopDate(startDate: Date, interval: number): Date | undefined{
  const durationDays = loggerDurationDays[interval];

  if(!durationDays){
    return;
  }

  const stopDate = new Date(startDate);

  stopDate.setDate(stopDate.getDate() + durationDays);

  return stopDate;
}

const loggerDurationDays: Record<number,number> = {
    10: 6,
    30: 18
  }

  export function createDateFormatter(
  timezone: string,
  options?: Intl.DateTimeFormatOptions
) {
  const validTimezone = timezone || "UTC";
  
  return new Intl.DateTimeFormat("en-NZ", {
    timeZone: validTimezone,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    ...options,
  });
}

// -------------------------------------------------------