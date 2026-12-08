import { z } from "zod";

export const pinSchema = z.string().regex(/^\d{6}$/, "PIN harus 6 angka");
