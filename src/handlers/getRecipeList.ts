import middy from "@middy/core";
import { APIGatewayProxyResult } from "aws-lambda";
import { listRecipes } from "../services/dynamo";
import { json } from "../utils/http";

// Returns [{ id, title, description, ingredients: [names] }] for every recipe (an empty list if there are none)
async function getRecipeList(): Promise<APIGatewayProxyResult> {
    return json(200, await listRecipes())
}

export const getRecipeListHandler = middy()
    .handler(getRecipeList)
