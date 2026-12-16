import middy from "@middy/core";
import { APIGatewayEvent, APIGatewayProxyResult } from "aws-lambda";
import createHttpError from "http-errors";
import { getRecipe } from "../services/dynamo";
import { json } from "../utils/http";

async function viewRecipe(event: APIGatewayEvent): Promise<APIGatewayProxyResult> {
    const id = event.pathParameters?.['id'];
    if (!id || id.length > 200) {
        throw createHttpError(400, 'A valid recipe id is required')
    }

    const recipe = await getRecipe(id);
    if (!recipe) {
        throw createHttpError(404, 'Recipe not found')
    }

    return json(200, recipe)
}

export const viewRecipeHandler = middy()
    .handler(viewRecipe)
