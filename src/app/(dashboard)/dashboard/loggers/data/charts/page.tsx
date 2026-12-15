"use client";

import { useState } from "react";
import { useApplicationContext } from "@/context/ApplicationContext";
import ChartForm from "@/components/built-forms/ChartForm";
import ChartContainer, { sensors } from "@/components/ChartContainer";
import ChartContainerRainGauge from "@/components/ChartContainerRainGauge";
import ChartContainerWiper from "@/components/ChartContainerWiper";
import { useFetchPrimaryChartData } from "@/hooks/useData";
import { ChartFormValues } from "@/schemas/chartFormSchema";
import { LoggerGraph } from "@/types/chart";
import { Spinner } from "@/components/ui/spinner";

const loggerColors: Record<number, { channel1: string; channel2?: string }> = {
  4131: {
    channel1: "#25a2eb",
    channel2: "#dc5d26",
  },
  4132: {
    channel1: "#ead308",
    channel2: "#dc5d26",
  },
  4137: {
    channel1: "#ead308",
    channel2: "#dc5d26",
  },
  4161: {
    channel1: "#07ad28",
    channel2: "#dc5d26",
  },
  4181: {
    channel1: "#dc9d26",
    channel2: "#dc5d26",
  },
  4294: {
    channel1: "#dc9d26",
    channel2: "#dc5d26",
  },
};

const defaultColors = {
  channel1: "#2563eb",
  channel2: "#dc2626",
};

export default function ChartsPage() {
  const { selectedLoggerId, selectedLoggerUid, loggerTypeId } =
    useApplicationContext();

  // Store the selected date range as Unix timestamps.
  const [dateRange, setDateRange] = useState<
    | {
        start: number;
        end: number;
      }
    | undefined
  >(undefined);

  const {
    data: chartData,
    isLoading,
    isError,
    error,
  } = useFetchPrimaryChartData(
    selectedLoggerUid,
    loggerTypeId,
    dateRange?.start,
    dateRange?.end,
  );

  //const currentLoggerType = chartData?.readings?.[0]?.type;
  const currentLoggerType = loggerTypeId ?? 0;

  const timezone = chartData?.timezone ?? "UTC";

  // Select the appropriate graph for simple dual-reading loggers.
  const selectedGraph: LoggerGraph | undefined = chartData?.graphs?.[0];

  const allReadings = selectedGraph?.readings ?? [];

  const measurements = chartData?.measurements ?? [];

  const thresholdValues = chartData?.thresholdValues;

  //console.log("CURRENT TYPE", currentLoggerType);
  //console.log("SELECTED TYPE", loggerTypeId);
  const colors = loggerColors[currentLoggerType ?? 0] ?? defaultColors;

  //Determine which chart to use based on the logger type.
  const chartComponents = {
    4131: ChartContainer,
    4132: ChartContainer,
    4137: ChartContainerRainGauge,
    4161: ChartContainer,
    4181: ChartContainer,
    4294: ChartContainerWiper,
  };

  const availableSensors = allReadings.length
    ? [4131, 4132, 4137, 4161, 4181, 4294].includes(currentLoggerType)
      ? [sensors[0]]
      : sensors.filter((sensor) =>
          allReadings.some((reading) => {
            const channel1Value =
              reading[sensor.channel1 as keyof typeof reading];

            const channel2Value = sensor.channel2
              ? reading[sensor.channel2 as keyof typeof reading]
              : null;

            return channel1Value != null || channel2Value != null;
          }),
        )
    : [];

  function handleFormSubmit(values: ChartFormValues) {
    if (!values.startDate || !values.stopDate) {
      return;
    }

    setDateRange({
      start: values.startDate
        ? Math.floor(values.startDate.getTime() / 1000)
        : 0,

      end: values.stopDate ? Math.floor(values.stopDate.getTime() / 1000) : 0,
    });
  }

  return (
    <div>
      <h1>Charts</h1>
      <ChartForm onSubmit={handleFormSubmit} />
      {isLoading && (
        <p>
          Loading chart data... <Spinner />
        </p>
      )}

      {isError && (
        <p className="text-red-500">
          Failed to load chart data: {error?.message}
        </p>
      )}
      <div className="space-y-6">
        {currentLoggerType === 4137 ? (
          <ChartContainerRainGauge
            eventGraph={chartData?.graphs?.find(
              (graph) => graph.id === "event",
            )}
            timedGraph={chartData?.graphs?.find(
              (graph) => graph.id === "timed",
            )}
            timezone={timezone}
            measurements={measurements}
            colors={colors}
          />
        ) : currentLoggerType === 4294 ? (
          <ChartContainerWiper
            graph={selectedGraph}
            timezone={timezone}
            measurements={measurements}
            colors={colors}
          />
        ) : (
          availableSensors.map((sensor) => (
            <div key={sensor.id}>
              <h2 className="mb-2 text-lg font-semibold">Sensor {sensor.id}</h2>

              <ChartContainer
                timezone={timezone}
                data={selectedGraph}
                measurements={measurements}
                thresholdValues={thresholdValues}
                sensorId={sensor.id}
                colors={colors}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
