// 1-1000 arası seviyeleri bir kez üretip src/core/levelData.json'a yazar: `npm run levels`
import { writeFileSync } from 'node:fs';
import { generateLevel, packLevel } from '../src/core/generator';
import { TOTAL_LEVELS } from '../src/core/maps';

const all = Array.from({ length: TOTAL_LEVELS }, (_, i) => packLevel(generateLevel(i + 1)));
writeFileSync('src/core/levelData.json', JSON.stringify(all));
console.log(`${all.length} seviye yazıldı`);
