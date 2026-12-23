"use client";

import { useApplicationContext } from "@/context/ApplicationContext";
import ChartForm from "@/components/built-forms/ChartForm";
import ChartContainerDiagnostic from "@/components/ChartContainerDiagnostic";
import { useFetchDiagnosticChartData } from "@/hooks/useData";
import { ChartFormValues } from "@/schemas/chartFormSchema";
import { Spinner } from "@/components/ui/spinner";

export default function DiagnosticsPage() {
  // The selected date range is kept in context so it survives navigation.
  const {
    selectedLoggerUid,
    diagnosticDateRange: dateRange,
    setDiagnosticDateRange: setDateRange,
  } = useApplicationContext();

  const {
    data: diagnosticData,
    isLoading,
    isError,
    error,
  } = useFetchDiagnosticChartData(
    selectedLoggerUid,
    dateRange?.start,
    dateRange?.end,
  );

  const timezone = diagnosticData?.timezone ?? "UTC";

  function handleFormSubmit(values: ChartFormValues) {
    if (!values.startDate || !values.stopDate) {
      return;
    }

    setDateRange({
      start: Math.floor(values.startDate.getTime() / 1000),
      end: Math.floor(values.stopDate.getTime() / 1000),
    });
  }

  return (
    <div>
      <h1>Diagnostics</h1>
      <ChartForm onSubmit={handleFormSubmit} initialRange={dateRange} />
      {isLoading && (
        <p>
          Loading diagnostic data... <Spinner />
        </p>
      )}

      {isError && (
        <p className="text-destructive">
          Failed to load diagnostic data: {error?.message}
        </p>
      )}

      {diagnosticData && (
        <ChartContainerDiagnostic
          series={diagnosticData.series ?? []}
          clockChanges={diagnosticData.clockChanges ?? []}
          timezone={timezone}
        />
      )}
    </div>
  );
}
