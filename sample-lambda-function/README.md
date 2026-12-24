# Sample GET API on AWS Lambda

This standalone sample exposes `GET /hello`, `GET /db-check`, a token-protected `GET /items`, and a token-protected `GET /players` through API Gateway and Lambda.

## Deploy with Serverless

From this directory, set the database settings and a long random token, then deploy with AWS credentials configured:

```powershell
$env:DB_HOST = "172.31.11.217"
$env:DB_PORT = "3306"
$env:ITEMS_API_TOKEN = "use-a-long-random-secret"
$env:CORS_ALLOWED_ORIGINS = "http://localhost:4200,https://d1uwibs1cjfbcg.cloudfront.net"
npx serverless@3 deploy
```

Serverless prints the deployed endpoint. Test the greeting route with:

```powershell
Invoke-RestMethod "https://YOUR_API_ID.execute-api.ap-south-1.amazonaws.com/hello?name=RallyDesk"
```

## Check database network access

`GET /db-check` authenticates to MySQL and runs `SELECT 1`. Configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`. The Lambda must be attached to a VPC/subnet that can reach the database, and the database security group must allow inbound TCP `3306` from the Lambda security group.

The Serverless config uses the subnet and security-group IDs listed in `serverless.yml`. They must belong to the same VPC as the MySQL database. The Lambda security group needs outbound access to the database on TCP `3306`.

`GET /players` returns up to 100 rows from the MySQL `players` table. It requires the same `Authorization: Bearer <ITEMS_API_TOKEN>` header as `/items`. The query returns player contact and membership fields, so keep the token private and restrict database/table access appropriately.

## Read DynamoDB items

`GET /items` scans up to 50 items from `testTable`. It requires an `Authorization: Bearer <token>` header so a public Function URL does not expose table contents. Set a long random `ITEMS_API_TOKEN` value in the Lambda environment or before Serverless deployment. The endpoint returns a `nextKey` cursor when more results are available; pass it as `?nextKey=...` to fetch the next page.

The Lambda execution role needs `dynamodb:Scan` on the `testTable` ARN. The Serverless configuration declares this permission. When uploading the ZIP manually, add the same permission to the Lambda execution role in IAM.

Because this Lambda is attached to a VPC, add a DynamoDB **gateway VPC endpoint** for `com.amazonaws.ap-south-1.dynamodb` to the VPC and associate the route tables used by the Lambda subnets, or provide NAT egress. Without a route, DynamoDB requests can time out. Gateway endpoints do not require a security-group rule.

## Upload a ZIP through the Lambda console

Install the SDK dependencies and create a ZIP with both handler modules and `node_modules` at the archive root:

```powershell
npm install
Compress-Archive -Path .\index.mjs, .\db-connection-check.mjs, .\package.json, .\node_modules -DestinationPath .\sample-lambda-dynamodb.zip -Force
```

Keep the handler set to `index.handler`. In Lambda environment variables, set `DYNAMODB_TABLE_NAME=testTable`, `ITEMS_API_TOKEN`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `CORS_ALLOWED_ORIGINS`. Never include `.env` or database credentials in the ZIP. Add `dynamodb:Scan` to the execution role and configure the DynamoDB VPC endpoint as described above. For MySQL, allow inbound port `3306` on the database security group from the Lambda security group.

Call `GET /items` and `GET /players` with `Authorization: Bearer <your token>`. Do not put the token in a URL or commit it to source control.

For browser access through a **Lambda Function URL**, configure its CORS settings to allow origins `http://localhost:4200` and `https://d1uwibs1cjfbcg.cloudfront.net`, methods `GET` and `OPTIONS`, and headers `Authorization` and `Content-Type`. The handler also answers preflight requests and returns CORS headers for origins in the comma-separated `CORS_ALLOWED_ORIGINS` environment variable. The `provider.httpApi.cors` section in `serverless.yml` applies only to API Gateway HTTP API endpoints, not Function URLs.

The Angular admin page for the MySQL sample route is `#/admin/mysql-players`; it prompts for `ITEMS_API_TOKEN` in memory and shows up to 100 rows with client-side sorting, column filtering, and pagination.
