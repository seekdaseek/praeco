import { buyInput } from '../src/inputs.mjs';
const r = await buyInput(process.argv[2] || 'https://bazaar-shop.haw.blockydevs.dev/api/fortune');
console.log(JSON.stringify(r)); process.exit(0);
