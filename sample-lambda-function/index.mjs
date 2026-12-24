import { checkDatabaseConnection, listPlayers } from './db-connection-check.mjs';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';

const dynamodb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const corsHeaders = (event) => {
  const origin = event.headers?.origin ?? event.headers?.Origin;
  const allowedOrigins = (
    process.env.CORS_ALLOWED_ORIGINS
    ?? process.env.CORS_ALLOWED_ORIGIN
    ?? 'http://localhost:4200,https://d1uwibs1cjfbcg.cloudfront.net'
  ).split(',').map((allowed) => allowed.trim()).filter(Boolean);

  return {
    ...(allowedOrigins.includes(origin) ? { 'access-control-allow-origin': origin } : {}),
    'access-control-allow-methods': 'GET, OPTIONS',
    'access-control-allow-headers': 'Authorization, Content-Type',
    vary: 'Origin',
  };
};

const jsonResponse = (event, statusCode, body) => ({
  statusCode,
  headers: {
    ...corsHeaders(event),
    'content-type': 'application/json; charset=utf-8',
  },
  body: JSON.stringify(body),
});

export const handler = async (event) => {
  const path = (event.rawPath ?? event.path ?? '/').replace(/\/+$/, '') || '/';
  const method = event.requestContext?.http?.method ?? event.httpMethod ?? 'GET';

  if (method === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders(event), body: '' };
  }

  if (method !== 'GET') return jsonResponse(event, 405, { error: 'Method not allowed' });

  if (path === '/db-check') {
    const result = await checkDatabaseConnection();
    if (!result.reachable) console.error('MySQL connection check failed', result.reason);
    return jsonResponse(event, result.reachable ? 200 : 503, result.reachable
      ? { database: 'reachable', port: result.port }
      : { database: 'unreachable', reason: result.reason });
  }

  if (path === '/players') {
    const expectedToken = process.env.ITEMS_API_TOKEN;
    if (!expectedToken) return jsonResponse(event, 503, { error: 'Players endpoint is not configured' });

    const authorization = event.headers?.authorization ?? event.headers?.Authorization ?? '';
    // if (authorization !== `Bearer ${expectedToken}`) {
    //   return jsonResponse(event, 401, { error: 'Unauthorized' });
    // }

    try {
      const players = await listPlayers();
      return jsonResponse(event, 200, { players });
    } catch (error) {
      console.error('MySQL player query failed', error);
      return jsonResponse(event, 500, { error: 'Could not read the players table' });
    }
  }

  if (path === '/items') {
    const expectedToken = process.env.ITEMS_API_TOKEN;
    if (!expectedToken) return jsonResponse(event, 503, { error: 'Items endpoint is not configured' });

    const authorization = event.headers?.authorization ?? event.headers?.Authorization ?? '';
    // if (authorization !== `Bearer ${expectedToken}`) {
    //   return jsonResponse(event, 401, { error: 'Unauthorized' });
    // }

    try {
      const nextKey = event.queryStringParameters?.nextKey;
      const result = await dynamodb.send(new ScanCommand({
        TableName: process.env.DYNAMODB_TABLE_NAME || 'testTable',
        Limit: 50,
        ExclusiveStartKey: nextKey
          ? JSON.parse(Buffer.from(nextKey, 'base64url').toString('utf8'))
          : undefined,
      }));
      return jsonResponse(event, 200, {
        items: result.Items ?? [],
        nextKey: result.LastEvaluatedKey
          ? Buffer.from(JSON.stringify(result.LastEvaluatedKey)).toString('base64url')
          : null,
      });
    } catch (error) {
      console.error('DynamoDB scan failed', error);
      return jsonResponse(event, 500, { error: 'Could not read the DynamoDB table' });
    }
  }

  const name = event.queryStringParameters?.name?.trim() || 'world';
  return jsonResponse(event, 200, { message: `Hello, ${name}!` });
};
