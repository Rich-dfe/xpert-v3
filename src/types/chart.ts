
export interface LoggerReading {
  createdAt: number;
  data1: number;
  data2: number;
  loggerUid: string;
  ttlDate: number;
  type: number;
  logDateTime: number;

  s1: number | null;
  s2: number | null;
  s3: number | null;
  s4: number | null;
  s5: number | null;
  s1t: number | null;
  s2t: number | null;
  s3t: number | null;
  s4t: number | null;
  s5t: number | null;
  s11t: number | null;
}

export interface LoggerMeasurement {
  field: string;
  name: string;
  availableUnits: string[];
  defaultUnit: string;
}

export interface ChartDataMetadata {
  downsampled: boolean;
  algorithm: string;
  originalPoints: number;
  resultingPoints: number;
  reductionPercentage: number;
}

// New API graph structure
export interface LoggerGraph {
  id: string;
  name: string;
  fields: string[];
  readings: LoggerReading[];
}

// Complete API response
export interface LoggerGraphResponse {
  success: boolean;
  graphs: LoggerGraph[];
  measurements: LoggerMeasurement[];
  metadata?: ChartDataMetadata;
  thresholdValues?: number[] | null;
}

// Data structure expected by the existing ChartContainer
export interface LoggerChartResponse {
  success: boolean;
  readings: LoggerReading[];
  measurements: LoggerMeasurement[];
  metadata?: ChartDataMetadata;
  thresholdValues?: number[] | null;
}
