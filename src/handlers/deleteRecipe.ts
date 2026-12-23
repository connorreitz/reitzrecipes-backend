import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import middy from "@middy/core";
import { authenticate } from "../auth/token";
import { parseRecipeId } from "../model/recipe";
import { requireRecipeEditAccess } from "../auth/recipeAccess";
import { deleteRecipe } from "../services/dynamo";
import { deleteRecipeImages } from "../services/s3";

async function removeRecipe(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const user = authenticate(event.headers)

    const id = parseRecipeId(event)
    const { owner } = await requireRecipeEditAccess(id, user)
    await deleteRecipe(id, owner)
    // After the recipe is gone; if this fails the images are orphaned but nothing shows them
    try {
        await deleteRecipeImages(id)
    } catch (error) {
        console.error('Recipe deleted but its images could not be removed', { id, error })
    }

    return { statusCode: 204, body: '' }
}

export const deleteRecipeHandler = middy()
    .handler(removeRecipe)
