import { createConnection } from 'node:net';
import type { Handler } from 'aws-lambda';

export const handler: Handler = async () => {
  const host = process.env.DB_HOST?.trim();
  if (!host) throw new Error('DB_HOST environment variable is required.');

  const port = Number(process.env.DB_PORT ?? 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be a valid TCP port number.');
  }

  return new Promise((resolve, reject) => {
    const socket = createConnection({ host, port });
    let settled = false;

    socket.setTimeout(5000);
    socket.once('connect', () => {
      settled = true;
      socket.end();
      resolve({ reachable: true, port });
    });
    socket.once('timeout', () => {
      if (settled) return;
      settled = true;
      socket.destroy();
      reject(new Error(`TCP connection timed out after 5000 ms on port ${port}.`));
    });
    socket.once('error', (error: NodeJS.ErrnoException) => {
      if (settled) return;
      settled = true;
      reject(new Error(`TCP connection failed (${error.code ?? error.message}) on port ${port}.`));
    });
  });
};
