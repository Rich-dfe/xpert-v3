"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { groupSchema, GroupFormValues } from "@/schemas/groupSchema";
import { FormTextField } from "../forms/FormTextField";
import { Button } from "../ui/button";

interface GroupNameFormProps {
  label: string;
  submitLabel: string;
  defaultName?: string;
  isPending: boolean;
  onSubmit: (groupName: string, reset: () => void) => void;
  onCancel?: () => void;
}

// Used for both adding and renaming a group
export default function GroupNameForm({
  label,
  submitLabel,
  defaultName = "",
  isPending,
  onSubmit,
  onCancel,
}: GroupNameFormProps) {
  const groupForm = useForm<GroupFormValues>({
    resolver: zodResolver(groupSchema),
    defaultValues: {
      groupName: defaultName,
    },
  });

  return (
    <form
      onSubmit={groupForm.handleSubmit((values) =>
        onSubmit(values.groupName, () => groupForm.reset()),
      )}
      className="space-y-3"
    >
      <FormTextField
        name="groupName"
        label={label}
        placeholder="Group name"
        control={groupForm.control}
        disabled={isPending}
      />

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isPending}
          >
            Cancel
          </Button>
        )}

        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
