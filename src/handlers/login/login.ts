import { APIGatewayEvent, APIGatewayProxyResult } from "aws-lambda";
import createError from 'http-errors'
import jwt from 'jsonwebtoken'
import middy from "@middy/core";
import bcrypt from 'bcryptjs';
import { getLogin } from "../../services/dynamo";
import { LOGIN_HANDLER_SCHEMA, toRole } from "../../model/login";
import { getSecretKey } from "../../utils/config";
import { json, parseJsonBody } from "../../utils/http";

// Compared against when the username doesn't exist, so unknown users take as long as wrong passwords.
const DUMMY_HASH = '$2b$10$63BCxNdlJhibrUVUKTvg.OhNELlaicAeqoPydeKlUfnTLIdssFCv.'

async function login(event: APIGatewayEvent): Promise<APIGatewayProxyResult> {
    const { username, password } = parseJsonBody(event.body, LOGIN_HANDLER_SCHEMA)
    const secret = getSecretKey()

    const user = await getLogin(username)
    const storedHash = typeof user?.password === 'string' ? user.password : undefined
    const isPasswordValid = await bcrypt.compare(password, storedHash ?? DUMMY_HASH)

    if (!user || !storedHash || !isPasswordValid) {
        throw createError(401, 'Invalid username or password')
    }

    // Users can post unless their login record explicitly sets canPost = false.
    // Role and nickname are read at login, so changes to them take effect at the next login.
    const role = toRole(user.role)
    const nickname = typeof user.nickname === 'string' && user.nickname.trim() ? user.nickname.trim() : username
    const token = jwt.sign(
        { userId: username, canPost: user.canPost !== false, role, nickname },
        secret,
        { algorithm: 'HS256', expiresIn: '24h' }
    )

    return json(200, { token, user: { username, role, nickname } })
}

export const loginHandler = middy()
    .handler(login)
