import { z } from "zod";

export const groupSchema = z.object({
  groupName: z
    .string()
    .trim()
    .min(1, "Group name is required")
    .max(255, "Group name is too long"),
});

export type GroupFormValues = z.infer<typeof groupSchema>;
