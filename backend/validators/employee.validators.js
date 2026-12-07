import { z } from 'zod';

const employeeEmailPattern = /^(?=[^@]{1,64}@)[a-z0-9_+'-]+(?:\.[a-z0-9_+'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

export const employeeBody = z.strictObject({
  full_name: z.string().trim().min(1).max(150)
    .refine((name) => !/\p{N}/u.test(name), 'Full name cannot contain numbers.'),
  email: z.string().trim()
    .min(1, 'Email address is required.')
    .max(254, 'Email address must be 254 characters or fewer.')
    .pipe(z.email({ pattern: employeeEmailPattern, error: 'Enter a valid email address.' })),
});
