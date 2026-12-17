export interface DiagnosticPoint {
  logDateTime: number;
  value: number;
}

export interface DiagnosticSeries {
  id: string;
  name: string;
  unit: string;
  points: DiagnosticPoint[];
}

// offsetSeconds is how far the clock was moved (negative = backwards)
export interface ClockChangeEvent {
  logDateTime: number;
  offsetSeconds: number;
}

export interface DiagnosticChartDataResponse {
  success: boolean;
  message?: string;
  timezone?: string;
  series: DiagnosticSeries[];
  clockChanges: ClockChangeEvent[];
}
