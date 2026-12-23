const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');
const html=fs.readFileSync(require.resolve('./index.html'),'utf8');const main=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1].replace('loadEditorFromUrl();renderKeys();render();updateDebug();refreshGeneratorTargets(true);','');
const elements={minCoeff:{value:'1'},maxCoeff:{value:'20'}};const ctx=vm.createContext({document:{addEventListener(){},getElementById(id){return elements[id]??null;}},window:{EquationEquivalentForms:require("./equivalent-forms.js")},performance,console});vm.runInContext(main,ctx);const run=code=>vm.runInContext(code,ctx);
test('implicit coefficients are independent mutation tokens, not powers or already-explicit coefficients',()=>{
 for(const [raw,expected] of [['x+2=6',1],['-x+7=3',1],['x+y=3',2],['(x)^(2)+x=1',2],['3*(x)^(2)+2*x=8',0],['((x+1)/(2))+3*(x-1)=9',2],['2x+3=4',0]]){
  const tokens=run(`polynomialMutationTokens(${JSON.stringify(raw)}).filter(t=>t.implicit)`);assert.equal(tokens.length,expected,raw);
  const expanded=run(`polynomialShapeRaw(${JSON.stringify(raw)})`);assert.equal(run(`equationLineValueAt(${JSON.stringify(raw)},['x','y','z'],[3,4,5])`),run(`equationLineValueAt(${JSON.stringify(expanded)},['x','y','z'],[3,4,5])`),raw);
 }
 assert.equal(run(`polynomialMutationTokens('logbase(2,x)=3').filter(t=>t.implicit).length`),0);
});
test('generated math, copied LaTeX and editor use algebraic implicit multiplication but keep numeric multiplication',()=>{
 for(const raw of ['6*x-5=4*(x-1)','-2*x^2+3*x=1','2*(x+1)*(x-3)=0','((3*x-2)/(5))+4*(x+2)=0','((3)/(2))*x=1'])assert.doesNotMatch(run(`calcToLatexSimple(${JSON.stringify(raw)})`),/\\cdot/,raw);
 for(const raw of ['2*3=6','2*(3)=6'])assert.match(run(`calcToLatexSimple(${JSON.stringify(raw)})`),/\\cdot/,raw);
 assert.equal(run(`latexA(calcTextToNodes('6*x-5=4*(x-1)'))`),'6x-5=4(x-1)');
 assert.equal(run(`calcA(calcTextToNodes('6*x-5=4*(x-1)'))`),'6*x-5=4*(x-1)');
 assert.equal(run(`prettifyUnitCoefficientsCalc('0.1*x+2/1*x')`),'0.1*x+2/1*x');
});
test('system-line generator changes implicit coefficients and satisfies target values',()=>{
 let changed=0;for(let i=0;i<30;i++){const c=run(`generateEquationLinePreserveShape('x+y=8',['x','y'],[3,2],8)`);assert.ok(c);assert.ok(Math.abs(run(`equationLineValueAt(${JSON.stringify(c)},['x','y'],[3,2])`))<1e-8);if(/\d\*x|\d\*y/.test(c))changed++;}assert.ok(changed>25);
});
test('ordinary editor generator rejects unit denominator before accepting a new equation',()=>{
 for(const raw of ['((x+2)/(1))=3','x/(-1)=2','((y)/(0))=2','x/(-5)=2'])assert.equal(run('candidateHasNaturalDenominators('+JSON.stringify(raw)+')'),false,raw);
 for(const raw of ['((x+2)/(2))=3','x/(x-1)=2','x=1'])assert.equal(run('candidateHasNaturalDenominators('+JSON.stringify(raw)+')'),true,raw);
 let made=0;for(let i=0;i<18;i++){const raw='((x+2)/(3))+y=8';const out=run('generateEquationLinePreserveShape('+JSON.stringify(raw)+',["x","y"],[3,2],8)');if(!out)continue;made++;assert.equal(run('candidateHasNaturalDenominators('+JSON.stringify(out)+')'),true,out);assert.ok(Math.abs(run('equationLineValueAt('+JSON.stringify(out)+',["x","y"],[3,2])'))<1e-8);}
 assert(made>10,made);
});
test('negative fractions and multivariate products render as proper stacked fractions without stars',()=>{
 const screenshot='2*y+((8)/(9))=-((x*y)/(9))+2*y+2';
 assert.equal(run('calcToLatexSimple('+JSON.stringify(screenshot)+')'),'2y+\\frac{8}{9}=-\\frac{xy}{9}+2y+2');
 const first='((10*x-7*y-1)/(2))=-8*x-6+2*(2*x+3)';
 assert.equal(run('calcToLatexSimple('+JSON.stringify(first)+')'),'\\frac{10x-7y-1}{2}=-8x-6+2\\left(2x+3\\right)');
 for(const [raw,want] of [['x*y=1','xy=1'],['2*x^2*y=1','2x^{2}y=1'],['x*y*z=1','xyz=1'],['-((x*y)/(9))=3','-\\frac{xy}{9}=3'],['x+2/3=1','x+\\frac{2}{3}=1'],['(x+2)/3=1','\\frac{x+2}{3}=1'],['-(x+y)=1','-\\left(x+y\\right)=1'],['(-x)^2=1','\\left(-x\\right)^{2}=1'],['-x^2=1','-x^{2}=1'],['2*3^2=18','2\\cdot 3^{2}=18'],['2*((3)/(4))=1','2\\cdot \\frac{3}{4}=1']]){
  assert.equal(run('calcToLatexSimple('+JSON.stringify(raw)+')'),want,raw);
 }
 assert.equal(run("latexA(calcTextToNodes('2*x^2*y=1'))"),'2x^{2}y=1');
 assert.equal(run("latexA(calcTextToNodes('-((x*y)/(9))=3'))"),'-\\frac{xy}{9}=3');
 assert.equal(run("calcA(calcTextToNodes('-((x*y)/(9))=3'))"),'-((x*y)/(9))=3');
 assert.equal(run("equationLineValueAt('xy=6',['x','y'],[2,3])"),0);
 assert.equal(run("equationLineValueAt('2xyz=48',['x','y','z'],[2,3,4])"),0);
});
test('Word copy uses one aligned equation for a system and proper mathematical syntax',()=>{
 assert.equal(run("wordEquationLatex('-((x*y)/(9))=3')"),'-\\frac{xy}{9}=3');
 assert.equal(run("wordEquationLatex('x+y=3\\nx-y=1')"),'\\left\\{\\begin{aligned}x+y&=3\\\\x-y&=1\\end{aligned}\\right.');
 assert.equal(run("wordEquationLatex('')"),'');
 assert.match(html,/copyGeneratedEquationToWord\(\).*Kopírovat rovnici do Wordu/);
 assert.match(html,/copyEditorEquationToWord\(\).*Kopírovat do Wordu/);
});

test('editor recognizes separate linear inequality bounds, including equal and reversed endpoints',()=>{
 for(const [raw,labels] of [['2*x>=4\n3*x<=6',['n₁','n₂']],['x<5\nx>=-3',['n₁','n₂']],['x+1<x+2\nx<=2',['n₂']],['x+2<x+3',[]]]){
  run('root=calcTextToNodes('+JSON.stringify(raw)+')');
  const mode=run('detectGeneratorMode()');assert.equal(mode.type,'linearInequality');assert.deepEqual(Array.from(mode.labels),labels);
 }
 assert.equal(run("wordEquationLatex('x>1\\nx<=3')"),'\\left\\{\\begin{aligned}x&>1\\\\x&\\le 3\\end{aligned}\\right.');
});
