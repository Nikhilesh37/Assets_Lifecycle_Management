import { z } from 'zod';

export const employeeBody = z.strictObject({
  full_name: z.string().trim().min(1).max(150),
  email: z.string().trim().max(254).pipe(z.email()),
});
