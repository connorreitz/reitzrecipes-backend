import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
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

/**
 * Creates a recipe. Stored shape is unchanged from before: servings/amount as numbers,
 * ingredients as a list of maps. Throws 409 if the id is already taken.
 */
export async function createRecipe(id: string, recipe: Recipe) {
    try {
        await docClient.send(new PutCommand({
            TableName: recipesTable(),
            Item: {
                [RECIPE_KEY]: id,
                description: recipe.description,
                ingredients: recipe.ingredients.map(({ name, amount, unit }) => ({ name, amount, unit })),
                servings: recipe.servings,
                source: recipe.source,
                steps: recipe.steps,
                title: recipe.title
            },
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

export interface RecipeSummary {
    id: string
    title: string
    description?: string
}

/**
 * Lists every recipe (id, title, description), following scan pagination.
 */
export async function listRecipes(): Promise<RecipeSummary[]> {
    const summaries: RecipeSummary[] = []
    let startKey: Record<string, unknown> | undefined

    do {
        const response = await docClient.send(new ScanCommand({
            TableName: recipesTable(),
            ProjectionExpression: '#pk, title, description',
            ExpressionAttributeNames: { '#pk': RECIPE_KEY },
            ExclusiveStartKey: startKey
        }))

        for (const item of response.Items ?? []) {
            summaries.push({ id: item[RECIPE_KEY], title: item.title, description: item.description })
        }
        startKey = response.LastEvaluatedKey
    } while (startKey && summaries.length < MAX_LIST_ITEMS)

    return summaries.sort((a, b) => (a.title ?? '').localeCompare(b.title ?? ''))
}
