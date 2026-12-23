import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import middy from "@middy/core";
import { authenticate } from "../auth/token";
import { requireRecipeEditAccess } from "../auth/recipeAccess";
import { RECIPE_BODY_SCHEMA, parseRecipeId } from "../model/recipe";
import { updateRecipe } from "../services/dynamo";
import { json, parseJsonBody } from "../utils/http";

// The id comes from the path and can't be changed by an edit
async function putRecipe(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const user = authenticate(event.headers)

    const id = parseRecipeId(event)
    const recipe = parseJsonBody(event.body, RECIPE_BODY_SCHEMA)
    const { owner } = await requireRecipeEditAccess(id, user)
    await updateRecipe(id, recipe, owner)

    return json(200, { id })
}

export const updateRecipeHandler = middy()
    .handler(putRecipe)
