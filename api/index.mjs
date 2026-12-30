// The account server on Vercel. vercel.json sends every /api address here.
import { createApp } from '../server/app.mjs';
const { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: token, TARAJU_STAFF_CODE: staff } = process.env;
let app;
export default (req, res) => (app ??= createApp({ url, token, staff, behindProxy: true })).handle(req, res);
export const config = { api: { bodyParser: false } };
