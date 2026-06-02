const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next');
const nextCtx = nextCanvas.getContext('2d');

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

ctx.scale(1,1);
nextCtx.scale(1,1);

// Tetromino colors (indexes 1..7) mapped to user's palette
const colors = [null,'#437F97','#3A5867','#303036','#5A622D','#849324','#C2A31A','#FFB30F'];

function createMatrix(w,h){
	const m = [];
	while(h--) m.push(new Array(w).fill(0));
	return m;
}

const arena = createMatrix(COLS, ROWS);

function drawMatrix(matrix, offset, context, blockSize=BLOCK){
	matrix.forEach((row,y)=>{
		row.forEach((value,x)=>{
			if(value){
				context.fillStyle = colors[value];
				context.fillRect((x+offset.x)*blockSize, (y+offset.y)*blockSize, blockSize-1, blockSize-1);
			}
		});
	});
}

function draw(){
	ctx.fillStyle = '#000';
	ctx.fillRect(0,0,canvas.width,canvas.height);
	drawMatrix(arena, {x:0,y:0}, ctx);
	drawMatrix(player.matrix, player.pos, ctx);
}

function collide(arena, player){
	const m = player.matrix;
	const o = player.pos;
	for(let y=0;y<m.length;y++){
		for(let x=0;x<m[y].length;x++){
			if(m[y][x] !== 0 && (arena[y+o.y] && arena[y+o.y][x+o.x]) !== 0){
				return true;
			}
		}
	}
	return false;
}

function merge(arena, player){
	player.matrix.forEach((row,y)=>{
		row.forEach((value,x)=>{
			if(value) arena[y+player.pos.y][x+player.pos.x] = value;
		});
	});
}

function rotate(matrix, dir){
	for(let y=0;y<matrix.length;y++){
		for(let x=0;x<y;x++){
			[matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
		}
	}
	if(dir > 0) matrix.forEach(row => row.reverse()); else matrix.reverse();
}

function playerRotate(dir){
	const pos = player.pos.x;
	let offset = 1;
	rotate(player.matrix, dir);
	while(collide(arena, player)){
		player.pos.x += offset;
		offset = -(offset + (offset>0?1:-1));
		if(offset > player.matrix[0].length){
			rotate(player.matrix, -dir);
			player.pos.x = pos;
			return;
		}
	}
}

function playerDrop(){
	player.pos.y++;
	if(collide(arena, player)){
		player.pos.y--;
		merge(arena, player);
		sweep();
		playerReset();
		updateScore();
	}
	dropCounter = 0;
}

function playerMove(dir){
	player.pos.x += dir;
	if(collide(arena, player)) player.pos.x -= dir;
}

function sweep(){
	let rowCount = 0;
	outer: for(let y = arena.length -1; y>=0; y--){
		for(let x=0;x<arena[y].length;x++){
			if(arena[y][x] === 0) continue outer;
		}
		const row = arena.splice(y,1)[0].fill(0);
		arena.unshift(row);
		y++;
		rowCount++;
	}
	if(rowCount){
		player.score += (rowCount * 10) * rowCount;
		player.lines += rowCount;
		if(player.lines >= player.level * 10){
			player.level++;
			dropInterval *= 0.9;
		}
	}
}

function playerReset(){
	const pieces = 'TJLOSZI';
	player.matrix = createPiece(pieces[(pieces.length * Math.random()) | 0]);
	player.pos.y = 0;
	player.pos.x = (COLS / 2 | 0) - (player.matrix[0].length / 2 | 0);
	if(collide(arena, player)){
		arena.forEach(row => row.fill(0));
		running = false;
		alert('Game Over — Score: ' + player.score);
	}
}

function createPiece(type){
	switch(type){
		case 'T': return [[0,0,0],[1,1,1],[0,1,0]].map(r=>r.slice());
		case 'J': return [[2,0,0],[2,2,2],[0,0,0]].map(r=>r.slice());
		case 'L': return [[0,0,3],[3,3,3],[0,0,0]].map(r=>r.slice());
		case 'O': return [[4,4],[4,4]].map(r=>r.slice());
		case 'S': return [[0,5,5],[5,5,0],[0,0,0]].map(r=>r.slice());
		case 'Z': return [[6,6,0],[0,6,6],[0,0,0]].map(r=>r.slice());
		case 'I': return [[0,7,0,0],[0,7,0,0],[0,7,0,0],[0,7,0,0]].map(r=>r.slice());
	}
}

function updateScore(){
	document.getElementById('score').textContent = player.score;
	document.getElementById('level').textContent = player.level;
}

function drawNext(){
	nextCtx.clearRect(0,0,nextCanvas.width,nextCanvas.height);
	const size = 20;
	const px = 2;
	player.matrix.forEach((row,y)=>{
		row.forEach((v,x)=>{
			if(v){
				nextCtx.fillStyle = colors[v];
				nextCtx.fillRect(x*size + px, y*size + px, size-2, size-2);
			}
		});
	});
}

let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let running = false;

const player = {pos:{x:0,y:0}, matrix:null, score:0, level:1, lines:0};

function update(time=0){
	if(!running) return;
	const delta = time - lastTime;
	lastTime = time;
	dropCounter += delta;
	if(dropCounter > dropInterval){
		playerDrop();
	}
	draw();
	drawNext();
	requestAnimationFrame(update);
}

document.addEventListener('keydown', event => {
	if(!running) return;
	if(event.key === 'ArrowLeft') playerMove(-1);
	else if(event.key === 'ArrowRight') playerMove(1);
	else if(event.key === 'ArrowDown') playerDrop();
	else if(event.key === 'ArrowUp' || event.key.toLowerCase() === 'x') playerRotate(1);
	else if(event.code === 'Space'){
		while(!collide(arena, player)) player.pos.y++;
		player.pos.y--;
		merge(arena, player);
		sweep();
		playerReset();
		updateScore();
		dropCounter = 0;
	}
});

document.getElementById('start').addEventListener('click', ()=>{
	arena.forEach(row=>row.fill(0));
	player.score = 0; player.level = 1; player.lines = 0;
	dropInterval = 1000; updateScore();
	playerReset();
	running = true; lastTime = 0; requestAnimationFrame(update);
});

document.getElementById('pause').addEventListener('click', ()=>{
	running = !running;
	if(running){ lastTime = performance.now(); requestAnimationFrame(update);} 
});

// initialize UI
updateScore();
player.matrix = createPiece('T');
player.pos.x = 3; player.pos.y = 0;
draw();
drawNext();
