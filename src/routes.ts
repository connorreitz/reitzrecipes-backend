import type { Route } from "@middy/http-router";
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { getRecipeListHandler } from "./handlers/getRecipeList";
import { loginHandler } from "./handlers/login/login";
import { postRecipeHandler } from "./handlers/postRecipe";
import { viewRecipeHandler } from "./handlers/viewRecipe";
import { uploadImageHandler } from "./handlers/uploadImage";
import { updateRecipeHandler } from "./handlers/updateRecipe";
import { deleteRecipeHandler } from "./handlers/deleteRecipe";

// Keep in sync with the Events in template.yaml
export const routes: Route<APIGatewayProxyEvent, APIGatewayProxyResult>[] = [
    { method: 'GET', path: '/recipes', handler: getRecipeListHandler },
    { method: 'GET', path: '/recipe/{id}', handler: viewRecipeHandler },
    { method: 'POST', path: '/recipe/{id}', handler: postRecipeHandler },
    { method: 'PUT', path: '/recipe/{id}', handler: updateRecipeHandler },
    { method: 'DELETE', path: '/recipe/{id}', handler: deleteRecipeHandler },
    { method: 'POST', path: '/login', handler: loginHandler },
    { method: 'POST', path: '/upload-image', handler: uploadImageHandler }
]
