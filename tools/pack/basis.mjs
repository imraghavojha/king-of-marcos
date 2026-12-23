// Makes the Basis texture decoder run without building functions from text, which our security policy forbids.
// Same approach as Emscripten's own DYNAMIC_EXECUTION=0 build. Rerun after updating three: node tools/pack/basis.mjs
import { copyFile, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url), from = new URL('node_modules/three/examples/jsm/libs/basis/', root), to = new URL('src/client/combat/basis/', root);
const source = await readFile(new URL('basis_transcoder.js', from), 'utf8');
const start = source.indexOf('function craftInvokerFunction('), end = source.indexOf('var __embind_register_class_constructor', start);
if (start < 0 || end < 0) throw new Error('The decoder has changed. Look at craftInvokerFunction again.');
const plain = `function craftInvokerFunction(humanName,argTypes,classType,cppInvokerFunc,cppTargetFunc,isAsync){
var argCount=argTypes.length;
if(argCount<2){throwBindingError("argTypes array size mismatch! Must at least get return value and 'this' types!")}
if(isAsync){throwBindingError("async calls are not supported in this build")}
var isClassMethodFunc=argTypes[1]!==null&&classType!==null,needsDestructorStack=usesDestructorStack(argTypes),returns=argTypes[0].name!=="void",expected=argCount-2;
var invokerFn=function(...args){
if(args.length!==expected){throwBindingError(\`function \${humanName} called with \${args.length} arguments, expected \${expected}\`)}
var destructors=[],wired=[],call=[cppTargetFunc],thisWired;
if(isClassMethodFunc){thisWired=argTypes[1].toWireType(destructors,this);call.push(thisWired)}
for(var i=0;i<expected;++i){wired[i]=argTypes[i+2].toWireType(destructors,args[i]);call.push(wired[i])}
var rv=cppInvokerFunc(...call);
if(needsDestructorStack){runDestructors(destructors)}else{for(var i=isClassMethodFunc?1:2;i<argTypes.length;++i){if(argTypes[i].destructorFunction!==null){argTypes[i].destructorFunction(i===1?thisWired:wired[i-2])}}}
if(returns){return argTypes[0].fromWireType(rv)}
};
return createNamedFunction(humanName,invokerFn)}`;
const caller = `var __emval_get_method_caller=(argCount,argTypes,kind)=>{var types=emval_lookupTypes(argCount,argTypes);var retType=types.shift();argCount--;
var invokerFunction=(obj,func,destructorsRef,args)=>{var offset=0,values=[];
for(var i=0;i<argCount;++i){values.push(types[i].readValueFromPointer(args+offset));offset+=types[i]["argPackAdvance"]}
var rv=kind===1?new func(...values):kind===0?func.call(obj,...values):func(...values);
if(!retType.isVoid){return emval_returnValue(retType,destructorsRef,rv)}};
var functionName=\`methodCaller<(\${types.map(t=>t.name).join(", ")}) => \${retType.name}>\`;return emval_addMethodCaller(createNamedFunction(functionName,invokerFunction))};`;
let out = source.slice(0, start) + plain + source.slice(end);
const second = out.indexOf('var __emval_get_method_caller='), after = out.indexOf('var __emval', second + 10);
if (second < 0 || after < 0) throw new Error('The decoder has changed. Look at __emval_get_method_caller again.');
out = out.slice(0, second) + caller + out.slice(after);
const left = [...out.matchAll(/newFunc\(Function|new Function\(|[^.\w]eval\(/g)].map((m) => out.slice(Math.max(0, m.index - 60), m.index + 60));
if (left.length) throw new Error(`Still builds code from text:\n${left.join('\n')}`);
await writeFile(new URL('basis_transcoder.js', to), `// Basis Universal transcoder, Apache-2.0, from three.js. Changed by tools/pack/basis.mjs: no functions built from text.\n${out}`);
await copyFile(new URL('basis_transcoder.wasm', from), new URL('basis_transcoder.wasm', to));
console.log('Decoder written');
