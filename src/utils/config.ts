/**
 * Runtime configuration, read from Lambda environment variables (set in template.yaml).
 */

export function getSecretKey(): string {
    const key = process.env.SECRET_KEY
    if (!key) {
        // Not an HttpError on purpose: surfaces as a logged 500 without leaking details.
        throw new Error('SECRET_KEY is not configured')
    }
    return key
}

export const recipesTable = () => process.env.RECIPES_TABLE || 'reitz-recipes-data'
export const loginTable = () => process.env.LOGIN_TABLE || 'login'

export function imageBucket(): string {
    const bucket = process.env.S3_BUCKET_NAME
    if (!bucket) {
        throw new Error('S3_BUCKET_NAME is not configured')
    }
    return bucket
}

export const allowedOrigins = (): string[] =>
    (process.env.ALLOWED_ORIGINS || '*').split(',').map((o) => o.trim()).filter(Boolean)
