import { z } from "zod";

export const chatRequestSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z
    .string()
    .trim()
    .min(1, "Please enter a question.")
    .max(4000, "Message must be 4000 characters or fewer."),
});

export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
