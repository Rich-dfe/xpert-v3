"use client";

import ReactECharts from "echarts-for-react";
import * as echarts from "echarts";
import { DiagnosticSeries, ClockChangeEvent } from "@/types/diagnostic";
import { useApplicationContext } from "@/context/ApplicationContext";
import { createDateFormatter } from "@/lib/helpers";
import { useChartTheme } from "@/hooks/useChartTheme";

// All diagnostic charts share this group so zoom and tooltips stay in sync.
const CHART_GROUP = "diagnostics";

// Clock moved forward = green, moved backwards = red.
const CLOCK_FORWARD_COLOR = "#16a34a";
const CLOCK_BACKWARD_COLOR = "#dc2626";

// Firmware changes are marked on every chart.
const FIRMWARE_SERIES_ID = "firmwareVersion";
const FIRMWARE_CHANGE_COLOR = "#7c3aed";

// Display settings for each series id returned by the API.
// step = the value jumps between whole values (versions, counts).
const seriesDisplay: Record<
  string,
  { color: string; step: boolean; decimals: number }
> = {
  batteryVoltage: { color: "#16a34a", step: false, decimals: 3 },
  batteryLife: { color: "#0d9488", step: false, decimals: 0 },
  rssi: { color: "#2563eb", step: false, decimals: 0 },
  resetCount: { color: "#ea580c", step: true, decimals: 0 },
  firmwareVersion: { color: "#7c3aed", step: true, decimals: 2 },
  settingsVersion: { color: "#db2777", step: true, decimals: 0 },
};

const defaultDisplay = { color: "#2563eb", step: false, decimals: 2 };

interface DiagnosticChartProps {
  series: DiagnosticSeries[];
  clockChanges: ClockChangeEvent[];
  timezone: string;
}

// Turn a clock offset in seconds into e.g. "+2d 6h 2m" or "-3m 40s".
function formatOffset(offsetSeconds: number): string {
  const sign = offsetSeconds < 0 ? "-" : "+";
  let remaining = Math.abs(offsetSeconds);

  const days = Math.floor(remaining / 86400);
  remaining %= 86400;
  const hours = Math.floor(remaining / 3600);
  remaining %= 3600;
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  if (!days && !hours && seconds) parts.push(`${seconds}s`);

  return `${sign}${parts.join(" ") || "0s"}`;
}

// Add each chart to the shared group so they zoom together.
function connectChart(chart: echarts.ECharts) {
  chart.group = CHART_GROUP;
  echarts.connect(CHART_GROUP);
}

export default function ChartContainerDiagnostic({
  series,
  clockChanges,
  timezone,
}: DiagnosticChartProps) {
  const { selectedLoggerName } = useApplicationContext();
  const { theme, backgroundColor, titleColor } = useChartTheme();

  const dateFormatter = createDateFormatter(timezone);

  // Find the points where the firmware version changed.
  // Firmware is reported often, so only changes are marked.
  const firmwarePoints =
    series.find((item) => item.id === FIRMWARE_SERIES_ID)?.points ?? [];

  const firmwareChanges = firmwarePoints.filter(
    (point, index) =>
      index > 0 && point.value !== firmwarePoints[index - 1].value,
  );

  // Firmware changes are drawn as dashed vertical lines on every chart,
  // labelled with the new version.
  const firmwareChangeLines = {
    symbol: "none",
    silent: true,
    lineStyle: {
      type: "dashed",
      color: FIRMWARE_CHANGE_COLOR,
    },
    label: {
      show: true,
      position: "insideEndTop",
      color: FIRMWARE_CHANGE_COLOR,
      fontSize: 10,
    },
    data: firmwareChanges.map((point) => ({
      xAxis: point.logDateTime * 1000,
      label: {
        formatter: `v${point.value.toFixed(2)}`,
      },
    })),
  };

  // Shared x axis and zoom settings so every chart lines up.
  const baseOption = {
    animation: false,
    backgroundColor,
    grid: {
      left: 20,
      right: 30,
      top: 50,
      bottom: 60,
      containLabel: true,
    },
    xAxis: {
      type: "time",
      axisLabel: {
        formatter: (value: number) => dateFormatter.format(new Date(value)),
        hideOverlap: true,
      },
    },
    dataZoom: [
      {
        type: "inside",
      },
      {
        type: "slider",
        height: 20,
        bottom: 10,
      },
    ],
  };

  function createSeriesOption(item: DiagnosticSeries) {
    const display = seriesDisplay[item.id] ?? defaultDisplay;
    const unit = item.unit ? ` ${item.unit}` : "";

    return {
      ...baseOption,
      title: {
        text: item.unit ? `${item.name} (${item.unit})` : item.name,
        left: "center",
        top: 10,
        textStyle: {
          fontSize: 14,
          fontWeight: "bold",
          color: titleColor,
        },
      },
      tooltip: {
        trigger: "axis",
        formatter: (params: any) => {
          if (!params?.length) return "";

          const [time, value] = params[0].value;

          return [
            dateFormatter.format(new Date(time)),
            `${item.name}: ${Number(value).toFixed(display.decimals)}${unit}`,
          ].join("<br/>");
        },
      },
      yAxis: {
        type: "value",
        scale: true,
        minInterval: display.decimals === 0 ? 1 : undefined,
        axisLabel: {
          fontSize: 11,
          formatter: (value: number) => value.toFixed(display.decimals),
        },
      },
      series: [
        {
          name: item.name,
          type: "line",
          color: display.color,
          step: display.step ? "end" : false,
          showSymbol: false,
          smooth: false,
          data: item.points.map((point) => [
            point.logDateTime * 1000,
            point.value,
          ]),
          markLine: firmwareChangeLines,
        },
      ],
    };
  }

  function createClockChangeOption() {
    return {
      ...baseOption,
      title: {
        text: "Clock Changes",
        left: "center",
        top: 10,
        textStyle: {
          fontSize: 14,
          fontWeight: "bold",
          color: titleColor,
        },
      },
      tooltip: {
        trigger: "item",
        formatter: (params: any) => {
          const [time, offset] = params.value;

          return [
            dateFormatter.format(new Date(time)),
            `Clock moved: ${formatOffset(offset)}`,
          ].join("<br/>");
        },
      },
      yAxis: {
        type: "value",
        axisLabel: {
          fontSize: 11,
          formatter: (value: number) => formatOffset(value),
        },
      },
      series: [
        {
          name: "Clock Change",
          type: "scatter",
          itemStyle: {
            color: (params: { value: number[] }) =>
              params.value[1] < 0 ? CLOCK_BACKWARD_COLOR : CLOCK_FORWARD_COLOR,
          },
          symbol: "diamond",
          symbolSize: 12,
          data: clockChanges.map((change) => [
            change.logDateTime * 1000,
            change.offsetSeconds,
          ]),
        },
      ],
    };
  }

  return (
    <div className="space-y-4">
      <div className="text-sm text-muted-foreground">
        {selectedLoggerName} - times shown in <strong>{timezone}</strong>.
        Dashed purple lines mark firmware version changes.
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {series.map((item) => (
          <div key={item.id} className="rounded-lg border bg-card p-2">
            {item.points.length > 0 ? (
              <ReactECharts
                theme={theme}
                option={createSeriesOption(item)}
                style={{ height: "300px", width: "100%" }}
                notMerge={true}
                lazyUpdate={true}
                onChartReady={connectChart}
              />
            ) : (
              <div className="flex h-[300px] flex-col items-center justify-center text-sm text-muted-foreground">
                <strong className="text-foreground">{item.name}</strong>
                No data in this date range.
              </div>
            )}
          </div>
        ))}

        <div className="rounded-lg border bg-card p-2">
          {clockChanges.length > 0 ? (
            <ReactECharts
              theme={theme}
              option={createClockChangeOption()}
              style={{ height: "300px", width: "100%" }}
              notMerge={true}
              lazyUpdate={true}
              onChartReady={connectChart}
            />
          ) : (
            <div className="flex h-[300px] flex-col items-center justify-center text-sm text-muted-foreground">
              <strong className="text-foreground">Clock Changes</strong>
              No clock changes in this date range.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
