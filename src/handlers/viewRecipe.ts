import middy from "@middy/core";
import { APIGatewayEvent, APIGatewayProxyResult } from "aws-lambda";
import createHttpError from "http-errors";
import { canEditRecipe, optionalUser } from "../auth/token";
import { getRecipe } from "../services/dynamo";
import { json } from "../utils/http";

// Public: anyone can view a recipe. A logged-in caller also learns whether they may edit it,
// which only decides which buttons the page shows; every change is checked again when it's made.
async function viewRecipe(event: APIGatewayEvent): Promise<APIGatewayProxyResult> {
    const id = event.pathParameters?.['id'];
    if (!id || id.length > 200) {
        throw createHttpError(400, 'A valid recipe id is required')
    }

    const recipe = await getRecipe(id);
    if (!recipe) {
        throw createHttpError(404, 'Recipe not found')
    }

    // The owner is a login username, so it stays on the server
    const { owner, ...publicFields } = recipe
    const user = optionalUser(event.headers)
    const canEdit = user !== null && canEditRecipe(user, owner)

    return json(200, { ...publicFields, canEdit })
}

export const viewRecipeHandler = middy()
    .handler(viewRecipe)
