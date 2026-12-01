import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const signupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().min(7, 'Enter a valid phone number').optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const bookingSchema = z.object({
  customer: z.object({
    name: z.string().min(2, 'Customer full name is required'),
    phone: z.string().min(8, 'Valid 10-digit phone number is required'),
    email: z.string().email('Valid email address is required'),
  }),
  vehicle: z.object({
    brand: z.string().min(1, 'Vehicle brand is required'),
    model: z.string().min(1, 'Vehicle model is required'),
    variant: z.string().optional().default(''),
    year: z.coerce.number().int().min(1990, 'Enter valid year').max(new Date().getFullYear() + 1),
    fuelType: z.string().min(1, 'Select fuel type'),
    transmission: z.string().min(1, 'Select transmission'),
    registrationNumber: z.string().optional().default(''),
    vin: z.string().optional().default(''),
  }),
  dealerInfo: z.string().optional().default(''),
  location: z.string().min(2, 'Inspection city / location is required'),
  preferredDate: z.string().min(1, 'Preferred date is required'),
  preferredTime: z.string().min(1, 'Preferred time slot is required'),
  package: z.string().min(1, 'Please select an inspection package'),
  additionalInstructions: z.string().optional().default(''),
});

export const contactSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().optional().default(''),
  bookingId: z.string().optional().default(''),
  subject: z.string().min(3, 'Subject is required'),
  message: z.string().min(5, 'Please describe your query'),
});
