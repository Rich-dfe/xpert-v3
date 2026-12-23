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

// Soil sensors on the rod. Each gets its own chart with
// moisture on the left y-axis and temperature on the right.
// Only sensors listed in the graph fields (the fitted ones) are shown.
// color = the sensor's moisture line on the logger temperature chart.
const mptSensors = [
  { id: 1, moisture: "s1", temperature: "s1t", color: "#25a2eb" },
  { id: 2, moisture: "s2", temperature: "s2t", color: "#16a34a" },
  { id: 3, moisture: "s3", temperature: "s3t", color: "#7c3aed" },
  { id: 4, moisture: "s4", temperature: "s4t", color: "#0d9488" },
  { id: 5, moisture: "s5", temperature: "s5t", color: "#db2777" },
];

// Which reading field holds the logger temperature.
const LOGGER_TEMPERATURE_FIELD = "s11t";

interface ChartLine {
  field: string;
  defaultName: string;
  color: string;
  // Lines with the same yAxisIndex share an axis. Defaults to one axis per line.
  yAxisIndex?: number;
  // Axis title when the axis is shared by several lines.
  axisName?: string;
  // Hidden until switched on by clicking the chart key.
  hidden?: boolean;
}

interface LoggerChartProps {
  sensorGraph?: LoggerGraph;
  loggerGraph?: LoggerGraph;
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

export default function ChartContainerMultiProfile({
  sensorGraph,
  loggerGraph,
  timezone,
  measurements,
  colors = {
    channel1: "#2563eb",
    channel2: "#dc2626",
  },
}: LoggerChartProps) {
  const { selectedLoggerUidHex, selectedLoggerName } = useApplicationContext();
  const { theme, backgroundColor, titleColor } = useChartTheme();

  const dateFormatter = createDateFormatter(timezone);

  function getMeasurement(field: string) {
    return measurements.find((measurement) => measurement.field === field);
  }

  function getLineName(line: ChartLine) {
    return getMeasurement(line.field)?.name ?? line.defaultName;
  }

  function handleDownloadCSV(
    graph: LoggerGraph,
    lines: ChartLine[],
    fileName: string,
  ) {
    if (!graph.readings.length) return;

    const headers = ["Date / Time", ...lines.map((line) => getLineName(line))];

    const rows = graph.readings.map((reading) => [
      dateFormatter.format(new Date(reading.logDateTime * 1000)),
      ...lines.map((line) => {
        const value = getValue(reading, line.field);
        return value == null ? "" : String(value);
      }),
    ]);

    const timestamp = new Date()
      .toISOString()
      .replace(/:/g, "-")
      .replace(/\.\d{3}Z$/, "");

    exportCSV({
      filename: `logger-${selectedLoggerUidHex}-${fileName}-${timestamp}.csv`,
      headers,
      rows,
    });
  }

  function createChartOption(
    graph: LoggerGraph,
    graphName: string,
    lines: ChartLine[],
  ) {
    // One line per field. First y-axis on the left, the rest on the right.
    const series = lines.map((line, index) => ({
      name: getLineName(line),
      type: "line",
      color: line.color,
      yAxisIndex: line.yAxisIndex ?? index,
      showSymbol: false,
      sampling: "lttb",
      progressive: 5000,
      progressiveThreshold: 10000,
      smooth: false,
      data: graph.readings.map((reading) => [
        reading.logDateTime * 1000,
        getValue(reading, line.field),
      ]),
    }));

    // One axis per yAxisIndex, named from the first line on it.
    const axisLines = lines.filter(
      (line, index) =>
        lines.findIndex(
          (other, otherIndex) =>
            (other.yAxisIndex ?? otherIndex) === (line.yAxisIndex ?? index),
        ) === index,
    );

    const yAxis = axisLines.map((line, index) => ({
      type: "value",
      name: `${line.axisName ?? getLineName(line)} (${getMeasurement(line.field)?.defaultUnit ?? ""})`,
      nameLocation: "middle",
      nameGap: 55,
      nameTextStyle: {
        fontWeight: "bold",
        fontSize: 14,
      },
      position: index === 0 ? "left" : "right",
      scale: true,
      axisLabel: {
        fontSize: 11,
      },
    }));

    return {
      title: {
        text: `${selectedLoggerName} - ${graphName}`,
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

          const date = new Date(params[0].value[0]);

          const formattedDate = dateFormatter.format(date);

          return `${formattedDate}<br/>${params
            .map(
              (item: any) =>
                `${item.marker} ${item.seriesName}: ${item.value[1]}`,
            )
            .join("<br/>")}`;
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
            name: `logger-${graphName}`,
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
        // Lines switched off until the user clicks them in the key.
        selected: Object.fromEntries(
          lines
            .filter((line) => line.hidden)
            .map((line) => [getLineName(line), false]),
        ),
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

      yAxis,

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

  function renderGraph(
    graph: LoggerGraph | undefined,
    graphName: string,
    lines: ChartLine[],
  ) {
    if (!graph?.readings?.length) {
      return (
        <div className="rounded-lg border bg-card p-4">
          No {graphName} logger readings available.
        </div>
      );
    }

    // Readings that have a value for at least one line on this chart.
    const dataPointCount = graph.readings.filter((reading) =>
      lines.some((line) => getValue(reading, line.field) != null),
    ).length;

    // There are readings but none for this chart, e.g. a sensor that isn't fitted.
    if (dataPointCount === 0) {
      return (
        <div className="rounded-lg border bg-card p-4">
          No {graphName} values recorded in this date range. If this sensor
          isn&apos;t fitted, check the sensor count in the sensor settings.
        </div>
      );
    }

    return (
      <div className="w-full rounded-lg border bg-card p-4">
        <div className="text-sm text-muted-foreground">
          Data points: <strong>{dataPointCount.toLocaleString()}</strong>
        </div>

        <div className="mb-4 flex justify-end">
          <Button
            onClick={() =>
              handleDownloadCSV(
                graph,
                lines,
                graphName.toLowerCase().replace(/\s+/g, "-"),
              )
            }
          >
            Download CSV
          </Button>
        </div>

        <ReactECharts
          theme={theme}
          option={createChartOption(graph, graphName, lines)}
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

  if (!measurements.length) {
    return (
      <div className="rounded-lg border bg-card p-4">
        No logger measurement information available.
      </div>
    );
  }

  // The API only lists the fitted sensors in the graph fields.
  const fittedSensors = mptSensors.filter((sensor) =>
    sensorGraph?.fields?.includes(sensor.moisture),
  );

  // Charts follow the physical layout: the logger sits on top of the rod,
  // then sensor 1 down to the deepest sensor.
  return (
    <div className="space-y-6">
      <div>
        <h2 className="mb-3 text-lg font-semibold">Logger Temperature</h2>

        {/* Soil moisture lines are included so they can be compared in one place. */}
        {renderGraph(loggerGraph, "Logger Temperature", [
          {
            field: LOGGER_TEMPERATURE_FIELD,
            defaultName: "Logger Temperature",
            color: colors.channel2 ?? "#dc2626",
            yAxisIndex: 0,
          },
          ...fittedSensors.map((sensor) => ({
            field: sensor.moisture,
            defaultName: `Sensor ${sensor.id} Moisture`,
            color: sensor.color,
            yAxisIndex: 1,
            axisName: "Soil Moisture",
            hidden: true,
          })),
        ])}
      </div>

      {fittedSensors.length === 0 && (
        <div className="rounded-lg border bg-card p-4">
          No soil sensor readings available.
        </div>
      )}

      {fittedSensors.map((sensor) => (
        <div key={sensor.id}>
          <h2 className="mb-3 text-lg font-semibold">Sensor {sensor.id}</h2>

          {renderGraph(sensorGraph, `Sensor ${sensor.id}`, [
            {
              field: sensor.moisture,
              defaultName: `Sensor ${sensor.id} Moisture`,
              color: colors.channel1,
            },
            {
              field: sensor.temperature,
              defaultName: `Sensor ${sensor.id} Temperature`,
              color: colors.channel2 ?? "#dc2626",
            },
          ])}
        </div>
      ))}
    </div>
  );
}
