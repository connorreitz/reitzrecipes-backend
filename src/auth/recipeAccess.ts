import createHttpError from "http-errors";
import { canEditRecipe, VerifiedUser } from "./token";
import { getRecipe } from "../services/dynamo";

/**
 * The permission check for changing a recipe (edit, delete, image upload): passes or throws.
 * Loads the recipe fresh, then 404 if it doesn't exist, 403 if the user may not change it.
 * Returns the owner it saw, so the write can be made conditional on nobody changing it in between.
 */
export async function requireRecipeEditAccess(id: string, user: VerifiedUser): Promise<{ owner: string | undefined }> {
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
