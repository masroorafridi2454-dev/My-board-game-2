import assert from 'node:assert/strict';
import { newGame, legalMoves, applyMove, key } from '../src/engine/game.ts';

const has = (moves, square, special) => moves.some(m => key(m.r,m.c) === square && (special === undefined || m.special === special));
const emptyGame = (pieces, turn='white') => ({pieces,turn,charges:{white:0,brown:0},cooldown:{white:false,brown:false},history:[],winner:null,reason:null,lastMove:null});
const piece = (id,side,kind,square) => { const letters='ABCDEFGHIJK'; return {id,side,kind,r:letters.indexOf(square[0]),c:11-Number(square.slice(1))}; };

// Initial armies, orientation, and board setup.
let g = newGame();
assert.equal(g.pieces.length,44);
assert.equal(g.pieces.filter(p=>p.side==='white').length,22);
assert.equal(g.pieces.filter(p=>p.side==='brown').length,22);
assert.equal(key(g.pieces.find(p=>p.side==='white'&&p.kind==='King').r,g.pieces.find(p=>p.side==='white'&&p.kind==='King').c),'A1');
assert.equal(key(g.pieces.find(p=>p.side==='brown'&&p.kind==='King').r,g.pieces.find(p=>p.side==='brown'&&p.kind==='King').c),'K11');
assert.equal(g.pieces.filter(p=>p.side==='white'&&p.kind==='Pawn').length,10);

// Elephant: adjacent movement only, no captures; its eight-neighbour protection blocks enemies.
g=emptyGame([piece('e','white','Elephant','C6'),piece('p','white','Pawn','C7'),piece('x','brown','Cheetah','E6')]);
let e=g.pieces[0];
assert(has(legalMoves(g,e),'D6'));
assert(!has(legalMoves(g,e),'E6'));
let enemy=g.pieces[2];
assert(!has(legalMoves(g,enemy),'D6'));

// Bear's five illustrated destinations and directional rotation.
g=emptyGame([piece('b','white','Bear','C6')]);
assert.deepEqual(legalMoves(g,g.pieces[0]).map(m=>key(m.r,m.c)).sort(),['C7','C8','D6','D7','D8'].sort());
g=emptyGame([piece('b','brown','Bear','I6')],'brown');
assert.deepEqual(legalMoves(g,g.pieces[0]).map(m=>key(m.r,m.c)).sort(),['H4','H5','H6','I4','I5'].sort());

// Horse's seven illustrated destinations and rotation.
g=emptyGame([piece('h','white','Horse','C6')]);
assert.deepEqual(legalMoves(g,g.pieces[0]).map(m=>key(m.r,m.c)).sort(),['C4','C8','D4','D8','E5','E6','E7'].sort());
g=emptyGame([piece('h','brown','Horse','I6')],'brown');
assert.deepEqual(legalMoves(g,g.pieces[0]).map(m=>key(m.r,m.c)).sort(),['G5','G6','G7','H4','H8','I4','I8'].sort());

// King charges, dash and cooldown.
g=emptyGame([piece('wk','white','King','A1'),piece('bk','brown','King','K11')]);
g.charges.white=3;
let king=g.pieces[0];
assert(has(legalMoves(g,king),'D1','King Dash'));
let next=applyMove(g,king,{r:3,c:10,special:'King Dash'});
assert.equal(next.charges.white,0);
assert.equal(next.cooldown.white,true);
assert.equal(next.turn,'brown');

// Three friendly pawns stack into one Lion.
g=emptyGame([piece('p1','white','Pawn','C6'),piece('p2','white','Pawn','D6')]);
g.pieces[1].stack=2;
let pawn=g.pieces[0];
assert(has(legalMoves(g,pawn),'D6','Pawn stack'));
next=applyMove(g,pawn,{r:g.pieces[1].r,c:g.pieces[1].c,special:'Pawn stack'});
assert.equal(next.pieces.length,1);
assert.equal(next.pieces[0].kind,'Lion');
assert.equal(key(next.pieces[0].r,next.pieces[0].c),'D6');

console.log('THE BOARD engine smoke tests passed.');

// Core movement regression checks for every remaining ordinary mover.
g=emptyGame([piece('r','white','Rabbit','C6'),piece('block','white','Pawn','C8')]);
assert(has(legalMoves(g,g.pieces[0]),'C7'));
assert(!has(legalMoves(g,g.pieces[0]),'C9'));

g=emptyGame([piece('d','white','Deer','C6')]);
assert.deepEqual(legalMoves(g,g.pieces[0]).map(m=>key(m.r,m.c)).sort(),['F3','F9'].sort());

g=emptyGame([piece('c','white','Cheetah','C6'),piece('block','white','Pawn','C7')]);
assert(has(legalMoves(g,g.pieces[0]),'E7'));

g=emptyGame([piece('dog','white','Dog','C6'),piece('pawn','brown','Pawn','D6')]);
assert(has(legalMoves(g,g.pieces[0]),'D6'));
g=emptyGame([piece('dog','white','Dog','C6'),piece('bear','brown','Bear','D6')]);
assert(!has(legalMoves(g,g.pieces[0]),'D6'));

// Elephant cannot be captured by a non-Lion, and it cannot capture.
g=emptyGame([piece('ele','white','Elephant','C6'),piece('enemy','brown','Rabbit','C7')]);
assert(!has(legalMoves(g,g.pieces[0]),'C7'));
assert(!has(legalMoves(g,g.pieces[1]),'C6'));

// King wins immediately on the Throne and a game with a winner rejects further moves.
g=emptyGame([piece('wk','white','King','F5'),piece('bk','brown','King','K11')]);
g.charges.white=1;
next=applyMove(g,g.pieces[0],{r:5,c:5});
assert.equal(next.winner,'white');
assert.equal(next.reason,'King reached the Throne');
assert.equal(legalMoves(next,next.pieces[0]).length,0);

// King cannot dash through an occupied road square.
g=emptyGame([piece('wk','white','King','A1'),piece('block','white','Pawn','C1')]);
g.charges.white=5;
assert(!has(legalMoves(g,g.pieces[0]),'D1'));

console.log('THE BOARD extended movement regression tests passed.');

// Lion can only remove an Elephant inside its legal range; the attack does not move it.
g=emptyGame([piece('lion','white','Lion','C6'),piece('ele','brown','Elephant','C9')]);
let lion=g.pieces[0];
let ranged=legalMoves(g,lion).find(m=>m.special==='Lion Ranged Elephant Kill');
assert(ranged);
assert.equal(key(ranged.r,ranged.c),'C9');
next=applyMove(g,lion,ranged);
assert.equal(next.pieces.some(p=>p.id==='ele'),false);
assert.equal(key(next.pieces.find(p=>p.id==='lion').r,next.pieces.find(p=>p.id==='lion').c),'C6');
assert.equal(next.turn,'brown');
g=emptyGame([piece('lion','white','Lion','C6'),piece('far','brown','Elephant','J10')]);
assert(!legalMoves(g,g.pieces[0]).some(m=>m.special==='Lion Ranged Elephant Kill'));

// Horse teleport is a separate optional move to the first square of its home vertical line.
g=emptyGame([piece('horse','white','Horse','K6')]);
assert(has(legalMoves(g,g.pieces[0]),'A6','Horse Teleport'));
next=applyMove(g,g.pieces[0],{r:0,c:5,special:'Horse Teleport'});
assert.equal(key(next.pieces[0].r,next.pieces[0].c),'A6');
g=emptyGame([piece('horse','white','Horse','K6'),piece('block','white','Pawn','A6')]);
assert(!has(legalMoves(g,g.pieces[0]),'A6','Horse Teleport'));

// Lion captures a consecutive diagonal Pawn formation and moves to the last Pawn square.
g=emptyGame([piece('lion','white','Lion','C6'),piece('p1','brown','Pawn','D7'),piece('p2','brown','Pawn','E8')]);
lion=g.pieces[0];
const formation=legalMoves(g,lion).find(m=>m.special==='Lion Pawn Formation Attack');
assert(formation);
assert.equal(key(formation.r,formation.c),'E8');
next=applyMove(g,lion,formation);
assert.equal(next.pieces.some(p=>p.kind==='Pawn'),false);
assert.equal(key(next.pieces.find(p=>p.kind==='Lion').r,next.pieces.find(p=>p.kind==='Lion').c),'E8');
console.log('THE BOARD special movement regression tests passed.');

// Computer opponent must return a legal move from the same rule engine.
import { chooseComputerMove } from '../src/engine/game.ts';
g=newGame();
g.turn='brown';
const botChoice=chooseComputerMove(g,'brown');
assert(botChoice);
assert(g.pieces.some(p=>p.id===botChoice.piece.id&&p.side==='brown'));
assert(legalMoves(g,botChoice.piece).some(m=>m.r===botChoice.move.r&&m.c===botChoice.move.c&&m.special===botChoice.move.special));
console.log('THE BOARD computer opponent tests passed.');
