export interface AuditActivity {
  logDateTime: number;
  userId: string;
  userName: string | null; // null = the user no longer exists
  action: string;
  resource: string;
  data: Record<string, unknown>;
}

export interface AuditActivityResponse {
  success: boolean;
  message?: string;
  timezone?: string;
  activities: AuditActivity[];
  truncated: boolean; // true = there are older activities in the range that weren't returned
}
