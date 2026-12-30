// Gives someone a new PIN and signs them out everywhere: npm run reset-pin -- <mobile number> <new 6 digit PIN>
import { createApp } from '../server/app.mjs';
const [phone, pin] = process.argv.slice(2), app = createApp(new URL('../.data', import.meta.url).pathname.replace(/%20/g, ' '));
try { console.log((await app.setPin(phone, pin)) ? 'PIN changed.' : 'No account has that number.'); } catch { console.log('Use: npm run reset-pin -- <10 digit mobile number> <6 digit PIN>'); }
