import { APIGatewayProxyEventHeaders } from 'aws-lambda'
import createHttpError from 'http-errors'
import jwt from 'jsonwebtoken'
import { Role, toRole } from '../model/login'
import { getSecretKey } from '../utils/config'

export interface VerifiedUser {
    username: string
    canPost: boolean
    role: Role
    nickname: string
}

/**
 * Verifies the "Authorization: Bearer <token>" header. Throws 401 if it is missing or invalid.
 * Tokens issued before roles existed carry no role and are treated as regular users.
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
        canPost: payload.canPost === true,
        role: toRole(payload.role),
        nickname: typeof payload.nickname === 'string' && payload.nickname ? payload.nickname : payload.userId
    }
}

/**
 * For public routes that show more to logged-in users: the user if the request carries a
 * valid token, otherwise null. A missing, expired or invalid token never fails the request.
 */
export function optionalUser(headers: APIGatewayProxyEventHeaders): VerifiedUser | null {
    if (!(headers['Authorization'] ?? headers['authorization'])) {
        return null
    }
    try {
        return authenticate(headers)
    } catch {
        return null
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

/**
 * Admins can edit every recipe; everyone else only recipes they own.
 * Recipes without an owner can only be edited by admins.
 */
export function canEditRecipe(user: VerifiedUser, owner: unknown): boolean {
    return user.role === 'admin' || (typeof owner === 'string' && owner === user.username)
}
