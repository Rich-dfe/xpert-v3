"use client";

import ReactECharts from "echarts-for-react";
import {
  LoggerGraph,
  LoggerMeasurement,
  LoggerReading,
} from "@/types/chart";
import { exportCSV } from "@/lib/exportCsv";
import { useApplicationContext } from "@/context/ApplicationContext";
import { createDateFormatter } from "@/lib/helpers";
import { useChartTheme } from "@/hooks/useChartTheme";
import { Button } from "@/components/ui/button";

// Which reading field holds the wipe count.
const WIPE_COUNT_FIELD = "data1";

// Wiper events shown as markers, each on its own row.
// A marker is shown wherever the field value is above 0.
// level = height on the hidden 0-1 event axis (0.9 = near the top).
const wiperEvents = [
  {
    field: "data2",
    defaultName: "No Wipe With Obstruction",
    color: "#dc2626",
    symbol: "diamond",
    level: 0.9,
  },
  {
    field: "data3",
    defaultName: "Wipe With Obstruction",
    color: "#f59e0b",
    symbol: "triangle",
    level: 0.8,
  },
  {
    field: "data4",
    defaultName: "No Wipe No Obstruction",
    color: "#7c3aed",
    symbol: "circle",
    level: 0.7,
  },
];

interface LoggerChartProps {
  graph?: LoggerGraph;
  timezone: string;
  measurements: LoggerMeasurement[];
  colors?: {
    channel1: string;
    channel2?: string;
  };
}

// Read a value from a reading by field name.
function getValue(reading: LoggerReading, field: string): number | null {
  const value = reading[field as keyof LoggerReading];
  return typeof value === "number" ? value : null;
}

export default function ChartContainerWiper({
  graph,
  timezone,
  measurements,
  colors = {
    channel1: "#2563eb",
    channel2: "#dc2626",
  },
}: LoggerChartProps) {
  const { selectedLoggerUidHex, selectedLoggerName } = useApplicationContext();
  const { theme, backgroundColor, titleColor } = useChartTheme();

  const countName =
    measurements.find((m) => m.field === WIPE_COUNT_FIELD)?.name ??
    "Wipe Count";

  // Use the names from the API measurements where available.
  const events = wiperEvents.map((event) => ({
    ...event,
    name:
      measurements.find((m) => m.field === event.field)?.name ??
      event.defaultName,
  }));

  const dateFormatter = createDateFormatter(timezone);

  function handleDownloadCSV() {
    if (!graph?.readings?.length) return;

    const headers = [
      "Date / Time",
      countName,
      ...events.map((event) => event.name),
    ];

    const rows = graph.readings.map((reading) => [
      dateFormatter.format(new Date(reading.logDateTime * 1000)),
      String(getValue(reading, WIPE_COUNT_FIELD) ?? ""),
      ...events.map((event) => String(getValue(reading, event.field) ?? "")),
    ]);

    const timestamp = new Date()
      .toISOString()
      .replace(/:/g, "-")
      .replace(/\.\d{3}Z$/, "");

    exportCSV({
      filename: `logger-${selectedLoggerUidHex}-wiper-${timestamp}.csv`,
      headers,
      rows,
    });
  }

  function createChartOption(graph: LoggerGraph) {
    // Look up the full reading by time, for the tooltip.
    const readingsByTime = new Map(
      graph.readings.map((reading) => [reading.logDateTime * 1000, reading]),
    );

    // Markers sit at the event's own level, at the time the event happened.
    function eventMarkers(field: string, level: number) {
      return graph.readings
        .filter((reading) => (getValue(reading, field) ?? 0) > 0)
        .map((reading) => [reading.logDateTime * 1000, level]);
    }

    const series = [
      {
        name: countName,
        type: "line",
        color: colors.channel1,
        yAxisIndex: 0,
        showSymbol: false,
        sampling: "lttb",
        progressive: 5000,
        progressiveThreshold: 10000,
        smooth: false,
        data: graph.readings.map((reading) => [
          reading.logDateTime * 1000,
          getValue(reading, WIPE_COUNT_FIELD),
        ]),
      },
      ...events.map((event) => ({
        name: event.name,
        type: "scatter",
        color: event.color,
        symbol: event.symbol,
        symbolSize: 12,
        z: 3,
        yAxisIndex: 1,
        data: eventMarkers(event.field, event.level),
      })),
    ];

    return {
      title: {
        text: `${selectedLoggerName} - Lens Wiper`,
        left: "center",
        top: 30,
        textStyle: {
          fontSize: 16,
          fontWeight: "bold",
          color: titleColor,
        },
      },

      tooltip: {
        trigger: "axis",
        formatter: (params: any) => {
          if (!params?.length) return "";

          const time = params[0].value[0];
          const reading = readingsByTime.get(time);
          const formattedDate = dateFormatter.format(new Date(time));

          if (!reading) return formattedDate;

          return [
            formattedDate,
            `${countName}: ${getValue(reading, WIPE_COUNT_FIELD) ?? "-"}`,
            ...events
              .filter((event) => (getValue(reading, event.field) ?? 0) > 0)
              .map((event) => event.name),
          ].join("<br/>");
        },
      },

      animation: false,

      toolbox: {
        show: true,
        right: 20,
        top: 10,
        feature: {
          dataView: {
            show: true,
            readOnly: true,
            title: "View Data",
          },
          saveAsImage: {
            show: true,
            type: "png",
            name: "logger-wiper",
            title: "Save Chart",
            pixelRatio: 2,
          },
          restore: {
            show: true,
            title: "Reset Chart",
          },
        },
      },

      backgroundColor,

      legend: {
        top: 10,
      },

      grid: {
        left: "10%",
        right: "10%",
        bottom: "15%",
        top: "15%",
        containLabel: true,
      },

      xAxis: {
        type: "time",
        name: `Date / Time (${timezone})`,
        nameLocation: "middle",
        nameGap: 35,
        axisLabel: {
          formatter: (value: number) => dateFormatter.format(new Date(value)),
        },
      },

      yAxis: [
        {
          type: "value",
          name: countName,
          nameLocation: "middle",
          nameGap: 55,
          nameTextStyle: {
            fontWeight: "bold",
            fontSize: 14,
          },
          position: "left",
          scale: true,
          minInterval: 1,
          axisLabel: {
            fontSize: 11,
          },
        },
        {
          // Hidden fixed 0-1 axis for the event markers.
          type: "value",
          min: 0,
          max: 1,
          show: false,
        },
      ],

      dataZoom: [
        {
          type: "inside",
        },
        {
          type: "slider",
        },
      ],

      series,
    };
  }

  if (!graph?.readings?.length) {
    return (
      <div className="rounded-lg border bg-card p-4">
        No wiper logger readings available.
      </div>
    );
  }

  return (
    <div className="w-full rounded-lg border bg-card p-4">
      <div className="text-sm text-muted-foreground">
        Data points: <strong>{graph.readings.length.toLocaleString()}</strong>
      </div>

      <div className="mb-4 flex justify-end">
        <Button
          onClick={handleDownloadCSV}
        >
          Download CSV
        </Button>
      </div>

      <ReactECharts
        theme={theme}
        option={createChartOption(graph)}
        style={{
          height: "600px",
          width: "100%",
        }}
        notMerge={true}
        lazyUpdate={true}
      />
    </div>
  );
}
