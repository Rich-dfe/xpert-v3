"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import AuditTable from "@/components/AuditTable";
import ChartForm from "@/components/built-forms/ChartForm";
import { FormCard } from "@/components/forms/FormCard";
import { Spinner } from "@/components/ui/spinner";
import { useApplicationContext } from "@/context/ApplicationContext";
import { useFetchAuditActivities } from "@/hooks/useData";
import { useListGroupsByUser } from "@/hooks/useGroup";
import { getApiErrorMessage, isSuperOrAdmin } from "@/lib/helpers";
import { ChartFormValues } from "@/schemas/chartFormSchema";

// Show the last month until a date range is picked
function getDefaultRange() {
  const end = new Date();
  const start = new Date(end);
  start.setMonth(start.getMonth() - 1);

  return {
    start: Math.floor(start.getTime() / 1000),
    end: Math.floor(end.getTime() / 1000),
  };
}

export default function AuditPage() {
  const { data: session } = useSession();
  const {
    selectedCustomerId,
    selectedUserId,
    selectedLoggerUid,
    selectedLoggerName,
    auditDateRange,
    setAuditDateRange,
  } = useApplicationContext();
  const [defaultRange] = useState(getDefaultRange);

  // The selected date range is kept in context so it survives navigation.
  const dateRange = auditDateRange ?? defaultRange;

  const user = session?.user;
  const custId = isSuperOrAdmin(user) ? selectedCustomerId : user?.customerId;
  const userId = isSuperOrAdmin(user) ? selectedUserId : user?.id;

  // Used to show group names, the audit records only hold the group id
  const { data: groups = [] } = useListGroupsByUser(custId, userId);

  const {
    data: auditData,
    isLoading,
    isError,
    error,
  } = useFetchAuditActivities(
    selectedLoggerUid,
    dateRange.start,
    dateRange.end,
  );

  function handleFormSubmit(values: ChartFormValues) {
    if (!values.startDate || !values.stopDate) {
      return;
    }

    setAuditDateRange({
      start: Math.floor(values.startDate.getTime() / 1000),
      end: Math.floor(values.stopDate.getTime() / 1000),
    });
  }

  if (!selectedLoggerUid) {
    return <div>Select a logger to see its activity.</div>;
  }

  return (
    <FormCard
      title={`Audit - ${selectedLoggerName ?? selectedLoggerUid}`}
      description="Changes users have made to this logger, newest first. Activities are kept for two years."
    >
      <ChartForm onSubmit={handleFormSubmit} initialRange={dateRange} />

      {isLoading && (
        <p>
          Loading activities... <Spinner />
        </p>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Failed to load activities. {getApiErrorMessage(error)}
        </p>
      )}

      {auditData?.truncated && (
        <p className="mb-3 text-sm text-destructive">
          Only the newest {auditData.activities.length} activities are shown.
          Pick a shorter date range to see older ones.
        </p>
      )}

      {auditData &&
        (auditData.activities.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No activities in this date range.
          </p>
        ) : (
          // The key resets the filters and page when the logger or dates change
          <AuditTable
            key={`${selectedLoggerUid}-${dateRange.start}-${dateRange.end}`}
            activities={auditData.activities}
            groups={groups}
            timezone={auditData.timezone || "UTC"}
          />
        ))}
    </FormCard>
  );
}
