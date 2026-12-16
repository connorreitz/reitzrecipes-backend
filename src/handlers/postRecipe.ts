import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import createHttpError from "http-errors";
import middy from "@middy/core";
import { requirePoster } from "./login/verify";
import { RECIPE_BODY_SCHEMA, RECIPE_ID_SCHEMA } from "../model/recipe";
import { createRecipe } from "../services/dynamo";
import { json, parseJsonBody } from "../utils/http";

async function postRecipe(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    // Authenticate before looking at the request at all
    requirePoster(event.headers)

    const idResult = RECIPE_ID_SCHEMA.safeParse(event.pathParameters?.['id'])
    if (!idResult.success) {
        throw createHttpError(400, `Invalid recipe id - ${idResult.error.issues[0].message}`)
    }

    const recipe = parseJsonBody(event.body, RECIPE_BODY_SCHEMA)
    await createRecipe(idResult.data, recipe)

    return json(201, { id: idResult.data })
}

export const postRecipeHandler = middy()
    .handler(postRecipe)
