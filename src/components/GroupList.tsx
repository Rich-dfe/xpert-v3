"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApplicationContext } from "@/context/ApplicationContext";
import {
  useCreateGroup,
  useDeleteGroup,
  useRenameGroup,
} from "@/hooks/useGroup";
import { getApiErrorMessage } from "@/lib/helpers";
import { cn } from "@/lib/utils";
import { Group } from "@/types/group";
import GroupNameForm from "./built-forms/GroupNameForm";
import { Button } from "./ui/button";

interface GroupListProps {
  custId: string;
  userId: string;
  groups: Group[];
  activeGroupId?: number;
  onSelectGroup: (groupId: number) => void;
}

export default function GroupList({
  custId,
  userId,
  groups,
  activeGroupId,
  onSelectGroup,
}: GroupListProps) {
  const { selectedGroupId, setSelectedGroupId } = useApplicationContext();
  const [renamingGroupId, setRenamingGroupId] = useState<number | null>(null);
  const [deletingGroupId, setDeletingGroupId] = useState<number | null>(null);

  const { mutate: createGroup, isPending: isCreatePending } = useCreateGroup(
    custId,
    userId,
  );
  const { mutate: renameGroup, isPending: isRenamePending } = useRenameGroup(
    custId,
    userId,
  );
  const { mutate: deleteGroup, isPending: isDeletePending } = useDeleteGroup(
    custId,
    userId,
  );

  function handleCreate(groupName: string, reset: () => void) {
    createGroup(
      { groupName },
      {
        onSuccess: () => {
          reset();
          toast.success("Group added successfully!");
        },
        onError: (error) => {
          toast.error("Failed to add group", {
            description: getApiErrorMessage(error),
          });
        },
      },
    );
  }

  function handleRename(groupId: number, groupName: string) {
    renameGroup(
      { groupId, groupName },
      {
        onSuccess: () => {
          setRenamingGroupId(null);
          toast.success("Group renamed successfully!");
        },
        onError: (error) => {
          toast.error("Failed to rename group", {
            description: getApiErrorMessage(error),
          });
        },
      },
    );
  }

  function handleDelete(groupId: number) {
    deleteGroup(
      { groupId },
      {
        onSuccess: () => {
          setDeletingGroupId(null);
          // Don't leave the sidebar pointing at a group that no longer exists.
          if (selectedGroupId === String(groupId)) {
            setSelectedGroupId("");
          }
          toast.success("Group deleted successfully!");
        },
        onError: (error) => {
          toast.error("Failed to delete group", {
            description: getApiErrorMessage(error),
          });
        },
      },
    );
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-1">
        {groups.map((group) => {
          const isHome = group.homeGroup === 1;

          if (renamingGroupId === group.id) {
            return (
              <li key={group.id} className="rounded-lg border p-3">
                <GroupNameForm
                  label="Rename group"
                  submitLabel="Save"
                  defaultName={group.groupName ?? ""}
                  isPending={isRenamePending}
                  onSubmit={(groupName) => handleRename(group.id, groupName)}
                  onCancel={() => setRenamingGroupId(null)}
                />
              </li>
            );
          }

          if (deletingGroupId === group.id) {
            return (
              <li key={group.id} className="space-y-3 rounded-lg border p-3">
                <p className="text-sm">
                  Delete <strong>{group.groupName}</strong>? Any loggers in it
                  will move to the Home group.
                </p>

                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setDeletingGroupId(null)}
                    disabled={isDeletePending}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleDelete(group.id)}
                    disabled={isDeletePending}
                  >
                    {isDeletePending ? "Deleting..." : "Delete"}
                  </Button>
                </div>
              </li>
            );
          }

          return (
            <li key={group.id} className="flex items-center gap-1">
              <Button
                variant="ghost"
                aria-pressed={group.id === activeGroupId}
                className={cn(
                  "min-w-0 flex-1 justify-start",
                  group.id === activeGroupId && "bg-muted",
                )}
                onClick={() => onSelectGroup(group.id)}
              >
                <span className="truncate">{group.groupName}</span>
              </Button>

              {/* The home group can't be renamed or deleted */}
              {!isHome && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Rename ${group.groupName}`}
                    onClick={() => {
                      setDeletingGroupId(null);
                      setRenamingGroupId(group.id);
                    }}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${group.groupName}`}
                    onClick={() => {
                      setRenamingGroupId(null);
                      setDeletingGroupId(group.id);
                    }}
                  >
                    <Trash2 />
                  </Button>
                </>
              )}
            </li>
          );
        })}
      </ul>

      {/* Hidden while renaming so there is only one name field on the page */}
      {renamingGroupId === null && (
        <div className="border-t pt-4">
          <GroupNameForm
            label="Add a group"
            submitLabel="Add"
            isPending={isCreatePending}
            onSubmit={handleCreate}
          />
        </div>
      )}
    </div>
  );
}
