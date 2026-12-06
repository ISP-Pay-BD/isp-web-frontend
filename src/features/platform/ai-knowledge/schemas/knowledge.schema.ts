import { z } from 'zod';

/** Mirrors Rust `SaveKnowledgeRequest` + PHP AiKnowledgeController::save rules. */
export const knowledgeSchema = z.object({
  category: z.string().trim().min(1, 'Pick a category').max(50, 'Keep this under 50 characters'),
  question: z
    .string()
    .trim()
    .min(1, 'Question is required')
    .max(500, 'Keep the question under 500 characters'),
  answer: z
    .string()
    .trim()
    .min(1, 'Answer is required')
    .max(5000, 'Keep the answer under 5000 characters'),
  keywords: z.string().trim().max(500, 'Keep this under 500 characters'),
  matchType: z.enum(['exact', 'keywords', 'ai_context']),
  priority: z
    .number({ message: 'Enter a number' })
    .int()
    .min(0, 'Use 0 or more')
    .max(100, 'Use 100 or less'),
  status: z.enum(['active', 'inactive']),
});

export type KnowledgeFormValues = z.infer<typeof knowledgeSchema>;

/** Rust `TestKnowledgeQueryRequest` (POST /test-query): a non-blank question, as long as a saved one at most. */
export const knowledgeTestSchema = z.object({
  query: z
    .string()
    .refine((v) => v.trim().length > 0, 'Type a question to test')
    .pipe(z.string().max(500, 'Keep the question under 500 characters')),
});

export type KnowledgeTestValues = z.infer<typeof knowledgeTestSchema>;
