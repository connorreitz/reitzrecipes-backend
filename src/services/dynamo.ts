import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DeleteCommand, DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import createHttpError from "http-errors";
import { Recipe } from "../model/recipe";
import { loginTable, recipesTable } from "../utils/config";

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const RECIPE_KEY = 'reitz-recipe-partition-key'
const LOGIN_KEY = 'username'

// Safety cap for the recipe list scan
const MAX_LIST_ITEMS = 1000

export async function getRecipe(id: string) {
    const response = await docClient.send(new GetCommand({
        TableName: recipesTable(),
        Key: { [RECIPE_KEY]: id }
    }))
    return response.Item
}

export async function getLogin(username: string) {
    const response = await docClient.send(new GetCommand({
        TableName: loginTable(),
        Key: { [LOGIN_KEY]: username }
    }))
    return response.Item
}

function recipeItem(id: string, recipe: Recipe, owner: string | undefined) {
    return {
        [RECIPE_KEY]: id,
        description: recipe.description,
        ingredients: recipe.ingredients.map(({ name, amount, unit }) => ({ name, amount, unit })),
        servings: recipe.servings,
        source: recipe.source,
        steps: recipe.steps,
        title: recipe.title,
        // Username of the account that created it; recipes from before owners existed may have none
        ...(owner ? { owner } : {})
    }
}

/**
 * Creates a recipe owned by `owner`. Throws 409 if the id is already taken.
 */
export async function createRecipe(id: string, recipe: Recipe, owner: string) {
    try {
        await docClient.send(new PutCommand({
            TableName: recipesTable(),
            Item: recipeItem(id, recipe, owner),
            ConditionExpression: 'attribute_not_exists(#pk)',
            ExpressionAttributeNames: { '#pk': RECIPE_KEY }
        }))
    } catch (error) {
        if ((error as Error).name === 'ConditionalCheckFailedException') {
            throw createHttpError(409, `A recipe with id "${id}" already exists`)
        }
        throw error
    }
}

// Only succeeds if the recipe still exists with the owner the caller's permission check saw
function sameOwnerCondition(owner: string | undefined) {
    return owner
        ? {
            ConditionExpression: 'attribute_exists(#pk) AND #owner = :owner',
            ExpressionAttributeNames: { '#pk': RECIPE_KEY, '#owner': 'owner' },
            ExpressionAttributeValues: { ':owner': owner }
        }
        : {
            ConditionExpression: 'attribute_exists(#pk) AND attribute_not_exists(#owner)',
            ExpressionAttributeNames: { '#pk': RECIPE_KEY, '#owner': 'owner' }
        }
}

function changedMeanwhile(error: unknown): never {
    if ((error as Error).name === 'ConditionalCheckFailedException') {
        throw createHttpError(409, 'This recipe was changed or deleted in the meantime. Reload and try again.')
    }
    throw error
}

/**
 * Replaces a recipe's contents, keeping its id and owner.
 * `owner` is the owner read during the permission check.
 */
export async function updateRecipe(id: string, recipe: Recipe, owner: string | undefined) {
    try {
        await docClient.send(new PutCommand({
            TableName: recipesTable(),
            Item: recipeItem(id, recipe, owner),
            ...sameOwnerCondition(owner)
        }))
    } catch (error) {
        changedMeanwhile(error)
    }
}

/**
 * Deletes a recipe. `owner` is the owner read during the permission check.
 */
export async function deleteRecipe(id: string, owner: string | undefined) {
    try {
        await docClient.send(new DeleteCommand({
            TableName: recipesTable(),
            Key: { [RECIPE_KEY]: id },
            ...sameOwnerCondition(owner)
        }))
    } catch (error) {
        changedMeanwhile(error)
    }
}

export interface RecipeSummary {
    id: string
    title: string
    description?: string
    // Ingredient names only (no amounts), so the home page can search by ingredient
    ingredients: string[]
}

/**
 * Lists every recipe (id, title, description, ingredient names), following scan pagination.
 */
export async function listRecipes(): Promise<RecipeSummary[]> {
    const summaries: RecipeSummary[] = []
    let startKey: Record<string, unknown> | undefined

    do {
        const response = await docClient.send(new ScanCommand({
            TableName: recipesTable(),
            ProjectionExpression: '#pk, title, description, ingredients',
            ExpressionAttributeNames: { '#pk': RECIPE_KEY },
            ExclusiveStartKey: startKey
        }))

        for (const item of response.Items ?? []) {
            const ingredients = Array.isArray(item.ingredients)
                ? item.ingredients
                    .map((ingredient: { name?: unknown }) => typeof ingredient?.name === 'string' ? ingredient.name.trim() : '')
                    .filter((name: string) => name.length > 0)
                : []
            summaries.push({ id: item[RECIPE_KEY], title: item.title, description: item.description, ingredients })
        }
        startKey = response.LastEvaluatedKey
    } while (startKey && summaries.length < MAX_LIST_ITEMS)

    return summaries.sort((a, b) => (a.title ?? '').localeCompare(b.title ?? ''))
}
