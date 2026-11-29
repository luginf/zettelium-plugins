// node tools/test-chess.js : générateur de coups (perft, valeurs de référence) et recherche.
const assert = require("assert");
const Chess = require("./chess-engine.js");

const perft = (fen, expected) => expected.forEach((n, i) => {
    assert.strictEqual(Chess.perft(Chess.fromFen(fen), i + 1), n, fen + " profondeur " + (i + 1));
});
perft("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", [20, 400, 8902, 197281]);
perft("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", [48, 2039, 97862]);
perft("8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", [14, 191, 2812, 43238]);
perft("r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1", [6, 264, 9467]);
perft("rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8", [44, 1486, 62379]);

// Chaque niveau rend un coup légal dans un délai borné.
for (let level = 0; level < Chess.levels; level++) {
    const s = Chess.fromFen("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1");
    const before = Chess.key(s);
    const t = Date.now();
    const m = Chess.bestMove(s, level, [before]);
    const ms = Date.now() - t;
    assert(Chess.legal(s).some((x) => x.from === m.from && x.to === m.to), "coup illégal");
    assert.strictEqual(Chess.key(s), before, "position modifiée par la recherche");
    assert(ms < 4000, "trop lent : " + ms);
    console.log("niveau", level, ms, "ms");
}
// Mat en un : trouvé dès le niveau 2.
const mate = Chess.fromFen("6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1");
for (const level of [1, 2, 3]) {
    const m = Chess.bestMove(mate, level);
    const u = Chess.make(mate, m);
    assert.strictEqual(Chess.result(mate), "mate", "niveau " + level);
    Chess.unmake(mate, m, u);
}
assert.strictEqual(Chess.result(Chess.fromFen("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1")), "stalemate");
assert.strictEqual(Chess.result(Chess.fromFen("7k/8/6K1/8/8/8/8/1N6 b - - 0 1")), "material");
console.log("OK");
