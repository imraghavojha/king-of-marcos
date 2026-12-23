import {writeFileSync} from 'node:fs';
const views=[
 ['east',0,75,-4,-4.55,0,-1,10,'day',58],
 ['steps',0,49,-6,-3.35,2,0,11],
 ['breeze',0,5,-6,3.18,-2,2,4.6,'lit'],
 ['west',0,-75,-1,6,3,0,14,'west'],
 ['lobby',0,-2,14,3.18,-2,24,5,'lit'],
 ['coffee',0,-8,14,3.18,-17,25,5.2,'lit'],
 ['study',0,-14,-19,17.4,-13,-39,18.7,'lit'],
 ['computers',0,-1,-20,13,-4,-36,14.2,'lit'],
 ['aisle',0,-1.3,-27,17.4,-7,-27.8,18.7,'lit'],
 ['night',0,-12.25,-18.26,17.4,-14,-23,18.59,'night'],
 ['bell',0,14.6,19,13,14.6,26,14.32,'night'],
 ['shelves',0,-1.45,-27.8,17.4,-9.65,-28.5,18.59,'lit'],
 ['spill',0,-1.45,-27.8,17.4,-9.65,-28.5,18.59,'lit'],
 ['front',1,69,-27.5,7.55,28,-17,14.1],
 ['entry',1,47,-25.1,8.24,29,-25,14.1],
 ['mall',1,50,-76,9.6,17,-57,16],
 ['bus',1,3,74,7.75,6,37,15.7,'north'],
 ['hall',1,10,-26,9.56,28,-26,11,'lit'],
 ['store',1,1.28,-23.5,9.56,6,-32,11.59,'lit'],
 ['market',1,30.9,27,9.56,34,35,10.86,'lit'],
 ['ballroom',1,19,-18,14.27,33,-3,16.83,'lit'],
 ['lounge',1,-2,-17,5.12,-9,-4,6.16,'lit'],
 ['storm',1,54,-26.3,8.1,28,-25,14.6,'storm'],
 ['shelter',2,32,-26,13.65,23,-10,14.93,'storm'],
 ['garage',2,4,-22,14.05,0,13,17.7,'storm'],
 ['overlook',2,17.36,-16,25.13,32,-21,13.56,'storm'],
];
const round=process.argv[2]||'final';
const items=views.filter(([name])=>!process.argv[3]||process.argv[3].split(',').includes(name)).map(([name,...args])=>({
  eval:'game?.shot(...'+JSON.stringify(args)+')'+(name==='spill'?';await game?.spill()':''),wait:name==='spill'?2100:args[7]==='lit'?3100:1650,out:'refs/shots/'+(args[0]?'lbj':'alkek')+'/'+round+'-'+name+'.png'
}));
writeFileSync('refs/shots/alkek/views.json',JSON.stringify(items));
