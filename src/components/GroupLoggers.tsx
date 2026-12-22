"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useMoveLoggerToGroup } from "@/hooks/useGroup";
import { useListLoggersByCustomerUserGroup } from "@/hooks/useLogger";
import { getApiErrorMessage } from "@/lib/helpers";
import { cn } from "@/lib/utils";
import { Group } from "@/types/group";
import { FormSelect } from "./forms/FormSelect";
import { Button } from "./ui/button";

interface GroupLoggersProps {
  custId: string;
  userId: string;
  group: Group;
  groups: Group[];
}

export default function GroupLoggers({
  custId,
  userId,
  group,
  groups,
}: GroupLoggersProps) {
  const [movingLoggerId, setMovingLoggerId] = useState<number | null>(null);
  const [targetGroupId, setTargetGroupId] = useState("");

  const {
    data: loggers,
    isLoading,
    isError,
    error,
  } = useListLoggersByCustomerUserGroup(custId, userId, String(group.id));
  const { mutate: moveLogger, isPending: isMovePending } = useMoveLoggerToGroup(
    custId,
    userId,
  );

  const groupOptions = groups
    .filter((option) => option.id !== group.id)
    .map((option) => ({
      value: String(option.id),
      label: option.groupName ?? "",
    }));

  function handleSelectLogger(loggerId: number) {
    // Clicking the selected logger again closes it
    setMovingLoggerId(loggerId === movingLoggerId ? null : loggerId);
    setTargetGroupId("");
  }

  function handleMove(loggerId: number) {
    moveLogger(
      { loggerId, groupId: Number(targetGroupId) },
      {
        onSuccess: () => {
          setMovingLoggerId(null);
          setTargetGroupId("");
          toast.success("Logger moved successfully!");
        },
        onError: (error) => {
          toast.error("Failed to move logger", {
            description: getApiErrorMessage(error),
          });
        },
      },
    );
  }

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading...</p>;
  }

  if (isError) {
    return (
      <p className="text-sm text-destructive">
        Failed to load loggers. {getApiErrorMessage(error)}
      </p>
    );
  }

  if (!loggers || loggers.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        There are no loggers in this group.
      </p>
    );
  }

  return (
    <ul className="space-y-1">
      {loggers.map((logger) => {
        const isSelected = logger.id === movingLoggerId;

        return (
          <li key={logger.id} className={cn(isSelected && "rounded-lg border")}>
            <Button
              variant="ghost"
              aria-expanded={isSelected}
              className="w-full justify-start"
              disabled={isMovePending}
              onClick={() => handleSelectLogger(logger.id)}
            >
              <span className="truncate">
                {logger.loggerName || `Logger ${logger.id}`}
              </span>
            </Button>

            {isSelected &&
              (groupOptions.length === 0 ? (
                <p className="p-3 text-sm text-muted-foreground">
                  Add another group to move this logger.
                </p>
              ) : (
                <div className="flex items-end justify-between gap-2 p-3">
                  <FormSelect
                    name="targetGroup"
                    label="Move to"
                    value={targetGroupId}
                    onValueChange={setTargetGroupId}
                    placeholder="Select a group"
                    options={groupOptions}
                    disabled={isMovePending}
                  />
                  <Button
                    onClick={() => handleMove(logger.id)}
                    disabled={!targetGroupId || isMovePending}
                  >
                    {isMovePending ? "Moving..." : "Move"}
                  </Button>
                </div>
              ))}
          </li>
        );
      })}
    </ul>
  );
}
