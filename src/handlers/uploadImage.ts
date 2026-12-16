import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import createHttpError from "http-errors";
import middy from "@middy/core";
import { z } from "zod";
import { requirePoster } from "./login/verify";
import { RECIPE_ID_SCHEMA } from "../model/recipe";
import { putJpeg } from "../services/s3";
import { json, parseJsonBody } from "../utils/http";

// Lambda's request payload limit is 6 MB and base64 adds a third, so cap decoded images at 4 MB.
const MAX_IMAGE_BYTES = 4 * 1024 * 1024
const MAX_BASE64_LENGTH = Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 100

const UPLOAD_IMAGE_SCHEMA = z.object({
    recipeId: RECIPE_ID_SCHEMA,
    position: z.enum(['left', 'right']),
    // Raw base64, or a data URL such as "data:image/jpeg;base64,..."
    imageData: z.string().min(1).max(MAX_BASE64_LENGTH, 'image must be 4 MB or smaller')
})

async function uploadImageFunction(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    requirePoster(event.headers)

    const { recipeId, position, imageData } = parseJsonBody(event.body, UPLOAD_IMAGE_SCHEMA)
    const buffer = Buffer.from(imageData.replace(/^data:[^;,]*;base64,/, ''), 'base64')

    if (buffer.length === 0) {
        throw createHttpError(400, 'imageData is not valid base64')
    }
    if (buffer.length > MAX_IMAGE_BYTES) {
        throw createHttpError(413, 'Image must be 4 MB or smaller')
    }
    // JPEG files start with FF D8 FF
    if (buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) {
        throw createHttpError(415, 'Only JPEG images are supported')
    }

    // Matches the path the frontend reads images from
    const key = `images/${recipeId}/image_${position}.jpeg`
    await putJpeg(key, buffer)

    return json(200, { key })
}

export const uploadImageHandler = middy()
    .handler(uploadImageFunction);
