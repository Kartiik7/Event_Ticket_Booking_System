import { z } from "zod";

export const createEventSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1)
    .transform((code) => code.toUpperCase()),
  name: z.string().min(1),
  venue: z.string().min(1),
  category: z.string().min(1),
  dateTime: z.iso
    .datetime()
    .refine((dateTime) => new Date(dateTime) > new Date(), {
      message: "Event date must be in the future",
    })
    .transform((dateTime) => new Date(dateTime)),
  priceCents: z.number().int().nonnegative(),
  seatsAvailable: z.number().int().nonnegative(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
