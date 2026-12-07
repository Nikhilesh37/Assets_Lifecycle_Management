import { z } from 'zod';

const employeeEmailPattern = /^(?=[^@]{1,64}@)[a-z0-9_+'-]+(?:\.[a-z0-9_+'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

const employeeId = z.number().int().positive().max(4294967295);

export const employeeParams = z.object({
  id: z.string().regex(/^[1-9][0-9]*$/).transform(Number).pipe(employeeId),
});

export const employeeBody = z.strictObject({
  full_name: z.string().trim().min(1).max(150)
    .refine((name) => !/\p{N}/u.test(name), 'Full name cannot contain numbers.'),
  email: z.string().trim()
    .min(1, 'Email address is required.')
    .max(254, 'Email address must be 254 characters or fewer.')
    .pipe(z.email({ pattern: employeeEmailPattern, error: 'Enter a valid email address.' })),
});

export const employeeCreateBody = employeeBody.extend({
  id: z.union([
    employeeId,
    z.string().trim().regex(/^(?:EMP-)?[0-9]+$/i)
      .transform((value) => Number(value.replace(/^EMP-/i, '')))
      .pipe(employeeId),
  ]).optional(),
});
