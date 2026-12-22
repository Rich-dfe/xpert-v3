"use client";

import { Fragment, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  getActivityLabel,
  getAuditDetails,
  getAuditUserName,
} from "@/lib/auditHelpers";
import { createDateFormatter } from "@/lib/helpers";
import { AuditActivity } from "@/types/audit";
import { Group } from "@/types/group";
import { FormSelect } from "./forms/FormSelect";
import { Button } from "./ui/button";

const PAGE_SIZE = 25;
const ALL = "all";

interface AuditTableProps {
  activities: AuditActivity[];
  groups: Group[];
  timezone: string;
}

export default function AuditTable({
  activities,
  groups,
  timezone,
}: AuditTableProps) {
  const [resource, setResource] = useState(ALL);
  const [userId, setUserId] = useState(ALL);
  const [page, setPage] = useState(0);
  // logDateTime is unique for a logger, so it identifies the open row
  const [openRow, setOpenRow] = useState<number | null>(null);

  const dateFormatter = createDateFormatter(timezone);

  // Only offer the activity types and users that are in the results
  const resourceLabels = new Map(
    activities.map((activity) => [
      activity.resource,
      getActivityLabel(activity.resource),
    ]),
  );
  const userNames = new Map(
    activities.map((activity) => [activity.userId, getAuditUserName(activity)]),
  );

  const filtered = activities.filter(
    (activity) =>
      (resource === ALL || activity.resource === resource) &&
      (userId === ALL || activity.userId === userId),
  );

  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const firstRow = page * PAGE_SIZE;
  const rows = filtered.slice(firstRow, firstRow + PAGE_SIZE);

  function handlePageChange(newPage: number) {
    setPage(newPage);
    setOpenRow(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <FormSelect
          name="auditResource"
          label="Activity"
          value={resource}
          onValueChange={(value) => {
            setResource(value);
            handlePageChange(0);
          }}
          options={[
            { value: ALL, label: "All activities" },
            ...Array.from(resourceLabels, ([value, label]) => ({
              value,
              label,
            })),
          ]}
        />
        <FormSelect
          name="auditUser"
          label="User"
          value={userId}
          onValueChange={(value) => {
            setUserId(value);
            handlePageChange(0);
          }}
          options={[
            { value: ALL, label: "All users" },
            ...Array.from(userNames, ([value, label]) => ({ value, label })),
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No activities match these filters.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="w-10 px-3 py-2 font-medium">
                    <span className="sr-only">Details</span>
                  </th>
                  <th className="px-3 py-2 font-medium">Date ({timezone})</th>
                  <th className="px-3 py-2 font-medium">Activity</th>
                  <th className="px-3 py-2 font-medium">User</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((activity) => {
                  const isOpen = activity.logDateTime === openRow;
                  const label = getActivityLabel(activity.resource);

                  return (
                    <Fragment key={activity.logDateTime}>
                      <tr className="border-b">
                        <td className="px-3 py-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-expanded={isOpen}
                            aria-label={`Details for ${label}`}
                            onClick={() =>
                              setOpenRow(isOpen ? null : activity.logDateTime)
                            }
                          >
                            {isOpen ? <ChevronDown /> : <ChevronRight />}
                          </Button>
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {dateFormatter.format(
                            new Date(activity.logDateTime * 1000),
                          )}
                        </td>
                        <td className="px-3 py-2">{label}</td>
                        <td className="px-3 py-2">
                          {getAuditUserName(activity)}
                        </td>
                      </tr>

                      {isOpen && (
                        <tr className="border-b bg-muted/50">
                          <td />
                          <td colSpan={3} className="px-3 py-3">
                            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
                              {getAuditDetails(
                                activity,
                                groups,
                                dateFormatter,
                              ).map((detail) => (
                                <div key={detail.label}>
                                  <dt className="text-muted-foreground">
                                    {detail.label}
                                  </dt>
                                  <dd className="wrap-break-word">
                                    {detail.value}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Showing {firstRow + 1}-{firstRow + rows.length} of{" "}
              {filtered.length}
            </p>

            {pageCount > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page === 0}
                  onClick={() => handlePageChange(page - 1)}
                >
                  Previous
                </Button>
                <span className="text-sm">
                  Page {page + 1} of {pageCount}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= pageCount - 1}
                  onClick={() => handlePageChange(page + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
