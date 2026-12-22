const http = require("http");
const crypto = require("crypto");
const PORT = process.env.PORT || 3000;
const rooms = new Map();
const roles = [
  { name:"奶糖兔", icon:"", skill:"甜蜜时光", cost:50 },
  { name:"橘子猫", icon:"", skill:"喵喵爆弹", cost:40 },
  { name:"布丁熊", icon:"", skill:"蜂蜜派对", cost:45 },
  { name:"桃桃狐", icon:"🦊", skill:"桃花魔法", cost:30 },
  { name:"冰企鹅", icon:"", skill:"冰雪降临", cost:40 },
  { name:"独角兽", icon:"🦄", skill:"星光奇迹", cost:60 }
// ===== 甜甜消消派对 2.0 棋盘设置 =====

const SIZE = 10;
const TOTAL = SIZE * SIZE;
const CANDY_TYPES = 5;

const rand = n => Math.floor(Math.random() * n);

const candy = () => rand(CANDY_TYPES);

const valid = i =>
  Number.isInteger(i) &&
  i >= 0 &&
  i < TOTAL;

const row = i => Math.floor(i / SIZE);

const col = i => i % SIZE;
function adjacent(a,b) {
  return valid(a) && valid(b) &&
    Math.abs(row(a)-row(b)) +
    Math.abs(col(a)-col(b)) === 1;
}
function swap(b,a,c) {
  [b[a],b[c]] = [b[c],b[a]];
}
function shuffle(arr) {
  for(let i=arr.length-1;i>0;i--) {
    const j=rand(i+1);
    [arr[i],arr[j]]=[arr[j],arr[i]];
  }
  return arr;
}
// ===== 全新智能消除检测系统 =====

function matches(b) {

  const lines = [];

  // 检测横向消除
  for(let y = 0; y < SIZE; y++) {

    let x = 0;

    while(x < SIZE) {

      const start = x;
      const value = b[y * SIZE + x];

      x++;

      while(
        x < SIZE &&
        b[y * SIZE + x] === value
      ) {
        x++;
      }

      if(
        value >= 0 &&
        value < CANDY_TYPES &&
        x - start >= 3
      ) {

        const cells = [];

        for(let k = start; k < x; k++) {
          cells.push(y * SIZE + k);
        }

        lines.push({
          cells: cells,
          dir: 0
        });

      }
    }
  }

  // 检测纵向消除
  for(let x = 0; x < SIZE; x++) {

    let y = 0;

    while(y < SIZE) {

      const start = y;
      const value = b[y * SIZE + x];

      y++;

      while(
        y < SIZE &&
        b[y * SIZE + x] === value
      ) {
        y++;
      }

      if(
        value >= 0 &&
        value < CANDY_TYPES &&
        y - start >= 3
      ) {

        const cells = [];

        for(let k = start; k < y; k++) {
          cells.push(k * SIZE + x);
        }

        lines.push({
          cells: cells,
          dir: 1
        });

      }
    }
  }

  return lines;
}

function playable(b,ice=[]) {
  // ===== 甜甜消消派对 智能棋盘系统 =====

// 检查指定位置是否形成消除
function hasMatchAt(b, i) {

  const type = b[i];

  if(type < 0 || type >= CANDY_TYPES) {
    return false;
  }

  const x = col(i);
  const y = row(i);

  let horizontal = 1;
  let vertical = 1;

  // 向左检查
  for(let k = x - 1; k >= 0; k--) {
    if(b[y * SIZE + k] !== type) break;
    horizontal++;
  }

  // 向右检查
  for(let k = x + 1; k < SIZE; k++) {
    if(b[y * SIZE + k] !== type) break;
    horizontal++;
  }

  // 向上检查
  for(let k = y - 1; k >= 0; k--) {
    if(b[k * SIZE + x] !== type) break;
    vertical++;
  }

  // 向下检查
  for(let k = y + 1; k < SIZE; k++) {
    if(b[k * SIZE + x] !== type) break;
    vertical++;
  }

  return horizontal >= 3 || vertical >= 3;
}


// 寻找所有可以消除的位置
function findMoves(b, ice = []) {

  const moves = [];
  const frozen = new Set(ice);

  for(let i = 0; i < TOTAL; i++) {

    for(const j of [i + 1, i + SIZE]) {

      if(!adjacent(i, j)) continue;

      if(frozen.has(i) || frozen.has(j)) {
        continue;
      }

      // 特殊糖果也可以交换
      if(b[i] >= 6 || b[j] >= 6) {
        moves.push([i, j]);
        continue;
      }

      if(b[i] === b[j]) continue;

      swap(b, i, j);

      const canMatch =
        hasMatchAt(b, i) ||
        hasMatchAt(b, j);

      swap(b, i, j);

      if(canMatch) {
        moves.push([i, j]);
      }

    }
  }

  return moves;
}


// 判断棋盘是否可以继续游戏
function playable(b, ice = []) {

  return findMoves(b, ice).length > 0;

}


// 生成铺满甜品的棋盘
function createCandyBoard() {

  const b = [];

  for(let i = 0; i < TOTAL; i++) {

    let n;

    do {

      n = candy();

    } while(

      (
        col(i) >= 2 &&
        b[i - 1] === n &&
        b[i - 2] === n
      )

      ||

      (
        row(i) >= 2 &&
        b[i - SIZE] === n &&
        b[i - SIZE * 2] === n
      )

    );

    b.push(n);

  }

  return b;
}


// 智能挑选消除机会更多的棋盘
function newBoard() {

  let bestBoard = null;
  let bestCount = -1;

  // 根据棋盘大小设置目标
  const targetMoves = SIZE >= 10 ? 20 : 12;

  for(let attempt = 0; attempt < 100; attempt++) {

    const board = createCandyBoard();

    const moveCount = findMoves(board).length;

    if(moveCount > bestCount) {

      bestCount = moveCount;
      bestBoard = board;

    }

    // 达到理想消除数量
    if(moveCount >= targetMoves) {

      return board;

    }

  }

  // 如果没有达到目标
  // 就选择消除机会最多的棋盘

  if(bestCount > 0) {

    return bestBoard;

  }

  // 防止生成无法操作的棋盘
  let board;

  do {

    board = createCandyBoard();

  } while(!playable(board));

  return board;

}
// ===== 智能刷新系统 2.0 =====

function refresh(r) {

  const original = r.board.slice();

  // 保存原来的特殊糖果
  const specials = original.filter(n => n >= 6);

  // 根据棋盘大小设置刷新目标
  const target = SIZE >= 10 ? 18 : 10;

  let bestBoard = null;
  let bestCount = -1;

  // 第一阶段：重新排列原有甜品

  for(let i = 0; i < 150; i++) {

    const board = shuffle(original.slice());

    // 不允许刷新后直接出现三连
    if(matches(board).length > 0) {
      continue;
    }

    const moves = findMoves(board, r.ice);

    if(moves.length === 0) {
      continue;
    }

    // 统计普通消除组合
    const normalMoves = moves.filter(
      ([a, b]) =>
        board[a] < CANDY_TYPES &&
        board[b] < CANDY_TYPES
    );

    const count = normalMoves.length;

    if(count > bestCount) {

      bestCount = count;
      bestBoard = board;

    }

    if(count >= target) {

      r.board = board;
      return;

    }

  }

  // 第二阶段：优化普通甜品分布
  // 保留所有特殊糖果

  for(let attempt = 0; attempt < 80; attempt++) {

    const board = createCandyBoard();

    const positions = shuffle(
      [...Array(TOTAL).keys()]
    );

    // 重新放置炸弹、火箭和彩虹糖
    specials.forEach((special, index) => {

      board[positions[index]] = special;

    });

    const moves = findMoves(board, r.ice);

    if(moves.length === 0) {
      continue;
    }

    const normalMoves = moves.filter(
      ([a, b]) =>
        board[a] < CANDY_TYPES &&
        board[b] < CANDY_TYPES
    );

    const count = normalMoves.length;

    if(count > bestCount) {

      bestCount = count;
      bestBoard = board;

    }

    if(count >= target) {
      break;
    }

  }

  // 使用消除机会最多的棋盘

  if(bestBoard !== null) {

    r.board = bestBoard;
    return;

  }

  // 极端情况下解除冰冻
  // 防止棋盘完全无法操作

  r.ice = [];

  const board = newBoard();

  const positions = shuffle(
    [...Array(TOTAL).keys()]
  );

  specials.forEach((special, index) => {

    board[positions[index]] = special;

  });

  r.board = board;

}

function player(name) {
  return {
    name:String(name||"小甜心").trim().slice(0,12)||"小甜心",
    token:crypto.randomBytes(18).toString("hex"),
    role:0,
    ready:false,
    score:0,
    energy:0,
    hammer:1,
    shuffle:1,
    double:0,
    freeze:0,
    turns:0,
    rematch:false
  };
}
function start(r) {
  for(const p of r.players) {
    Object.assign(p,{
      score:0,energy:0,hammer:1,shuffle:1,
      double:0,freeze:0,turns:0,rematch:false
    });
  }
  r.board=newBoard();
  r.phase="game";
  r.turn=rand(2);
  r.steps=2;
  r.limit=10;
  r.deadline=Date.now()+20000;
  r.ice=[];
  r.winner=null;
  r.message=r.players[r.turn].name+" 先手！";
  r.event++;
}
function nextTurn(r) {
  r.players[r.turn].turns++;
  if(r.players.every(p=>p.turns>=r.limit)) {
    if(r.players[0].score===r.players[1].score) {
      r.limit++;
      r.message="平局！进入加时赛";
    } else {
      r.phase="end";
      r.winner=r.players[0].score>r.players[1].score?0:1;
      r.message="对战结束";
      r.deadline=0;
      r.event++;
      return;
    }
  }
  r.turn=1-r.turn;
  r.steps=2;
  r.ice=[];
  const p=r.players[r.turn];
  if(p.freeze > 0) {

  r.ice = shuffle(
    [...Array(TOTAL).keys()]
  ).slice(0, 4);

  p.freeze = 0;

}
  if(!playable(r.board,r.ice)) refresh(r);
  r.deadline=Date.now()+20000;
  r.message="轮到 "+p.name+" 了！";
  r.event++;
}
function spend(r) {
  r.steps--;
  if(r.steps<=0) nextTurn(r);
  else r.deadline=Date.now()+20000;
}
function checkTime(r) {
  if(r.phase==="game" && Date.now()>=r.deadline) {
    r.message="超时，扣除1步";
    r.event++;
    spend(r);
    r.rev++;
  }
}
// ===== 甜品自动掉落补满系统 2.0 =====

function fall(b) {

  // 每一列单独处理
  for(let x = 0; x < SIZE; x++) {

    // 从棋盘最底部开始
    let dest = SIZE - 1;

    // 从下往上寻找剩余甜品
    for(let y = SIZE - 1; y >= 0; y--) {

      const index = y * SIZE + x;

      // 保留未被消除的甜品
      if(b[index] !== -1) {

        b[dest * SIZE + x] = b[index];

        dest--;

      }

    }

    // 自动生成新甜品
    // 将所有空白位置补满

    while(dest >= 0) {

      const index = dest * SIZE + x;

      b[index] = candy();

      dest--;

    }

  }

}

// ===== 大棋盘炸弹范围系统 =====

function around(i, radius) {

  const result = [];

  const centerX = col(i);
  const centerY = row(i);

  for(
    let y = centerY - radius;
    y <= centerY + radius;
    y++
  ) {

    for(
      let x = centerX - radius;
      x <= centerX + radius;
      x++
    ) {

      if(
        y >= 0 &&
        y < SIZE &&
        x >= 0 &&
        x < SIZE
      ) {

        result.push(y * SIZE + x);

      }

    }

  }

  return result;

}

function resolve(r,initial=[],preferred=-1,color=-1,paid=false) {
  const b=r.board;
  const p=r.players[r.turn];
  let seed=initial.slice();
  let combo=0;
  let total=0;
  let bonus=0;
  const doubled=paid && p.double>0;
  for(let safety=0;safety<100;safety++) {
    const lines=matches(b);
    if(!lines.length && !seed.length) break;
    combo++;
    const remove=new Set(seed);
    const make=new Map();
    const intersections=new Set();
    for(const h of lines.filter(l=>l.dir===0)) {
      for(const v of lines.filter(l=>l.dir===1)) {
        for(const i of h.cells) {
          if(v.cells.includes(i)) intersections.add(i);
        }
      }
    }
    for(const line of lines) {
      const cells=line.cells;
      cells.forEach(i=>remove.add(i));
      if(cells.length>=4) {
        bonus++;
        r.steps++;
      }
      const cross=cells.find(i=>intersections.has(i));
      if(cross!==undefined) {
        make.set(cross,6);
      } else if(cells.length>=4) {
        const target=cells.includes(preferred)
          ?preferred:cells[Math.floor(cells.length/2)];
        make.set(target,cells.length>=5?9:(line.dir===0?7:8));
      }
    }
    const activated=new Set();
    for(const i of remove) {
      if(!valid(i) || activated.has(i)) continue;
      const value=b[i];
      if(value<6) continue;
      activated.add(i);
      if(value===6) {
        around(i,1).forEach(j=>remove.add(j));
      }
      // ===== 横向糖果火箭 =====

if(value === 7) {

  for(let x = 0; x < SIZE; x++) {

    remove.add(row(i) * SIZE + x);

  }

}

// ===== 纵向糖果火箭 =====

if(value === 8) {

  for(let y = 0; y < SIZE; y++) {

    remove.add(y * SIZE + col(i));

  }

}
      if(value===9) {
        const target=color>=0 && color<6?color:candy();
        b.forEach((v,j)=>{
          if(v===target) remove.add(j);
        });
      }
    }
    r.ice=r.ice.filter(i=>
      !remove.has(i) &&
      ![...remove].some(j=>adjacent(i,j))
    );
    let count=0;
    for(const i of remove) {
      if(valid(i) && b[i]!==-1) {
        count++;
        b[i]=-1;
      }
    }
    for(const [i,type] of make) b[i]=type;
    const points=Math.round(
      count*10*Math.min(3,1+(combo-1)*0.5)*(doubled?2:1)
    );
    p.score+=points;
    total+=points;
    p.energy=Math.min(roles[p.role].cost,p.energy+count);
    fall(b);
    seed=[];
    color=-1;
    preferred=-1;
  }
  // ===== 智能检测消除机会 =====

const availableMoves = findMoves(b, r.ice);

// 统计普通甜品的消除组合
const normalMoves = availableMoves.filter(
  ([a, c]) =>
    b[a] < CANDY_TYPES &&
    b[c] < CANDY_TYPES
);

// 统计特殊糖果数量
const specialCount = b.filter(
  n => n >= 6
).length;

// 根据棋盘大小设置最低消除机会
const minimumMoves = SIZE >= 10 ? 8 : 5;

// 判断是否需要自动免费刷新
const autoRefresh =
  matches(b).length > 0 ||
  availableMoves.length === 0 ||
  (
    normalMoves.length < minimumMoves &&
    specialCount < 2
  );

// 自动刷新不扣步数
// 也不消耗玩家的免费刷新道具

if(autoRefresh) {

  refresh(r);

}

  if(doubled) p.double--;
  r.message="+"+total+" 分"+
    (combo>1?" · "+combo+"连击":"")+
    (bonus>0?" · +"+bonus+"步":"");
  r.event++;
}
function useSwap(r,a,b,free=false) {
  if(!valid(a)||!valid(b)||a===b) throw Error("请选择两个方块");
  if(!free&&!adjacent(a,b)) throw Error("只能交换相邻方块");
  if(r.ice.includes(a)||r.ice.includes(b)) throw Error("方块被冻结了");
  const board=r.board;
  const x=board[a];
  const y=board[b];
  if(free&&(x>=6||y>=6)) throw Error("请选择普通甜品");
  swap(board,a,b);
  if(x>=6||y>=6) {
    let targets=[];
    let color=-1;
    if(x===9&&y===9) {
    targets=[...Array(TOTAL).keys()];

    } else if(x===6&&y===6) {
      targets=[...new Set([...around(b,2),a])];
    } else {
      if(x>=6) targets.push(b);
      if(y>=6) targets.push(a);
      if(x===9&&y<6) {
        color=y;
        targets.push(a);
      }
      if(y===9&&x<6) {
        color=x;
        targets.push(b);
      }
    }
    resolve(r,targets,b,color,!free);
  } else {
    if(!matches(board).length&&!free) {
      swap(board,a,b);
      throw Error("这次交换不能消除哦");
    }
    resolve(r,[],b,-1,!free);
  }
  if(!free) spend(r);
}
function skill(r,p,data) {
  const role=roles[p.role];
  if(p.energy<role.cost) throw Error("技能能量不足");
  const a=data.a;
  const b=data.b;
  if([1,5].includes(p.role)) {
    if(!valid(a)||r.board[a]>=6||r.ice.includes(a)) {
      throw Error("请选择未冻结的普通甜品");
    }
  }
  if(p.role===3) {
    if(!valid(a)||!valid(b)||a===b||
       r.board[a]>=6||r.board[b]>=6||
       r.ice.includes(a)||r.ice.includes(b)) {
      throw Error("请选择两个普通甜品");
    }
  }
  p.energy=0;
  switch(p.role) {
    case 0:
      r.steps+=2;
      break;
    case 1:
      r.board[a]=6;
      break;
    case 2:
      p.double+=2;
      break;
    case 3:
      useSwap(r,a,b,true);
      break;
    case 4:
      r.players[1-r.turn].freeze=4;
      break;
    case 5:
      r.board[a]=9;
      break;
  }
  r.message=role.icon+" "+role.skill+"！";
  r.event++;
}
function action(r,id,d) {
  checkTime(r);
  const p=r.players[id];
  if(d.type==="role") {
    if(r.phase!=="lobby" || !Number.isInteger(d.role) ||
       d.role<0 || d.role>=roles.length) {
      throw Error("暂时不能选择角色");
    }
    p.role=d.role;
    p.ready=false;
    return;
  }
  if(d.type==="ready") {
    if(r.phase!=="lobby") throw Error("游戏已经开始");
    p.ready=!p.ready;
    if(r.players.length===2 && r.players.every(p=>p.ready)) start(r);
    return;
  }
  if(d.type==="again") {
    if(r.phase!=="end") throw Error("比赛尚未结束");
    p.rematch=true;
    if(r.players.every(p=>p.rematch)) start(r);
    return;
  }
  if(r.phase!=="game" || r.turn!==id) throw Error("还没轮到你哦");
  if(d.rev!==r.rev) throw Error("棋盘已更新，请重新操作");
  switch(d.type) {
    case "swap":
      useSwap(r,d.a,d.b);
      break;
    case "hammer":
      if(!p.hammer||!valid(d.a)) throw Error("小锤子已经用完");
      p.hammer--;
      resolve(r,[d.a]);
      break;
    case "shuffle":
      if(!p.shuffle) throw Error("刷新机会已用完");
      p.shuffle--;
      refresh(r);
      r.message=" 甜品重新排列！";
      r.event++;
      break;
    case "skill":
      skill(r,p,d);
      break;
    default:
      throw Error("未知操作");
  }
}
function view(r,id) {
  return {
    code:r.code,
    me:id,
    phase:r.phase,
    board:r.board,
    turn:r.turn,
    steps:r.steps,
    deadline:r.deadline,
    now:Date.now(),
    ice:r.ice,
    event:r.event,
    message:r.message,
    winner:r.winner,
    limit:r.limit,
    rev:r.rev,
    players:r.players.map(({token,...p})=>p)
  };
}
setInterval(()=>{
  for(const [code,r] of rooms) {
    checkTime(r);
    if(Date.now()-r.last>2*60*60*1000) rooms.delete(code);
  }
},250).unref();
const HTML=String.raw`<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport"
 content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>甜甜消消派对</title>
<style>
*{
 box-sizing:border-box;
 -webkit-tap-highlight-color:transparent
}
:root{
 --pink:#ff71a9;
 --dark:#795269;
 --cream:#fffaf5;
 --purple:#b595ed
}
body{
 margin:0;
 min-height:100dvh;
 color:var(--dark);
 font-family:"PingFang SC","Microsoft YaHei",sans-serif;
 background:
 radial-gradient(circle at 12% 8%,#fff8 0 8%,transparent 8.3%),
 radial-gradient(circle at 92% 20%,#fff7 0 12%,transparent 12.3%),
 linear-gradient(165deg,#ffdae9,#ffe9ee 45%,#e9dcff);
 overflow-x:hidden;
 text-align:center
}
body:before{
 content:"";
 position:fixed;
 inset:0;
 z-index:-1;
 background-image:radial-gradient(#ffffffa0 2px,transparent 2px);
 background-size:26px 26px;
 pointer-events:none
}
button,input{
 font:inherit;
 outline:none
}
button{
 cursor:pointer;
 border:none;
 color:inherit;
 transition:transform .15s,filter .15s
}
button:active{transform:scale(.94)}
button:disabled{opacity:.45;cursor:default}
.app{
 width:min(100%,470px);
 margin:auto;
 padding:14px;
 padding-bottom:max(24px,env(safe-area-inset-bottom))
}
.top{
 display:flex;
 align-items:center;
 justify-content:space-between;
 margin:4px 0 12px;
 font-size:13px;
 font-weight:800
}
.circle{
 background:#fff9;
 border:2px solid white;
 border-radius:50%;
 width:42px;
 height:42px;
 box-shadow:0 4px 0 #e9b8ce;
 font-size:20px
}
.hero{
 padding-top:4vh;
 position:relative
}
.ribbon{
 font-size:54px;
 line-height:1;
 animation:float 3s infinite ease-in-out
}
h1{
 font-size:clamp(34px,10vw,48px);
 letter-spacing:2px;
 margin:10px 0 4px;
 color:#ff649f;
 font-weight:1000;
 -webkit-text-stroke:1px white;
 text-shadow:0 4px #fff,0 7px #edacc9,0 10px 15px #e49abb66
}
.english{
 font-size:12px;
 letter-spacing:4px;
 color:#b988a6;
 font-weight:800;
 margin:12px
}
.mascots{
 font-size:clamp(54px,17vw,82px);
 margin:24px 0;
 filter:drop-shadow(0 8px 4px #bc789633);
 animation:float 4s infinite ease-in-out
}
.panel{
 border:3px solid white;
 border-radius:29px;
 background:#fffaf5eF;
 padding:20px;
 box-shadow:0 7px #efbfd3,0 15px 28px #cf88ab25;
 margin-bottom:18px
}
input{
 display:block;
 width:100%;
 background:#fff;
 border:2px solid #f3d7e4;
 padding:15px;
 text-align:center;
 border-radius:18px;
 color:var(--dark);
 margin:10px 0 15px;
 font-size:16px
}
input:focus{border-color:#ff9ec4}
.big{
 display:block;
 width:100%;
 padding:15px 12px;
 font-size:18px;
 font-weight:900;
 margin:14px 0;
 border-radius:22px;
 background:linear-gradient(#ff9bc5,#ff76ac);
 color:white;
 text-shadow:0 2px #df6497;
 box-shadow:0 6px #e56399,inset 0 2px 0 #ffcde2
}
.purple{
 background:linear-gradient(#cfbbff,#b59aef);
 box-shadow:0 6px #a386d6,inset 0 2px #e6daff;
 text-shadow:0 2px #9e7fd1
}
.small{
 padding:9px 14px;
 border-radius:15px;
 background:white;
 box-shadow:0 3px #eec9da;
 font-weight:800;
 font-size:13px
}
.sub{font-size:13px;opacity:.8}
h2{margin:8px 0 16px;font-size:22px}
.code{
 letter-spacing:5px;
 font-weight:1000;
 font-size:29px;
 color:#f36eaa;
 margin:10px
}
.players{
 display:flex;
 gap:9px;
 justify-content:center;
 align-items:stretch;
 margin-bottom:12px
}
.player{
 flex:1;
 min-width:0;
 border:3px solid white;
 border-radius:22px;
 padding:10px 5px;
 background:#ffedf4;
 box-shadow:0 4px #eebfd4
}
.player.other{
 background:#edf5ff;
 box-shadow:0 4px #c8d8f1
}
.player.active{
 border-color:#ff8bb7;
 box-shadow:0 0 0 3px #ffffff90,0 5px #ed9cbe
}
.avatar{font-size:38px;line-height:1.2}
.playername{
 font-size:13px;
 overflow:hidden;
 white-space:nowrap;
 text-overflow:ellipsis;
 font-weight:900
}
.score{
 font-size:21px;
 color:#e66c9a;
 font-weight:1000;
 margin:4px
}
.energy{
 height:9px;
 margin:6px 7px 3px;
 background:#e6dce9;
 border-radius:30px;
 overflow:hidden
}
.energy>div{
 height:100%;
 border-radius:inherit;
 background:linear-gradient(90deg,#67dbba,#b3f6d8);
 transition:width .3s
}
.roles{
 display:grid;
 grid-template-columns:repeat(3,1fr);
 gap:9px;
 margin:12px 0
}
.role{
 background:white;
 border:2px solid #f4d9e6;
 padding:10px 2px;
 border-radius:18px;
 font-size:13px;
 font-weight:800
}
.role.selected{
 border-color:#ff80b2;
 background:#ffe4ef;
 box-shadow:0 3px #efaccb
}
.role b{
 display:block;
 font-size:36px;
 margin-bottom:6px
}
.description{
 background:#f4edff;
 padding:12px;
 border-radius:16px;
 font-size:14px;
 line-height:1.7
}
.turn{
 border-radius:18px;
 background:#ffffffc0;
 padding:9px;
 margin:9px 0;
 font-size:15px;
 font-weight:900
}
.turn.mine{
 background:#ff87b4;
 color:white;
 box-shadow:0 4px #ec6da0
}
.status{
 display:flex;
 justify-content:space-between;
 align-items:center;
 padding:3px 7px;
 font-size:16px;
 font-weight:900
}
.timer{
 height:11px;
 padding:2px;
 background:#fff;
 border-radius:20px;
 margin:6px 0 10px
}
#timebar{
 background:linear-gradient(90deg,#8ee5c7,#ffc8dc);
 height:100%;
 border-radius:20px;
 transition:width .2s linear
}
.boardFrame{
 background:linear-gradient(145deg,#fff,#ffe8f2);
 position:relative;
 padding:8px;
 border:3px solid white;
 border-radius:24px;
 box-shadow:0 6px #dca7c3,0 12px 20px #c580a33b
}
.board{
 display:grid;
 grid-template-columns:repeat(8,1fr);
 gap:3px;
 background:#edbfd8;
 border-radius:15px;
 padding:4px;
 touch-action:none;
 user-select:none;
 -webkit-user-select:none
}
.cell{
 display:flex;
 align-items:center;
 justify-content:center;
 position:relative;
 aspect-ratio:1;
 min-width:0;
 font-size:clamp(21px,7.3vw,33px);
 border-radius:10px;
 background:#fff1f8;
 box-shadow:inset 0 -3px #eac9dc88;
 transition:background .12s,transform .12s;
 cursor:pointer
}
.cell:nth-child(odd){background:#fff8fb}
.cell span{
 pointer-events:none;
 filter:drop-shadow(0 2px 1px #9d425733);
 line-height:1
}
.cell.sel{
 background:#fff4a8;
 box-shadow:inset 0 0 0 3px #ffb44f;
 transform:scale(1.08);
 z-index:2
}
.cell.special{
 background:linear-gradient(145deg,#fff7c8,#ffdb95)
}
.cell.changed span{
 animation:pop .35s cubic-bezier(.2,.9,.4,1.4)
}
.cell.ice:after{
 content:"❄️";
 position:absolute;
 inset:0;
 display:flex;
 justify-content:center;
 align-items:center;
 font-size:20px;
 background:#a9e6ff8a;
 border:2px solid #83cdf6;
 border-radius:10px
}
.cell.target{
 box-shadow:inset 0 0 0 2px #ff89ac;
 animation:pulse 1.2s infinite
}
.tools{
 display:flex;
 justify-content:space-evenly;
 gap:12px;
 margin:17px 2px 10px
}
.tool{
 flex:1;
 padding:9px 3px;
 border-radius:20px;
 background:#fffaf5;
 border:2px solid white;
 box-shadow:0 5px #e8b9ce;
 font-size:12px;
 font-weight:900
}
.tool b{
 display:block;
 font-size:30px;
 padding-bottom:4px
}
.tool.skill{background:#eee4ff}
.tool.full{
 background:#ffe899;
 box-shadow:0 5px #f0bd65;
 animation:pulse 1.2s infinite
}
.tool.chosen{outline:3px solid #ff83b2}
.message{
 font-size:14px;
 font-weight:800;
 min-height:22px;
 color:#b36091;
 padding:6px
}
.toast{
 position:fixed;
 z-index:100;
 bottom:15%;
 left:50%;
 transform:translate(-50%,15px);
 opacity:0;
 background:#795269ed;
 color:white;
 padding:13px 20px;
 border-radius:22px;
 max-width:90vw;
 white-space:nowrap;
 pointer-events:none;
 transition:.2s;
 font-weight:800
}
.toast.show{
 opacity:1;
 transform:translate(-50%,0)
}
.popup{
 position:fixed;
 inset:0;
 background:#89516d66;
 display:flex;
 align-items:center;
 justify-content:center;
 z-index:50;
 padding:24px
}
.popup .panel{
 width:min(100%,380px);
 max-height:83vh;
 overflow:auto;
 background:#fffaf5
}
.rules{
 text-align:left;
 line-height:1.9;
 font-size:14px
}
.spark{
 position:fixed;
 pointer-events:none;
 z-index:90;
 font-size:23px;
 animation:spark .8s forwards
}
.foot{
 font-size:12px;
 color:#b58ba3;
 padding:20px
}
@keyframes float{
 0%,100%{transform:translateY(0)}
 50%{transform:translateY(-8px)}
}
@keyframes pop{
 0%{transform:translateY(-13px) scale(.4);opacity:.4}
 70%{transform:scale(1.12)}
 100%{transform:scale(1)}
}
@keyframes pulse{
 50%{transform:scale(1.035);filter:brightness(1.08)}
}
@keyframes spark{
 from{transform:translate(0,0) scale(.5);opacity:1}
 to{transform:translate(var(--x),var(--y)) scale(1.2);opacity:0}
}
</style>
</head>
<body>
<div id="app" class="app"></div>
<div id="toast" class="toast"></div>
<div id="modal"></div>
<script>
const $=id=>document.getElementById(id);
const roles=[
 ["","奶糖兔","甜蜜时光",50,"立即增加2个额外步数"],
 ["","橘子猫","喵喵爆弹",40,"选择一个普通甜品放置炸弹"],
 ["","布丁熊","蜂蜜派对",45,"接下来2次有效交换获得双倍分数"],
 ["🦊","桃桃狐","桃花魔法",30,"任意交换两个普通甜品，不限距离"],
 ["","冰企鹅","冰雪降临",40,"对手下回合冻结4个方块"],
 ["🦄","独角兽","星光奇迹",60,"选择一个位置生成彩虹糖"]
];
const candies=["","","🧁","","","","","","",""];
let state=null;
let token=sessionStorage.getItem("sweetToken")||"";
let code=sessionStorage.getItem("sweetCode")||"";
let selected=-1;
let mode="";
let busy=false;
let polling=false;
let sound=true;
let audio;
let toastTimer;
let offset=0;
let pointer=null;
let lastEvent=-1;
let lastBoard=[];
let renderedRev=-1;
const invite=new URLSearchParams(location.search).get("room")||"";
function esc(s){
 return String(s).replace(/[&<>"']/g,c=>
  ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]
 );
}
function toast(text){
 $("toast").textContent=text;
 $("toast").classList.add("show");
 clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>$("toast").classList.remove("show"),1800);
}
function beep(freq=620){
 if(!sound)return;
 try{
  audio=audio||new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state==="suspended")audio.resume();
  const o=audio.createOscillator();
  const g=audio.createGain();
  o.type="sine";
  o.frequency.value=freq;
  g.gain.setValueAtTime(.055,audio.currentTime);
  g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.16);
  o.connect(g);
  g.connect(audio.destination);
  o.start();
  o.stop(audio.currentTime+.18);
 }catch(e){}
}
function sparkle(){
 const b=$("board");
 if(!b)return;
 const rect=b.getBoundingClientRect();
 for(let i=0;i<10;i++){
  const s=document.createElement("div");
  s.className="spark";
  s.textContent=["✨","⭐","","✦"][Math.floor(Math.random()*4)];
  s.style.left=(rect.left+Math.random()*rect.width)+"px";
  s.style.top=(rect.top+Math.random()*rect.height)+"px";
  s.style.setProperty("--x",(Math.random()*100-50)+"px");
  s.style.setProperty("--y",(-35-Math.random()*60)+"px");
  document.body.appendChild(s);
  setTimeout(()=>s.remove(),850);
 }
}
function topbar(label){
 return '<div class="top">'+
 '<button class="circle" onclick="toggleSound()" id="sound">'+
 (sound?"":"")+'</button>'+
 '<span>'+label+'</span>'+
 '<button class="circle" onclick="rules()"></button></div>';
}
function toggleSound(){
 sound=!sound;
 $("sound").textContent=sound?"":"";
 if(sound)beep();
}
function rules(){
 $("modal").innerHTML=
 '<div class="popup"><div class="panel">'+
 '<h2> 游戏规则</h2>'+
 '<div class="rules">'+
 ' 交换相邻甜品，三个相同即可消除。<br>'+
 ' 每人每回合2步，每步20秒。<br>'+
 '✨ 四连及以上额外奖励1步。<br>'+
 ' 四连生成整行或整列火箭。<br>'+
 ' L型或T型生成范围炸弹。<br>'+
 ' 五连生成彩虹糖。<br>'+
 '🪄 特殊方块与相邻方块交换即可触发。<br>'+
 ' 每人每局可以免费敲碎一次。<br>'+
 ' 每人每局可以免费刷新一次。<br>'+
 '⚡ 消除甜品积攒技能能量。<br>'+
 ' 每人完成10回合后比分数，平局加赛。'+
 '</div><button class="big" onclick="closeModal()">知道啦</button>'+
 '</div></div>';
}
function closeModal(){$("modal").innerHTML=""}
function home(){
 state=null;
 $("app").innerHTML=topbar("SWEET CANDY PARTY")+
 '<div class="hero">'+
 '<div class="ribbon"></div>'+
 '<h1>甜甜消消派对</h1>'+
 '<div class="english">SWEET CANDY PARTY</div>'+
 '<div class="mascots"></div></div>'+
 '<div class="panel">'+
 '<b>今天也要甜甜的呀！</b>'+
 '<input id="name" maxlength="12" placeholder="请输入你的昵称" value="'+
 esc(localStorage.getItem("sweetName")||"")+'">'+
 '<button class="big" onclick="enter(true)">♡ 创建好友房间</button>'+
 '<div class="sub">或者输入好友的房间号</div>'+
 '<input id="room" type="text" inputmode="numeric" maxlength="6" '+
 'placeholder="6位房间号" value="'+esc(invite)+'">'+
 '<button class="big purple" onclick="enter(false)"> 加入好友房间</button>'+
 '</div><div class="foot">  🧁   <br><br>和好朋友一起享受甜蜜时光</div>';
}
async function api(data){
 const res=await fetch("/api",{
  method:"POST",
  headers:{"Content-Type":"application/json"},
  body:JSON.stringify(data)
 });
 const out=await res.json();
 if(!out.ok)throw Error(out.error||"连接失败");
 return out;
}
async function enter(create){
 if(busy)return;
 beep();
 const name=$("name").value.trim()||"小甜心";
 const id=$("room").value.trim();
 if(!create&&!/^\d{6}$/.test(id)){
  toast("请输入6位房间号");
  return;
 }
 busy=true;
 try{
  const out=await api({
   type:create?"create":"join",
   code:id,
   name:name
  });
  token=out.token;
  code=out.state.code;
  localStorage.setItem("sweetName",name);
  sessionStorage.setItem("sweetToken",token);
  sessionStorage.setItem("sweetCode",code);
  renderedRev=-1;
  lastBoard=[];
  lastEvent=-1;
  update(out.state);
 }catch(e){toast(e.message)}
 finally{busy=false}
}
async function act(type,data={}){
 if(busy||!state)return;
 busy=true;
 const current=code;
 beep(530);
 try{
  const out=await api({
    ...data,type,token,code,rev:state.rev
  });
  if(code!==current)return;
  selected=-1;
  mode="";
  update(out.state);
 }catch(e){
  toast(e.message);
  selected=-1;
  mode="";
  if(state&&state.phase==="game")paintSelection();
 }finally{
  busy=false;
 }
}
async function poll(){
 if(!token||!code||busy||polling)return;
 polling=true;
 const current=code;
 try{
  const out=await api({type:"state",code,token});
  if(code===current)update(out.state);
 }catch(e){
  if(e.message.includes("房间不存在")||e.message.includes("身份无效")){
   leave(false);
   toast(e.message);
  }
 }finally{polling=false}
}
function update(s){
 if(state&&state.code===s.code&&state.rev>s.rev)return;
 offset=s.now-Date.now();
 if(state&&renderedRev===s.rev)return;
 const old=state;
 state=s;
 renderedRev=s.rev;
 if(!old||old.turn!==s.turn||old.phase!==s.phase){
   selected=-1;
   mode="";
 }
 if(s.phase==="lobby")lobby();
 if(s.phase==="game")game();
 if(s.phase==="end")end();
 if(lastEvent!==-1&&lastEvent!==s.event&&s.phase==="game"){
   beep(760);
   setTimeout(()=>beep(920),80);
   sparkle();
 }
 lastEvent=s.event;
}
function leave(ask=true){
 if(ask&&!confirm("确定返回首页吗？当前房间不会自动结束。"))return;
 token="";
 code="";
 renderedRev=-1;
 lastEvent=-1;
 lastBoard=[];
 sessionStorage.removeItem("sweetToken");
 sessionStorage.removeItem("sweetCode");
 home();
}
async function share(){
 const url=location.origin+location.pathname+"?room="+code;
 try{
  if(navigator.share){
   await navigator.share({
    title:"甜甜消消派对",
    text:"来和我一起玩消消乐！房间号："+code,
    url
   });
  }else{
   await navigator.clipboard.writeText(url);
   toast("邀请链接已复制！");
  }
 }catch(e){
  if(e.name!=="AbortError")prompt("复制链接发送给朋友",url);
 }
}
function playerCard(p,i,inGame=false){
 if(!p){
  return '<div class="player other"><div class="avatar"></div>'+
  '<div class="playername">等待好友加入</div><br>...</div>';
 }
 const role=roles[p.role];
 const active=inGame&&state.turn===i;
 return '<div class="player '+(i!==state.me?"other ":"")+
  (active?"active":"")+'">'+
  '<div class="avatar">'+role[0]+'</div>'+
  '<div class="playername">'+esc(p.name)+(i===state.me?" · 我":"")+'</div>'+
  (inGame?
   '<div class="score">⭐ '+p.score+'</div>'+
   '<div class="energy"><div style="width:'+
   Math.min(100,p.energy/role[3]*100)+'%"></div></div>'+
   '<div class="sub">⚡ '+p.energy+'/'+role[3]+
   (p.double?" · ×2":"")+'</div>'
   :
   '<div class="sub">'+role[1]+'</div>'+
   '<div style="margin-top:8px;font-weight:bold;color:'+
   (p.ready?"#47b998":"#bd91aa")+'">'+
   (p.ready?"✓ 已准备":"等待准备")+'</div>')+
   '</div>';
}
function lobby(){
 const me=state.players[state.me];
 const role=roles[me.role];
 $("app").innerHTML=
 topbar(" 好友房间")+
 '<div class="panel">'+
 '<div class="sub">分享房间号给朋友</div>'+
 '<div class="code">'+state.code+'</div>'+
 '<button class="small" onclick="share()"> 发送邀请链接</button>'+
 '</div>'+
 '<div class="players">'+
 playerCard(state.players[0],0)+
 playerCard(state.players[1],1)+
 '</div>'+
 '<div class="panel">'+
 '<b>♡ 选择你的甜心伙伴 ♡</b>'+
 '<div class="roles">'+
 roles.map((r,i)=>
  '<button class="role '+(i===me.role?"selected":"")+
  '" onclick="act(\'role\',{role:'+i+'})">'+
  '<b>'+r[0]+'</b>'+r[1]+'</button>'
 ).join("")+
 '</div>'+
 '<div class="description"><b>'+role[0]+" "+role[2]+'</b><br>'+
 role[4]+'<br>⚡ 需要 '+role[3]+' 点能量</div>'+
 '<button class="big" onclick="act(\'ready\')">'+
 (me.ready?"取消准备":" 我准备好啦")+'</button>'+
 '<div class="sub">两个人都准备好后自动开始</div>'+
 '</div>'+
 '<button class="small" onclick="leave()">返回首页</button>';
}
function game(){
 const s=state;
 const me=s.players[s.me];
 const mine=s.turn===s.me;
 const role=roles[me.role];
 const full=me.energy>=role[3];
 const round=Math.min(...s.players.map(p=>p.turns))+1;
 $("app").innerHTML=
 topbar(" 第 "+round+" / "+s.limit+" 回合")+
 '<div class="players">'+
 playerCard(s.players[0],0,true)+
 playerCard(s.players[1],1,true)+
 '</div>'+
 '<div class="turn '+(mine?"mine":"")+'">'+
 (mine?" 现在是你的回合！":"☁️ 对方正在思考…")+'</div>'+
 '<div class="status"><span> 剩余 '+s.steps+' 步</span>'+
 '<span id="clock">⏳ 20 秒</span></div>'+
 '<div class="timer"><div id="timebar"></div></div>'+
 '<div class="boardFrame"><div id="board" class="board"></div></div>'+
 '<div class="tools">'+
 '<button class="tool" '+(!mine||!me.shuffle?"disabled":"")+
 ' onclick="act(\'shuffle\')"><b></b>刷新 ×'+me.shuffle+'</button>'+
 '<button id="skill" class="tool skill '+(full?"full":"")+'" '+
 (!mine||!full?"disabled":"")+' onclick="useSkill()">'+
 '<b>'+role[0]+'</b>'+role[2]+'</button>'+
 '<button id="hammer" class="tool" '+(!mine||!me.hammer?"disabled":"")+
 ' onclick="chooseMode(\'hammer\')"><b></b>敲碎 ×'+me.hammer+'</button>'+
 '</div>'+
 '<div class="message" id="message">'+esc(s.message)+'</div>'+
 '<div class="sub">房间 '+s.code+' · '+role[1]+' · '+role[4]+'</div>';
 // ===== 甜甜消消派对 2.0 =====
// 自动适配大棋盘

const board = $("board");

// 根据服务器发来的棋盘自动计算大小

const boardSize = Math.sqrt(s.board.length);

const totalCells = s.board.length;

// 自动设置棋盘列数

board.style.gridTemplateColumns =
  "repeat(" + boardSize + ", minmax(0, 1fr))";

// 减少甜品之间的间距

board.style.gap =
  boardSize >= 10 ? "1px" : "2px";

board.style.padding = "3px";

// 生成所有甜品

for(let i = 0; i < totalCells; i++) {

  const el = document.createElement("div");

  const n = s.board[i];

  el.className =
    "cell" +
    (n >= 6 ? " special" : "") +
    (s.ice.includes(i) ? " ice" : "") +
    (
      lastBoard.length &&
      lastBoard[i] !== n
        ? " changed"
        : ""
    );

  el.dataset.i = i;

  // 自动适配甜品大小

  if(boardSize >= 10) {

    el.style.fontSize = "min(7.2vw, 42px)";
    el.style.borderRadius = "7px";

  } else {

    el.style.fontSize = "min(9vw, 48px)";
    el.style.borderRadius = "9px";

  }

  // 显示甜品和特殊糖果

  const icon = document.createElement("span");

  icon.textContent = candies[n];

  if(n === 7) {
    icon.style.transform = "rotate(45deg)";
  }

  if(n === 8) {
    icon.style.transform = "rotate(-45deg)";
  }

  el.appendChild(icon);

  board.appendChild(el);

}

lastBoard = s.board.slice();


// ===== 手机手指滑动系统 =====

board.addEventListener("pointerdown", e => {

  if(!state || state.turn !== state.me || busy) {
    return;
  }

  const el = e.target.closest(".cell");

  if(!el) return;

  e.preventDefault();

  pointer = {

    i: Number(el.dataset.i),

    x: e.clientX,

    y: e.clientY,

    id: e.pointerId

  };

  board.setPointerCapture(e.pointerId);

});


// ===== 四方向滑动交换 =====

board.addEventListener("pointerup", e => {

  if(!pointer || pointer.id !== e.pointerId) {
    return;
  }

  const p = pointer;

  pointer = null;

  const dx = e.clientX - p.x;
  const dy = e.clientY - p.y;

  // 自动适配滑动灵敏度

  const cellWidth =
    board.clientWidth / boardSize;

  const swipeDistance =
    Math.max(9, cellWidth * 0.28);

  if(
    !mode &&
    Math.max(
      Math.abs(dx),
      Math.abs(dy)
    ) > swipeDistance
  ) {

    let j = p.i;

    // 左右滑动

    if(Math.abs(dx) > Math.abs(dy)) {

      if(
        dx > 0 &&
        p.i % boardSize < boardSize - 1
      ) {

        j++;

      }

      if(
        dx < 0 &&
        p.i % boardSize > 0
      ) {

        j--;

      }

    } else {

      // 上下滑动

      if(
        dy > 0 &&
        p.i < totalCells - boardSize
      ) {

        j += boardSize;

      }

      if(
        dy < 0 &&
        p.i >= boardSize
      ) {

        j -= boardSize;

      }

    }

    if(j !== p.i) {

      selected = -1;

      act("swap", {

        a: p.i,
        b: j

      });

      return;

    }

  }

  // 普通点击操作

  selectCell(p.i);

});


// 取消触摸

board.addEventListener("pointercancel", () => {

  pointer = null;

});

paintSelection();

tick();

}

function paintSelection(){
 const b=$("board");
 if(!b)return;
 [...b.children].forEach((el,i)=>{
  el.classList.toggle("sel",selected===i);
  el.classList.toggle("target",!!mode&&selected!==i);
 });
 $("hammer").classList.toggle("chosen",mode==="hammer");
 $("skill").classList.toggle("chosen",mode==="skill");
 $("message").textContent=
 mode==="hammer"?" 点击要敲碎的甜品":
 mode==="skill"?"🪄 请选择技能目标":
 state.message;
}
function chooseMode(next){
 mode=mode===next?"":next;
 selected=-1;
 paintSelection();
}
function useSkill(){
 const p=state.players[state.me];
 if([1,3,5].includes(p.role))chooseMode("skill");
 else act("skill");
}
function selectCell(i){
 if(busy||state.turn!==state.me)return;
 if(mode==="hammer"){
  act("hammer",{a:i});
  return;
 }
 if(mode==="skill"){
  const role=state.players[state.me].role;
  if(role===3){
   if(selected<0){
    selected=i;
    paintSelection();
   }else if(selected===i){
    selected=-1;
    paintSelection();
   }else{
    act("skill",{a:selected,b:i});
   }
  }else{
   act("skill",{a:i});
  }
  return;
 }
 if(state.ice.includes(i)){
  toast("❄️ 先消除冰块旁边的甜品");
  return;
 }
 if(selected===i)selected=-1;
 else if(selected<0)selected=i;
 else{
  const a=selected;
  const side = Math.sqrt(state.board.length);

const dist =
  Math.abs(a % side - i % side) +
  Math.abs(
    Math.floor(a / side) -
    Math.floor(i / side)
  );

  if(dist===1){
   act("swap",{a,b:i});
   return;
  }
  selected=i;
 }
 beep(450);
 paintSelection();
}
function tick(){
 if(!state||state.phase!=="game"||!$("clock"))return;
 const ms=Math.max(0,state.deadline-Date.now()-offset);
 const sec=Math.ceil(ms/1000);
 $("clock").textContent="⏳ "+sec+" 秒";
 $("clock").style.color=sec<=5?"#ef466a":"";
 $("timebar").style.width=Math.min(100,ms/200)+"%";
 if(sec<=5){
  $("timebar").style.background="#ff668b";
 }
}
function end(){
 const me=state.players[state.me];
 const win=state.winner===state.me;
 $("app").innerHTML=
 topbar("甜蜜对战结算")+
 '<div class="hero">'+
 '<div style="font-size:85px">'+(win?"":"")+'</div>'+
 '<h1>'+(win?"你赢啦！":"下次加油")+'</h1>'+
 '<div class="mascots">'+roles[me.role][0]+'</div></div>'+
 '<div class="panel">'+
 '<h2> 最终比分</h2>'+
 '<div class="players">'+
 state.players.map((p,i)=>
 '<div class="player '+(i!==state.me?"other":"")+'">'+
 '<div class="avatar">'+roles[p.role][0]+'</div>'+
 '<b>'+esc(p.name)+'</b>'+
 '<div class="score">'+p.score+'</div>'+
 (i===state.winner?" 获胜":"")+'</div>'
 ).join("")+'</div>'+
 '<button class="big" onclick="act(\'again\')" '+
 (me.rematch?"disabled":"")+'>'+
 (me.rematch?"等待好友同意…":" 再来一局")+'</button>'+
 '<button class="big purple" onclick="leave(false)">返回首页</button>'+
 '</div>';
 if(win)beep(1000);
}
home();
if(token&&code){
 if(invite&&invite!==code)leave(false);
 else poll();
}
setInterval(poll,700);
setInterval(tick,100);
</script>
</body>
</html>`;
const server=http.createServer(async(req,res)=>{
  function json(data,status=200) {
    res.writeHead(status,{
      "Content-Type":"application/json; charset=utf-8",
      "Cache-Control":"no-store"
    });
    res.end(JSON.stringify(data));
  }
  if(req.method==="GET" && req.url.split("?")[0]==="/") {
    res.writeHead(200,{
      "Content-Type":"text/html; charset=utf-8",
      "Cache-Control":"no-store"
    });
    res.end(HTML.replace("</head>", `
<style>

/* 奶油风大棋盘升级 */

.app{
  width:100%;
  max-width:600px;
  padding:6px;
  margin:0 auto;
}

.boardFrame{
  width:calc(100% + 10px);
  margin-left:-5px;
  margin-right:-5px;
  padding:4px;
  border:3px solid white;
  border-radius:18px;
  background:linear-gradient(
    145deg,
    #fff9fc,
    #ffcae1
  );
  box-shadow:
    0 5px 0 #e9a8c6,
    0 12px 24px #d885ac40;
}

.board{
  width:100%;
  gap:2px;
  padding:3px;
  border-radius:13px;
  background:#efbfd8;
}

.cell{
  width:100%;
  aspect-ratio:1;
  padding:0;
  margin:0;
  border-radius:9px;
  font-size:min(9vw,48px);
  background:linear-gradient(
    145deg,
    #ffffff,
    #ffe5f0
  );
  box-shadow:
    inset 0 2px 3px #ffffff,
    inset 0 -3px 3px #edbfd6;
}

.cell:nth-child(odd){
  background:linear-gradient(
    145deg,
    #fffdfd,
    #ffedf5
  );
}

.cell span{
  line-height:1;
  filter:drop-shadow(
    0 2px 2px #b7658240
  );
}

.cell.sel{
  background:#fff3a8;
  box-shadow:
    inset 0 0 0 3px #ffb345,
    0 0 12px #ffdf75;
  transform:scale(1.08);
  animation:selectedCandy .7s infinite;
}

@keyframes selectedCandy{
  0%,100%{
    transform:scale(1);
  }
  50%{
    transform:scale(1.1);
  }
}

.cell.special{
  background:linear-gradient(
    145deg,
    #fff8c4,
    #ffce79
  );
  box-shadow:
    inset 0 0 8px white,
    0 0 8px #ffdc70;
  animation:specialGlow 1.2s infinite;
}

@keyframes specialGlow{
  0%,100%{
    filter:brightness(1);
  }
  50%{
    filter:brightness(1.18);
  }
}

.cell.changed span{
  animation:candyDrop .4s cubic-bezier(
    .2,.9,.4,1.4
  );
}

@keyframes candyDrop{
  0%{
    translate:0 -25px;
    scale:.4;
    opacity:0;
  }
  65%{
    translate:0 3px;
    scale:1.12;
    opacity:1;
  }
  85%{
    translate:0 -3px;
    scale:.96;
  }
  100%{
    translate:0 0;
    scale:1;
  }
}

.players{
  gap:8px;
  margin-bottom:8px;
}

.player{
  padding:7px 4px;
  border-radius:20px;
}

.avatar{
  font-size:32px;
}

.score{
  font-size:20px;
  margin:2px;
}

.turn{
  margin:8px 0;
  padding:7px;
}

.tools{
  margin:15px 5px 8px;
  gap:10px;
}

.tool{
  padding:8px 3px;
  border-radius:18px;
}

.tool b{
  font-size:30px;
}

.timer{
  margin:5px 0 8px;
}

</style>
</head>
`));

    return;
  }
  if(req.method!=="POST" || req.url!=="/api") {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  try {
    let raw="";
    req.setEncoding("utf8");
    for await(const chunk of req) {
      raw+=chunk;
      if(raw.length>5000) throw Error("请求过大");
    }
    const d=JSON.parse(raw);
    if(d.type==="create") {
      if(rooms.size>=2000) throw Error("服务器房间已满");
      let code;
      do {
        code=String(crypto.randomInt(100000,1000000));
      } while(rooms.has(code));
      const p=player(d.name);
      const r={
        code,
        phase:"lobby",
        players:[p],
        board:[],
        turn:0,
        steps:2,
        deadline:0,
        ice:[],
        event:0,
        message:"",
        winner:null,
        limit:10,
        rev:1,
        last:Date.now()
      };
      rooms.set(code,r);
      json({ok:true,token:p.token,state:view(r,0)});
      return;
    }
    const r=rooms.get(String(d.code));
    if(!r) throw Error("房间不存在或已经过期");
    if(d.type==="join") {
      if(r.players.length>=2) throw Error("这个房间已经满啦");
      if(r.phase!=="lobby") throw Error("游戏已经开始");
      const p=player(d.name);
      r.players.push(p);
      r.rev++;
      r.last=Date.now();
      json({ok:true,token:p.token,state:view(r,1)});
      return;
    }
    const id=r.players.findIndex(p=>p.token===d.token);
    if(id<0) throw Error("身份无效，请重新加入");
    r.last=Date.now();
    checkTime(r);
    if(d.type!=="state") {
      action(r,id,d);
      r.rev++;
    }
    json({ok:true,state:view(r,id)});
  } catch(e) {
    json({ok:false,error:e.message||"游戏操作失败"},400);
  }
});
server.listen(PORT,"0.0.0.0",()=>{
  console.log("甜甜消消派对已启动！");
  console.log("http://localhost:"+PORT);
});
