"use client";

import ReactECharts from "echarts-for-react";
import { LoggerGraph, LoggerMeasurement } from "@/types/chart";
import { exportCSV } from "@/lib/exportCsv";
import { useApplicationContext } from "@/context/ApplicationContext";
import { createDateFormatter } from "@/lib/helpers";
import { useChartTheme } from "@/hooks/useChartTheme";
import { Button } from "@/components/ui/button";

interface LoggerChartProps {
  timezone: string;
  data?: LoggerGraph;
  measurements: LoggerMeasurement[];
  thresholdValues?: number[] | null;
  colors?: {
    channel1: string;
    channel2?: string;
  };
}

export default function LoggerChart({
  timezone,
  data,
  measurements,
  thresholdValues,
  colors = {
    channel1: "#2563eb",
    channel2: "#dc2626",
  },
}: LoggerChartProps) {
  const { selectedLoggerUidHex, selectedLoggerName } = useApplicationContext();
  const { theme, backgroundColor, titleColor } = useChartTheme();

  const dateFormatter = createDateFormatter(timezone);

  // Loggers using this chart have two readings: data1 and data2.
  const channel1 = "data1";

  const channel2 = "data2";

  if (!data?.readings?.length || !measurements?.length) {
    return (
      <div className="w-full rounded-lg border bg-card p-4">
        No logger readings available.
      </div>
    );
  }

  //Get the number of data points
  const dataPointCount = data?.readings?.length ?? 0;

  // Get measurement information for each channel.
  const primaryMeasurement = measurements.find(
    (measurement) => measurement.field === channel1,
  );

  const secondaryMeasurement = measurements.find(
    (measurement) => measurement.field === channel2,
  );

  ///////////////////////////////////////////////
  // CSV Download Code
  //////////////////////////////////////////////
  function handleDownloadCSV() {
    if (!data?.readings?.length || !channel1) return;

    const headers = [
      "Date / Time",
      primaryMeasurement?.name ?? "Channel 1",
      ...(channel2 ? [secondaryMeasurement?.name ?? "Channel 2"] : []),
    ];

    const rows = data.readings.map((reading) => {
      const primaryValue = reading[channel1 as keyof typeof reading];

      const secondaryValue = channel2
        ? reading[channel2 as keyof typeof reading]
        : undefined;

      return [
        dateFormatter.format(new Date(reading.logDateTime * 1000)),
        primaryValue == null ? "" : String(primaryValue),
        ...(channel2
          ? [secondaryValue == null ? "" : String(secondaryValue)]
          : []),
      ];
    });

    const timestamp = new Date()
      .toISOString()
      .replace(/:/g, "-")
      .replace(/\.\d{3}Z$/, "");

    //const loggerUidHex = Number(data.readings[0].loggerUid).toString(16);

    exportCSV({
      filename: `logger-${selectedLoggerUidHex}-${timestamp}.csv`,
      headers,
      rows,
    });
  }
  ///////////////////////////////////////////////
  // CSV Download Code
  //////////////////////////////////////////////

  // Create the primary chart series.
  const series = [
    {
      name: primaryMeasurement?.name ?? "Channel 1",
      type: "line",
      color: colors.channel1,
      yAxisIndex: 0,
      showSymbol: false,
      sampling: "lttb",
      progressive: 5000,
      progressiveThreshold: 10000,
      smooth: false,
      data: data.readings.map((reading) => [
        reading.logDateTime * 1000,
        reading[channel1 as keyof typeof reading],
      ]),

      // Add PAR threshold lines when available

      ...(thresholdValues &&
        thresholdValues.length >= 2 && {
          markLine: {
            silent: true,
            symbol: ["none", "none"],
            animation: false,
            data: [
              {
                name: "Saturation",
                yAxis: thresholdValues[0],
                lineStyle: {
                  color: "#dc2626",
                  type: "solid",
                  width: 2,
                },
                label: {
                  show: true,
                  formatter: "Saturation",
                  position: "insideEndTop",
                },
              },
              {
                name: "Pre-saturation",
                yAxis: thresholdValues[1],
                lineStyle: {
                  color: "#f59e0b",
                  type: "dashed",
                  width: 2,
                },
                label: {
                  show: true,
                  formatter: "Pre-saturation",
                  position: "insideEndTop",
                },
              },
            ],
          },
        }),
    },
  ];

  if (channel2) {
    series.push({
      name: secondaryMeasurement?.name ?? "Channel 2",
      type: "line",
      color: colors.channel2 ?? "#dc2626",
      yAxisIndex: 1,
      showSymbol: false,
      sampling: "lttb",
      progressive: 5000,
      progressiveThreshold: 10000,
      smooth: false,
      data: data.readings.map((reading) => [
        reading.logDateTime * 1000,
        reading[channel2 as keyof typeof reading],
      ]),
    });
  }

  const option = {
    title: {
      text: selectedLoggerName,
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
        const date = new Date(params[0].value[0]);

        const formattedDate = dateFormatter.format(date);

        return `${formattedDate}<br/>${params
          .map((item: any) => {
            return `${item.marker} ${item.seriesName}: ${item.value[1]}`;
          })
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
          name: "logger-chart",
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
        name: `${primaryMeasurement?.name ?? "Channel 1"} (${primaryMeasurement?.defaultUnit ?? ""})`,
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

      ...(channel2
        ? [
            {
              type: "value",
              name: `${secondaryMeasurement?.name ?? "Channel 2"} (${secondaryMeasurement?.defaultUnit ?? ""})`,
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
          ]
        : []),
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

  return (
    <div className="w-full rounded-lg border bg-card p-4">
      <div className="text-sm text-muted-foreground">
        Data points: <strong>{dataPointCount.toLocaleString()}</strong>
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
        option={option}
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
