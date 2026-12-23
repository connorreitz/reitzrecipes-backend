import { APIGatewayProxyEvent } from "aws-lambda";
import createHttpError from "http-errors";
import { canEditRecipe, VerifiedUser } from "./login/verify";
import { RECIPE_ID_SCHEMA } from "../model/recipe";
import { getRecipe } from "../services/dynamo";

export function parseRecipeId(event: APIGatewayProxyEvent): string {
    const idResult = RECIPE_ID_SCHEMA.safeParse(event.pathParameters?.['id'])
    if (!idResult.success) {
        throw createHttpError(400, `Invalid recipe id - ${idResult.error.issues[0].message}`)
    }
    return idResult.data
}

/**
 * Loads a recipe the user is allowed to change. 404 if it doesn't exist, 403 if it isn't theirs.
 * Returns the owner as stored, so the write can check nobody changed it in between.
 */
export async function loadEditableRecipe(id: string, user: VerifiedUser): Promise<{ owner: string | undefined }> {
    const recipe = await getRecipe(id)
    if (!recipe) {
        throw createHttpError(404, 'Recipe not found')
    }
    const owner = typeof recipe.owner === 'string' ? recipe.owner : undefined
    if (!canEditRecipe(user, owner)) {
        throw createHttpError(403, 'You can only change recipes you created')
    }
    return { owner }
}
