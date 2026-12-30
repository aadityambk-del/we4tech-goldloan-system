// Gives someone a new PIN and signs them out everywhere: npm run reset-pin -- <mobile number> <new 6 digit PIN>
// With TURSO_DATABASE_URL and TURSO_AUTH_TOKEN set, it changes the online site's account instead.
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/app.mjs';
const [phone, pin] = process.argv.slice(2), url = process.env.TURSO_DATABASE_URL, app = createApp(url ? { url, token: process.env.TURSO_AUTH_TOKEN, staff: 'unused' } : { dir: fileURLToPath(new URL('../.data', import.meta.url)) });
try { console.log((await app.setPin(phone, pin)) ? 'PIN changed.' : 'No account has that number.'); } catch { console.log('Use: npm run reset-pin -- <10 digit mobile number> <6 digit PIN>'); }
