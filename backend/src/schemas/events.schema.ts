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

export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .strict();

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const addSeatsSchema = z.object({
  seats: z.number().int().min(1),
});

export type AddSeatsInput = z.infer<typeof addSeatsSchema>;

export const searchEventsSchema = z
  .object({
    name: z.string().optional(),
    venue: z.string().optional(),
    category: z.string().optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    minPrice: z.coerce.number().int().nonnegative().optional(),
    maxPrice: z.coerce.number().int().nonnegative().optional(),
  })
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    {
      message: "Minimum price must not exceed maximum price",
      path: ["minPrice"],
    },
  )
  .refine(
    ({ from, to }) => from === undefined || to === undefined || from <= to,
    {
      message: "From date must not be after to date",
      path: ["from"],
    },
  );

export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
