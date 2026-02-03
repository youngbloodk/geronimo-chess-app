/* ========== Chess Game - Loaded from GitHub ========== */
/* Images are passed in via window.CHESS_CONFIG.images */
const IMG = window.CHESS_CONFIG?.images || {};
const BOARD_IMG = window.CHESS_CONFIG?.boardImage || '';

/* ========== Exact geometry ========== */
const BOARD_PX = 2560, PLAY_W = 2064, PLAY_H = 1776;
const LEFT = (BOARD_PX - PLAY_W) / 2 - 8;
const TOP  = (BOARD_PX - PLAY_H) / 2;
const STEP_X = PLAY_W / 8, STEP_Y = PLAY_H / 8;
const files = ['a','b','c','d','e','f','g','h'];

function squareCenterPercent(file, rank){
  const cx = LEFT + STEP_X * (file + 0.5);
  const cy = TOP + STEP_Y * (rank + 0.5);
  return { x:(cx/BOARD_PX)*100, y:(cy/BOARD_PX)*100 };
}

/* Trays (one-square gap) */
const SQUARE_W_PCT = (STEP_X / BOARD_PX) * 100;
const SQUARE_H_PCT = (STEP_Y / BOARD_PX) * 100;
const GAP_X = STEP_X * 1.0;
const CAP_W = STEP_X * 4, CAP_H = STEP_Y * 4;
const CAP_TOP_PCT   = (TOP / BOARD_PX) * 100;
const CAP_L_LEFT_PCT= ((LEFT + -GAP_X - CAP_W) / BOARD_PX) * 100;
const CAP_R_LEFT_PCT= ((LEFT + PLAY_W + GAP_X) / BOARD_PX) * 100;
const CAP_W_PCT     = (CAP_W / BOARD_PX) * 100;
const CAP_H_PCT     = (CAP_H / BOARD_PX) * 100;

/* ========== Game state & rules ========== */
let orientation='w', side='w', gameOver=false, gameEndMessage='';
function startState(){
  const b = Array(8).fill(null).map(()=>Array(8).fill(null));
  const back = t => [ {c:t,t:'r'},{c:t,t:'n'},{c:t,t:'b'},{c:t,t:'q'},{c:t,t:'k'},{c:t,t:'b'},{c:t,t:'n'},{c:t,t:'r'} ];
  b[0] = back('b'); b[1] = Array(8).fill(null).map(()=>({c:'b',t:'p'}));
  b[6] = Array(8).fill(null).map(()=>({c:'w',t:'p'})); b[7] = back('w');
  return { b, rights:{wK:true,wQ:true,bK:true,bQ:true}, ep:null, half:0, full:1 };
}
let S = startState();

const START_COUNTS = { w:{p:8,r:2,n:2,b:2,q:1,k:1}, b:{p:8,r:2,n:2,b:2,q:1,k:1} };

const DIRS={ n:[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]],
             b:[[1,1],[1,-1],[-1,1],[-1,-1]],
             r:[[1,0],[-1,0],[0,1],[0,-1]],
             k:[[1,1],[1,0],[1,-1],[0,1],[0,-1],[-1,1],[-1,0],[-1,-1]] };
const inside=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const cloneState = s => ({ b: s.b.map(row=>row.map(p=>p?{c:p.c,t:p.t}:null)), rights:{...s.rights}, ep: s.ep?{...s.ep}:null, half:s.half, full:s.full });

function kingPos(board,color){ for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=board[r][c]; if(p&&p.c===color&&p.t==='k') return {r,c};} return null; }

function attackedBy(board, color, r, c){
  const pawnDir=(color==='w')?+1:-1;
  for(const dc of [-1,1]){
    const pr=r+pawnDir, pc=c+dc;
    if(inside(pr,pc)){ const p=board[pr][pc]; if(p&&p.c===color&&p.t==='p') return true; }
  }
  for(const [dr,dc] of DIRS.n){const r2=r+dr,c2=c+dc; if(inside(r2,c2)){const p=board[r2][c2]; if(p&&p.c===color&&p.t==='n') return true;}}
  for(const [dr,dc] of DIRS.k){const r2=r+dr,c2=c+dc; if(inside(r2,c2)){const p=board[r2][c2]; if(p&&p.c===color&&p.t==='k') return true;}}
  for(const [dr,dc] of DIRS.b){let r2=r+dr,c2=c+dc; while(inside(r2,c2)){const q=board[r2][c2]; if(q){if(q.c===color&&(q.t==='b'||q.t==='q')) return true; break;} r2+=dr;c2+=dc;}}
  for(const [dr,dc] of DIRS.r){let r2=r+dr,c2=c+dc; while(inside(r2,c2)){const q=board[r2][c2]; if(q){if(q.c===color&&(q.t==='r'||q.t==='q')) return true; break;} r2+=dr;c2+=dc;}}
  return false;
}
function inCheck(board,color){ const k=kingPos(board,color); if(!k) return false; return attackedBy(board, color==='w'?'b':'w', k.r, k.c); }

function genPseudo(s, color){
  const b=s.b, moves=[];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const p=b[r][c]; if(!p||p.c!==color) continue;
    if(p.t==='n'){ for(const [dr,dc] of DIRS.n){const r2=r+dr,c2=c+dc; if(!inside(r2,c2))continue; const q=b[r2][c2]; if(q&&q.c===color)continue; moves.push({r,c,r2,c2});} }
    else if(p.t==='k'){
      for(const [dr,dc] of DIRS.k){const r2=r+dr,c2=c+dc; if(!inside(r2,c2))continue; const q=b[r2][c2]; if(q&&q.c===color)continue; moves.push({r,c,r2,c2});}
      const rank=(color==='w')?7:0;
      if(r===rank && c===4 && !inCheck(b,color)){
        if ((color==='w'?s.rights.wK:s.rights.bK) && !b[rank][5] && !b[rank][6] && !attackedBy(b,color==='w'?'b':'w',rank,5) && !attackedBy(b,color==='w'?'b':'w',rank,6))
          moves.push({r,c,r2:rank,c2:6,castle:'K'});
        if ((color==='w'?s.rights.wQ:s.rights.bQ) && !b[rank][1] && !b[rank][2] && !b[rank][3] && !attackedBy(b,color==='w'?'b':'w',rank,3) && !attackedBy(b,color==='w'?'b':'w',rank,2))
          moves.push({r,c,r2:rank,c2:2,castle:'Q'});
      }
    } else if(p.t==='b'||p.t==='r'||p.t==='q'){
      const dirs=(p.t==='b')?DIRS.b:(p.t==='r')?DIRS.r:[...DIRS.b,...DIRS.r];
      for(const [dr,dc] of dirs){let r2=r+dr,c2=c+dc; while(inside(r2,c2)){const q=b[r2][c2]; if(q){ if(q.c!==color)moves.push({r,c,r2,c2}); break;} else moves.push({r,c,r2,c2}); r2+=dr;c2+=dc;}}
    } else if(p.t==='p'){
      const dir=(color==='w'?-1:1), start=(color==='w'?6:1);
      const r1=r+dir; if(inside(r1,c) && !b[r1][c]){ moves.push({r,c,r2:r1,c2:c}); const r2=r+2*dir; if(r===start && !b[r2][c]) moves.push({r,c,r2,c2:c}); }
      for(const dc of [-1,1]){
        const rr=r+dir,cc=c+dc; 
        if(!inside(rr,cc))continue; 
        const q=b[rr][cc]; 
        if(q&&q.c!==color)moves.push({r,c,r2:rr,c2:cc});
        if(s.ep && rr===s.ep.r && cc===s.ep.c) moves.push({r,c,r2:rr,c2:cc,ep:true});
      }
    }
  }
  return moves;
}
function genLegal(s,color){
  const pseudo=genPseudo(s,color);
  return pseudo.filter(m=>{
    const test=cloneState(s), piece=test.b[m.r][m.c];
    if(m.castle){
      const rank=m.r; test.b[rank][m.c]=null; test.b[rank][m.c2]=piece;
      if(m.castle==='K'){ test.b[rank][7]=null; test.b[rank][5]={c:color,t:'r'}; }
      else{ test.b[rank][0]=null; test.b[rank][3]={c:color,t:'r'}; }
    } else {
      if(m.ep){ const capR=(color==='w')?m.r2+1:m.r2-1; test.b[capR][m.c2]=null; }
      test.b[m.r][m.c]=null; test.b[m.r2][m.c2]=piece;
    }
    return !inCheck(test.b,color);
  });
}
function applyMove(s,m){
  const ns=cloneState(s), piece=ns.b[m.r][m.c], opp=(piece.c==='w'?'b':'w');
  const captured=m.ep?true:!!ns.b[m.r2][m.c2];
  if(m.castle){
    const rank=m.r; ns.b[rank][m.c]=null; ns.b[rank][m.c2]=piece;
    if(m.castle==='K'){ ns.b[rank][7]=null; ns.b[rank][5]={c:piece.c,t:'r'}; }
    else{ ns.b[rank][0]=null; ns.b[rank][3]={c:piece.c,t:'r'}; }
    if(piece.c==='w'){ ns.rights.wK=false; ns.rights.wQ=false; } else{ ns.rights.bK=false; ns.rights.bQ=false; }
    ns.ep=null; ns.half=0;
  } else {
    if(m.ep){ const capR=(piece.c==='w')?m.r2+1:m.r2-1; ns.b[capR][m.c2]=null; }
    ns.b[m.r][m.c]=null; ns.b[m.r2][m.c2]=piece;
    if(piece.t==='p'){
      if(Math.abs(m.r2-m.r)===2){ const epRow=(piece.c==='w')?m.r-1:m.r+1; ns.ep={r:epRow,c:m.c}; }
      else ns.ep=null;
      if(m.r2===0||m.r2===7) ns.b[m.r2][m.c2]={c:piece.c,t:'q'};
      ns.half=0;
    } else { ns.ep=null; ns.half=captured?0:ns.half+1; }
    if(piece.t==='k'){
      if(piece.c==='w'){ ns.rights.wK=false; ns.rights.wQ=false; } else{ ns.rights.bK=false; ns.rights.bQ=false; }
    }
    if(piece.t==='r'){
      if(piece.c==='w'){ if(m.r===7&&m.c===0)ns.rights.wQ=false; if(m.r===7&&m.c===7)ns.rights.wK=false; }
      else{ if(m.r===0&&m.c===0)ns.rights.bQ=false; if(m.r===0&&m.c===7)ns.rights.bK=false; }
    }
    if(captured&&ns.b[m.r2][m.c2]&&ns.b[m.r2][m.c2].t==='r'){
      if(opp==='w'){ if(m.r2===7&&m.c2===0)ns.rights.wQ=false; if(m.r2===7&&m.c2===7)ns.rights.wK=false; }
      else{ if(m.r2===0&&m.c2===0)ns.rights.bQ=false; if(m.r2===0&&m.c2===7)ns.rights.bK=false; }
    }
  }
  if(piece.c==='b') ns.full++;
  return ns;
}
function hasBothKings(b){ let wk=false,bk=false; for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=b[r][c]; if(p&&p.t==='k'){if(p.c==='w')wk=true; else bk=true;}} return wk&&bk; }

function checkGameEnd(state, playerColor) {
  const moves = genLegal(state, playerColor);
  if (moves.length === 0) {
    if (inCheck(state.b, playerColor)) {
      const winner = playerColor === 'w' ? 'Black' : 'White';
      return { over: true, message: `Checkmate! ${winner} wins` };
    } else {
      return { over: true, message: 'Stalemate!' };
    }
  }
  if (!hasBothKings(state.b)) {
    const winner = state.b.some(row => row.some(p => p && p.c === 'w' && p.t === 'k')) ? 'White' : 'Black';
    return { over: true, message: `Checkmate! ${winner} wins` };
  }
  return { over: false, message: null };
}

/* ========== Simple AI Engine ========== */
const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

let currentDifficulty = 'easy';
const DIFFICULTY_SETTINGS = {
  easy: { randomMoveChance: 0.3, searchDepth: 2, openingBookUse: true },
  hard: { randomMoveChance: 0, searchDepth: 3, openingBookUse: true }
};

const PAWN_TABLE = [
  0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5,  5, 10, 25, 25, 10,  5,  5,
  0,  0,  0, 20, 20,  0,  0,  0,
  5, -5,-10,  0,  0,-10, -5,  5,
  5, 10, 10,-20,-20, 10, 10,  5,
  0,  0,  0,  0,  0,  0,  0,  0
];

const KNIGHT_TABLE = [
  -50,-40,-30,-30,-30,-30,-40,-50,
  -40,-20,  0,  0,  0,  0,-20,-40,
  -30,  0, 10, 15, 15, 10,  0,-30,
  -30,  5, 15, 20, 20, 15,  5,-30,
  -30,  0, 15, 20, 20, 15,  0,-30,
  -30,  5, 10, 15, 15, 10,  5,-30,
  -40,-20,  0,  5,  5,  0,-20,-40,
  -50,-40,-30,-30,-30,-30,-40,-50
];

const KING_MIDDLE_TABLE = [
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -20,-30,-30,-40,-40,-30,-30,-20,
  -10,-20,-20,-20,-20,-20,-20,-10,
   20, 20,  0,  0,  0,  0, 20, 20,
   20, 30, 10,  0,  0, 10, 30, 20
];

function evaluatePosition(state, color) {
  let score = 0;
  const b = state.b;
  let totalMaterial = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (p && p.t !== 'k') totalMaterial += PIECE_VALUES[p.t];
    }
  }
  const isEndgame = totalMaterial < 2500;
  
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = b[r][c];
      if (!piece) continue;
      const pieceValue = PIECE_VALUES[piece.t];
      const tableIndex = piece.c === 'w' ? (7-r)*8 + c : r*8 + c;
      let positionBonus = 0;
      if (piece.t === 'p') positionBonus = PAWN_TABLE[tableIndex];
      else if (piece.t === 'n') positionBonus = KNIGHT_TABLE[tableIndex];
      else if (piece.t === 'k') {
        if (isEndgame) {
          const centerDistance = Math.abs(3.5 - r) + Math.abs(3.5 - c);
          positionBonus = -centerDistance * 15;
        } else {
          positionBonus = KING_MIDDLE_TABLE[tableIndex];
        }
      }
      if (piece.t === 'r' && state.full < 10) {
        const backRank = piece.c === 'w' ? 7 : 0;
        if (r !== backRank) positionBonus -= 50;
      }
      if (piece.t === 'r' && isEndgame) {
        const seventhRank = piece.c === 'w' ? 1 : 6;
        if (r === seventhRank) positionBonus += 40;
      }
      if (piece.t === 'n' && state.full > 3) {
        const backRank = piece.c === 'w' ? 7 : 0;
        if (r !== backRank) positionBonus += 30;
      }
      if (piece.t === 'b' && state.full > 3) {
        const backRank = piece.c === 'w' ? 7 : 0;
        if (r !== backRank) positionBonus += 20;
      }
      const totalValue = pieceValue + positionBonus;
      if (piece.c === color) score += totalValue;
      else score -= totalValue;
    }
  }
  if (isEndgame) {
    const myKing = kingPos(b, color);
    const oppKing = kingPos(b, color === 'w' ? 'b' : 'w');
    if (myKing && oppKing) {
      const kingDistance = Math.abs(myKing.r - oppKing.r) + Math.abs(myKing.c - oppKing.c);
      if (score > 300) {
        score -= kingDistance * 10;
        const oppEdgeDistance = Math.min(oppKing.r, 7 - oppKing.r, oppKing.c, 7 - oppKing.c);
        score -= oppEdgeDistance * 15;
      }
    }
  }
  return score;
}

function findBestMove(state, color) {
  const settings = DIFFICULTY_SETTINGS[currentDifficulty];
  const moves = genLegal(state, color);
  if (moves.length === 0) return null;
  let goodMoves = moves;
  if (state.full < 12) {
    goodMoves = moves.filter(move => {
      const piece = state.b[move.r][move.c];
      const backRank = color === 'w' ? 7 : 0;
      if (piece.t === 'r' && move.r === backRank) return false;
      if (piece.t === 'n' && move.r !== backRank) {
        const movingBack = color === 'w' ? move.r2 > move.r : move.r2 < move.r;
        if (movingBack && state.full < 15) return false;
      }
      if (piece.t === 'b' && move.r !== backRank) {
        const movingBack = color === 'w' ? move.r2 > move.r : move.r2 < move.r;
        if (movingBack && state.full < 15) return false;
      }
      return true;
    });
    if (goodMoves.length === 0) goodMoves = moves;
  }
  if (Math.random() < settings.randomMoveChance) {
    return goodMoves[Math.floor(Math.random() * goodMoves.length)];
  }
  let bestMove = goodMoves[0];
  let bestScore = -Infinity;
  for (const move of goodMoves) {
    const newState = applyMove(state, move);
    const score = -minimax(newState, settings.searchDepth - 1, color === 'w' ? 'b' : 'w', -Infinity, Infinity);
    if (score > bestScore) { bestScore = score; bestMove = move; }
  }
  return bestMove;
}

function minimax(state, depth, color, alpha, beta) {
  if (depth === 0 || !hasBothKings(state.b)) return evaluatePosition(state, color);
  const moves = genLegal(state, color);
  if (moves.length === 0) {
    if (inCheck(state.b, color)) return -20000 + depth;
    else return 0;
  }
  let maxScore = -Infinity;
  for (const move of moves) {
    const newState = applyMove(state, move);
    const score = -minimax(newState, depth - 1, color === 'w' ? 'b' : 'w', -beta, -alpha);
    maxScore = Math.max(maxScore, score);
    alpha = Math.max(alpha, score);
    if (alpha >= beta) break;
  }
  return maxScore;
}

const OPENING_BOOK = {
  'e2e4': ['e7e5', 'd7d5', 'c7c5'],
  'd2d4': ['d7d5', 'g8f6', 'e7e6'],
  'c2c4': ['e7e5', 'c7c5', 'g8f6'],
  'g1f3': ['d7d5', 'g8f6', 'c7c5'],
  'e2e4,e7e5,g1f3': ['b8c6', 'g8f6'],
  'e2e4,e7e5,g1f3,b8c6,f1c4': ['f8c5', 'g8f6'],
  'd2d4,d7d5,c2c4': ['e7e6', 'c7c6'],
  'e2e4,c7c5,g1f3': ['d7d6', 'b8c6', 'e7e6'],
};

function getOpeningMove(state) {
  const settings = DIFFICULTY_SETTINGS[currentDifficulty];
  if (!settings.openingBookUse) return null;
  if (state.full > 4) return null;
  const startPos = startState();
  const moves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const startPiece = startPos.b[r][c];
      const currentPiece = state.b[r][c];
      if (startPiece && !currentPiece) {
        for (let r2 = 0; r2 < 8; r2++) {
          for (let c2 = 0; c2 < 8; c2++) {
            const newPiece = state.b[r2][c2];
            if (newPiece && !startPos.b[r2][c2] && newPiece.c === startPiece.c && newPiece.t === startPiece.t) {
              const from = files[c] + (8 - r);
              const to = files[c2] + (8 - r2);
              moves.push(from + to);
              break;
            }
          }
        }
      }
    }
  }
  const signature = moves.join(',');
  const responses = OPENING_BOOK[signature];
  if (responses && responses.length > 0) {
    const responseUci = responses[Math.floor(Math.random() * responses.length)];
    const fromFile = responseUci.charCodeAt(0) - 97;
    const fromRank = 8 - parseInt(responseUci[1]);
    const toFile = responseUci.charCodeAt(2) - 97;
    const toRank = 8 - parseInt(responseUci[3]);
    const legalMoves = genLegal(state, 'b');
    const bookMove = legalMoves.find(m => m.r === fromRank && m.c === fromFile && m.r2 === toRank && m.c2 === toFile);
    if (bookMove) return bookMove;
  }
  return null;
}

function makeAIMove() {
  if (gameOver || side !== 'b') return;
  setTimeout(() => {
    try {
      let move = getOpeningMove(S);
      if (!move) move = findBestMove(S, 'b');
      if (!move) { gameOver = true; renderPieces(); return; }
      S = applyMove(S, move);
      const endCheck = checkGameEnd(S, 'w');
      if(endCheck.over) { gameOver = true; gameEndMessage = endCheck.message; side = 'w'; renderPieces(); return; }
      side = 'w';
      renderPieces();
    } catch (error) {
      console.error('AI move error:', error);
      const moves = genLegal(S, 'b');
      if (moves.length > 0) {
        const randomMove = moves[Math.floor(Math.random() * moves.length)];
        S = applyMove(S, randomMove);
        const endCheck = checkGameEnd(S, 'w');
        if(endCheck.over) { gameOver = true; gameEndMessage = endCheck.message; }
        side = 'w';
        renderPieces();
      }
    }
  }, 300);
}

/* ========== Rendering ========== */
const piecesEl=document.getElementById('pieces'), marksEl=document.getElementById('marks');
const gridEl=document.getElementById('gridInner'), boardEl=document.getElementById('board');
const dragImg=document.getElementById('dragImg'), statusEl=document.getElementById('status');
const capLeftEl=document.getElementById('capLeft'), capRightEl=document.getElementById('capRight');

let selected=null, legalTargets=[];

function renderMarkers(){
  marksEl.innerHTML='';
  if(!legalTargets.length)return;
  for(const alg of legalTargets){
    const f=alg.charCodeAt(0)-97, rAlg=parseInt(alg[1],10)-1;
    const div=document.createElement('div');
    div.className='marker';
    const boardR=7-rAlg, boardC=f;
    const {x,y}=squareCenterPercent(boardC, boardR);
    div.style.left=`${x}%`; div.style.top=`${y}%`;
    div.style.width=`${SQUARE_W_PCT*.7}%`; div.style.height=`${SQUARE_H_PCT*.7}%`;
    marksEl.appendChild(div);
  }
}

function renderCaptures(){
  capLeftEl.innerHTML=''; capRightEl.innerHTML='';
  const captured={w:[],b:[]};
  const current={w:{},b:{}};
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const p=S.b[r][c];
      if(p){ if(!current[p.c][p.t]) current[p.c][p.t] = 0; current[p.c][p.t]++; }
    }
  }
  for(const clr of ['w','b']){
    for(const typ in START_COUNTS[clr]){
      const onBoard = current[clr][typ] || 0;
      const missing = START_COUNTS[clr][typ] - onBoard;
      for(let i=0;i<missing;i++) captured[clr].push(typ);
    }
  }
  capLeftEl.style.left=`${CAP_L_LEFT_PCT}%`; capLeftEl.style.top=`${CAP_TOP_PCT}%`;
  capLeftEl.style.width=`${CAP_W_PCT}%`; capLeftEl.style.height=`${CAP_H_PCT}%`;
  capRightEl.style.left=`${CAP_R_LEFT_PCT}%`; capRightEl.style.top=`${CAP_TOP_PCT}%`;
  capRightEl.style.width=`${CAP_W_PCT}%`; capRightEl.style.height=`${CAP_H_PCT}%`;
  for(let i=0;i<captured.b.length && i<16;i++){
    const typ=captured.b[i], key='b'+typ.toUpperCase();
    const img=document.createElement('img');
    img.src=IMG[key]; img.className='capPiece';
    const col=i%4, row=Math.floor(i/4);
    const xPct=(col+0.5)*25, yPct=(row+0.5)*25;
    img.style.left=`${xPct}%`; img.style.top=`${yPct}%`;
    capLeftEl.appendChild(img);
  }
  for(let i=0;i<captured.w.length && i<16;i++){
    const typ=captured.w[i], key='w'+typ.toUpperCase();
    const img=document.createElement('img');
    img.src=IMG[key]; img.className='capPiece';
    const col=i%4, row=Math.floor(i/4);
    const xPct=(col+0.5)*25, yPct=(row+0.5)*25;
    img.style.left=`${xPct}%`; img.style.top=`${yPct}%`;
    capRightEl.appendChild(img);
  }
}

function renderPieces(){
  piecesEl.innerHTML='';
  for(let rr=0;rr<8;rr++){
    for(let f=0;f<8;f++){
      const p=S.b[rr][f]; if(!p) continue;
      const key=(p.c==='w'?'w':'b')+p.t.toUpperCase();
      const img=document.createElement('img');
      img.src=IMG[key]; img.className='piece';
      const {x,y}=squareCenterPercent(f,rr);
      img.style.left=`${x}%`; img.style.top=`${y}%`;
      img.style.zIndex = rr * 8 + f;
      piecesEl.appendChild(img);
    }
  }
  renderMarkers();
  renderCaptures();
  statusEl.textContent = gameOver ? gameEndMessage : (side==='w'?'WHITE TO MOVE':'BLACK TO MOVE');
}

/* ========== Drag & drop ========== */
function buildGrid(){
  gridEl.innerHTML='';
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const vr=(orientation==='w')?r:7-r;
      const vc=(orientation==='w')?c:7-c;
      const div=document.createElement('div');
      div.className='sq';
      const alg=files[vc]+(8-vr);
      div.dataset.square=alg;
      div.addEventListener('mousedown', onSquareDown);
      div.addEventListener('touchstart', onSquareDown, {passive: false});
      gridEl.appendChild(div);
    }
  }
}
function onSquareDown(e){
  e.preventDefault();
  if (gameOver || side!=='w') return;
  const sq=e.currentTarget.dataset.square;
  const f=sq.charCodeAt(0)-97, rAlg=parseInt(sq[1],10)-1;
  const boardR=7-rAlg, boardC=f;
  const p=S.b[boardR][boardC];
  if(!p || p.c!=='w') return;
  selected=sq;
  const leg=genLegal(S,'w').filter(m=>m.r===boardR && m.c===boardC);
  legalTargets=leg.map(m=>files[m.c2]+(8-m.r2));
  renderMarkers();
  dragImg.src=IMG['w'+p.t.toUpperCase()];
  dragImg.style.display='block';
  moveDragToEvent(e);
  window.addEventListener('mousemove', onDragMove);
  window.addEventListener('touchmove', onDragMove, {passive: false});
  window.addEventListener('mouseup', onDragUp, { once:true });
  window.addEventListener('touchend', onDragUp, { once:true });
}
function moveDragToEvent(e){
  const touch = e.touches ? e.touches[0] : e;
  const rect=boardEl.getBoundingClientRect();
  const xPx=(touch.clientX-rect.left)/rect.width*BOARD_PX;
  const yPx=(touch.clientY-rect.top)/rect.height*BOARD_PX;
  dragImg.style.left=`${xPx/BOARD_PX*100}%`;
  dragImg.style.top =`${yPx/BOARD_PX*100}%`;
}
function onDragMove(e){ e.preventDefault(); moveDragToEvent(e); }
function onDragUp(e){
  e.preventDefault();
  window.removeEventListener('mousemove', onDragMove);
  window.removeEventListener('touchmove', onDragMove);
  dragImg.style.display='none';
  legalTargets=[]; renderMarkers();
  const touch = e.changedTouches ? e.changedTouches[0] : e;
  const rect=boardEl.getBoundingClientRect();
  let xPx=(touch.clientX-rect.left)/rect.width*BOARD_PX;
  let yPx=(touch.clientY-rect.top)/rect.height*BOARD_PX;
  xPx=Math.max(LEFT,Math.min(LEFT+STEP_X*8,xPx));
  yPx=Math.max(TOP, Math.min(TOP +STEP_Y*8,yPx));
  const file=Math.floor((xPx-LEFT)/STEP_X);
  const rankFromTop=Math.floor((yPx-TOP)/STEP_Y);
  const dropAlgStd=files[file]+(8-rankFromTop);
  const dropAlg=(orientation==='w')?dropAlgStd:files[7-file]+(rankFromTop+1);
  const srcF=selected.charCodeAt(0)-97, srcR=parseInt(selected[1],10)-1;
  const srcBR=7-srcR, srcBC=srcF;
  const dstF=dropAlg.charCodeAt(0)-97, dstR=8-parseInt(dropAlg[1],10);
  const mv=genLegal(S,'w').find(m=> m.r===srcBR && m.c===srcBC && m.r2===dstR && m.c2===dstF);
  if(mv){
    S=applyMove(S,mv);
    const endCheck = checkGameEnd(S, 'b');
    if(endCheck.over) { gameOver = true; gameEndMessage = endCheck.message; renderPieces(); return; }
    side='b'; 
    renderPieces(); 
    makeAIMove();
  } else {
    renderPieces();
  }
}

/* ========== Controls & init ========== */
document.getElementById('difficulty').addEventListener('change', (e)=>{
  currentDifficulty = e.target.value;
});

document.getElementById('reset').addEventListener('click', (e)=>{
  e.preventDefault(); e.stopPropagation();
  S=startState(); side='w'; gameOver=false; gameEndMessage=''; selected=null; legalTargets=[];
  renderPieces(); renderCaptures();
});

buildGrid();
renderPieces();
renderCaptures();
