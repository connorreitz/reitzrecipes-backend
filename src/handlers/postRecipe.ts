import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import middy from "@middy/core";
import { requirePoster } from "./login/verify";
import { parseRecipeId } from "./recipeAccess";
import { RECIPE_BODY_SCHEMA } from "../model/recipe";
import { createRecipe } from "../services/dynamo";
import { json, parseJsonBody } from "../utils/http";

async function postRecipe(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    // Authenticate before looking at the request at all
    const user = requirePoster(event.headers)

    const id = parseRecipeId(event)
    const recipe = parseJsonBody(event.body, RECIPE_BODY_SCHEMA)
    await createRecipe(id, recipe, user.username)

    return json(201, { id })
}

export const postRecipeHandler = middy()
    .handler(postRecipe)
