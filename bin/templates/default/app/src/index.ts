import 'dotenv/config';
import Fastify from 'fastify';
import { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import { apiRoutes } from '../routes/api.js';

const server = Fastify({
  logger: true,
}).withTypeProvider<TypeBoxTypeProvider>();

await server.register(apiRoutes);

const port = Number(process.env.PORT ?? 3000);

try {
  await server.listen({ port, host: '0.0.0.0' });
} catch (err) {
  server.log.error(err);
  process.exit(1);
}
