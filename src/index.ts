import middy from "@middy/core";
import httpRouterHandler from "@middy/http-router";
import httpCors from "@middy/http-cors";
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { routes } from "./routes";
import { jsonErrorHandler } from "./middleware/jsonErrorHandler";
import { allowedOrigins } from "./utils/config";

// Middy runs onError hooks in reverse order: the error handler builds the response first,
// then CORS adds its headers to it.
// httpCors also answers browser preflight (OPTIONS) requests with 204 before the router runs;
// they're needed because requests carry an Authorization header.
export const handler = middy<APIGatewayProxyEvent, APIGatewayProxyResult>()
    .use(httpCors({
        origins: allowedOrigins(),
        disableBeforePreflightResponse: false,
        headers: 'Authorization,Content-Type',
        methods: 'GET,POST,PUT,DELETE,OPTIONS',
        maxAge: 600
    }))
    .use(jsonErrorHandler())
    .handler(httpRouterHandler(routes))
