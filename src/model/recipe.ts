/**
 * recipe model for Dynamo
 */

import type { APIGatewayProxyEvent } from "aws-lambda";
import createHttpError from "http-errors";
import { z } from "zod";

// URL-safe slug used as the partition key, e.g. "chocolate-cake"
export const RECIPE_ID_SCHEMA = z.string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'must be lowercase letters, numbers and single hyphens (e.g. chocolate-cake)')

// Reads the {id} path parameter; 400 if it isn't a valid recipe id
export function parseRecipeId(event: Pick<APIGatewayProxyEvent, 'pathParameters'>): string {
    const result = RECIPE_ID_SCHEMA.safeParse(event.pathParameters?.['id'])
    if (!result.success) {
        throw createHttpError(400, `Invalid recipe id - ${result.error.issues[0].message}`)
    }
    return result.data
}

// validation against post event body; unknown keys are stripped
export const RECIPE_BODY_SCHEMA = z.object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(5000),
    source: z.string().trim().max(500),
    steps: z.string().trim().min(1).max(20000),
    servings: z.number().int().positive().max(1000),
    ingredients: z.array(
        z.object({
            name: z.string().trim().min(1).max(200),
            amount: z.number().nonnegative().max(100000),
            unit: z.string().trim().max(50)
        })
    ).min(1).max(100)
})

export type Recipe = z.infer<typeof RECIPE_BODY_SCHEMA>
export type Ingredient = Recipe['ingredients'][number]
