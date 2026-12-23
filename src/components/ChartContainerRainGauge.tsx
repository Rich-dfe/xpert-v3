
"use client";

import ReactECharts from "echarts-for-react";
import {
  LoggerGraph,
  LoggerMeasurement,
} from "@/types/chart";
import { exportCSV } from "@/lib/exportCsv";
import { useApplicationContext } from "@/context/ApplicationContext";
import { createDateFormatter } from "@/lib/helpers";
import { useChartTheme } from "@/hooks/useChartTheme";
import { Button } from "@/components/ui/button";

interface LoggerChartProps {
  eventGraph?: LoggerGraph;
  timedGraph?: LoggerGraph;
  timezone: string;
  measurements: LoggerMeasurement[];
  colors?: {
    channel1: string;
    channel2?: string;
  };
}

export default function ChartContainerRainGauge({
  eventGraph,
  timedGraph,
  timezone,
  measurements,
  colors = {
    channel1: "#2563eb",
    channel2: "#dc2626",
  },
}: LoggerChartProps) {
  const {
    selectedLoggerUidHex,
    selectedLoggerName,
  } = useApplicationContext();
  const { theme, backgroundColor, titleColor } = useChartTheme();

  const primaryMeasurement = measurements.find(
    (measurement) => measurement.field === "data1",
  );

  const secondaryMeasurement = measurements.find(
    (measurement) => measurement.field === "data2",
  );

  const dateFormatter = createDateFormatter(timezone);

  function handleDownloadCSV(
    graph: LoggerGraph | undefined,
    graphName: string,
  ) {
    if (!graph?.readings?.length) return;

    const headers = [
      "Date / Time",
      primaryMeasurement?.name ?? "Rainfall",
      secondaryMeasurement?.name ?? "Temperature",
    ];

    const rows = graph.readings.map((reading) => [
      dateFormatter.format(new Date(reading.logDateTime * 1000)),
      reading.data1 == null ? "" : String(reading.data1),
      reading.data2 == null ? "" : String(reading.data2),
    ]);

    const timestamp = new Date()
      .toISOString()
      .replace(/:/g, "-")
      .replace(/\.\d{3}Z$/, "");

    exportCSV({
      filename: `logger-${selectedLoggerUidHex}-${graphName}-${timestamp}.csv`,
      headers,
      rows,
    });
  }

  function createChartOption(
    graph: LoggerGraph,
    graphName: string,
  ) {
    const series = [
      {
        name: primaryMeasurement?.name ?? "Rainfall",
        type: "bar",
        color: "#2563eb",
        yAxisIndex: 0,
        showSymbol: false,
        sampling: "lttb",
        progressive: 5000,
        progressiveThreshold: 10000,
        smooth: false,
        data: graph.readings.map((reading) => [
          reading.logDateTime * 1000,
          reading.data1,
        ]),
      },
      {
        name: secondaryMeasurement?.name ?? "Temperature",
        type: "line",
        color: colors.channel2 ?? "#dc2626",
        yAxisIndex: 1,
        showSymbol: false,
        sampling: "lttb",
        progressive: 5000,
        progressiveThreshold: 10000,
        smooth: false,
        data: graph.readings.map((reading) => [
          reading.logDateTime * 1000,
          reading.data2,
        ]),
      },
    ];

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
          name: `${primaryMeasurement?.name ?? "Rainfall"} (${primaryMeasurement?.defaultUnit ?? ""})`,
          nameLocation: "middle",
          nameGap: 55,
          nameTextStyle: {
            fontWeight: "bold",
            fontSize: 14,
          },
          position: "left",
          scale: true,
          axisLabel: {
            fontSize: 11,
          },
        },
        {
          type: "value",
          name: `${secondaryMeasurement?.name ?? "Temperature"} (${secondaryMeasurement?.defaultUnit ?? ""})`,
          nameLocation: "middle",
          nameGap: 55,
          nameTextStyle: {
            fontWeight: "bold",
            fontSize: 14,
          },
          position: "right",
          scale: true,
          axisLabel: {
            fontSize: 11,
          },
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

  function renderGraph(
    graph: LoggerGraph | undefined,
    graphName: string,
  ) {
    if (!graph?.readings?.length) {
      return (
        <div className="rounded-lg border bg-card p-4">
          No {graphName} logger readings available.
        </div>
      );
    }

    return (
      <div className="w-full rounded-lg border bg-card p-4">
        <div className="text-sm text-muted-foreground">
          Data points:{" "}
          <strong>{graph.readings.length.toLocaleString()}</strong>
        </div>

        <div className="mb-4 flex justify-end">
          <Button
            onClick={() => handleDownloadCSV(graph, graphName.toLowerCase())}
          >
            Download CSV
          </Button>
        </div>

        <ReactECharts
          theme={theme}
          option={createChartOption(graph, graphName)}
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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="mb-3 text-lg font-semibold">
          Event Driven
        </h2>

        {renderGraph(eventGraph, "Event Driven")}
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">
          Timed
        </h2>

        {renderGraph(timedGraph, "Timed")}
      </div>
    </div>
  );
}
