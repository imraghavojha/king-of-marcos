import {newHero} from '../../buildings/hero.ts'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
const ids={ 'strip-tapo':'247026','strip-burger':'279174','strip-chicken':'56491','strip-coffee':'32887','strip-drive':'33073 37913','strip-exxen':'22644 26224','strip-stripes':'28074 22115','strip-quinta':'28181','strip-quality':'30348','strip-university':'36863','lake-hall':'38240 34991','lake-landing':'64504','lake-ticket':'39884','river-center':'28484','river-hire':'64092'}
for(const [slug,raw] of Object.entries(ids)){
 const path=new URL('../'+slug+'/hero.json',import.meta.url)
 const b=existsSync(path)?JSON.parse(readFileSync(path)):await newHero(slug,raw.split(' ').map(k=>'c'+k))
 console.log(slug,b.origin,b.yaw.toFixed(3),b.eave,b.ridge,b.storeys,...b.footprints.map(p=>p.map(q=>q.map(x=>Math.round(x*10)/10).join(',')).join(' ')))
}
