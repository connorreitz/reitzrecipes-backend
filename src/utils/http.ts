import { APIGatewayProxyResult } from "aws-lambda";
import createHttpError from "http-errors";
import { ZodType, ZodTypeDef } from "zod";

export function json(statusCode: number, body: unknown): APIGatewayProxyResult {
    return {
        statusCode,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    }
}

/**
 * Parses a JSON request body and validates it. Any failure is a 400 with a readable message.
 * Content-Type is deliberately not checked: the frontend sends text/plain to avoid CORS preflights.
 */
export function parseJsonBody<T>(body: string | null, schema: ZodType<T, ZodTypeDef, unknown>): T {
    if (!body) {
        throw createHttpError(400, 'Request body is required')
    }

    let raw: unknown
    try {
        raw = JSON.parse(body)
    } catch {
        throw createHttpError(400, 'Request body must be valid JSON')
    }

    const result = schema.safeParse(raw)
    if (!result.success) {
        const details = result.error.issues
            .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
            .join('; ')
        throw createHttpError(400, `Invalid request - ${details}`)
    }
    return result.data
}
