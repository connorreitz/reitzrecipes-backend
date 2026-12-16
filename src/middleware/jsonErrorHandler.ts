import { MiddlewareObj } from "@middy/core";
import { APIGatewayProxyResult } from "aws-lambda";

/**
 * Turns thrown errors into JSON responses: { "message": "..." }.
 * Client errors (http-errors with status < 500) keep their message; anything else is
 * logged and returned as a generic 500 so internal details never reach the caller.
 */
export const jsonErrorHandler = (): MiddlewareObj<unknown, APIGatewayProxyResult> => ({
    onError: async (request) => {
        if (request.response !== undefined) {
            return
        }

        const error = request.error as { statusCode?: unknown, expose?: unknown, message?: string } | undefined
        const statusCode = typeof error?.statusCode === 'number' ? error.statusCode : 500
        const expose = statusCode < 500 && error?.expose !== false

        if (!expose) {
            console.error('Unhandled error', request.error)
        }

        request.response = {
            statusCode: expose ? statusCode : 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: expose ? error?.message : 'Internal server error' })
        }
    }
})
