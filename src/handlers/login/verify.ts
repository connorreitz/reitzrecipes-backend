import { APIGatewayProxyEventHeaders } from 'aws-lambda'
import createHttpError from 'http-errors'
import jwt from 'jsonwebtoken'
import { getSecretKey } from '../../utils/config'

export interface VerifiedUser {
    username: string
    canPost: boolean
}

/**
 * Verifies the "Authorization: Bearer <token>" header. Throws 401 if it is missing or invalid.
 */
export function authenticate(headers: APIGatewayProxyEventHeaders): VerifiedUser {
    const header = headers['Authorization'] ?? headers['authorization']
    if (!header) {
        throw createHttpError(401, 'Missing Authorization header')
    }

    const [scheme, token] = header.split(' ')
    if (scheme !== 'Bearer' || !token) {
        throw createHttpError(401, 'Authorization header must be "Bearer <token>"')
    }

    const secret = getSecretKey()
    let payload: string | jwt.JwtPayload
    try {
        payload = jwt.verify(token, secret, { algorithms: ['HS256'] })
    } catch {
        throw createHttpError(401, 'Invalid or expired token')
    }

    if (typeof payload === 'string' || typeof payload.userId !== 'string') {
        throw createHttpError(401, 'Invalid or expired token')
    }

    return {
        username: payload.userId,
        canPost: payload.canPost === true
    }
}

/**
 * Like authenticate, but also requires permission to post. Throws 403 otherwise.
 */
export function requirePoster(headers: APIGatewayProxyEventHeaders): VerifiedUser {
    const user = authenticate(headers)
    if (!user.canPost) {
        throw createHttpError(403, 'User is not allowed to post recipes')
    }
    return user
}
