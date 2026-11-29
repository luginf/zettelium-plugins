// Moteur d'échecs du greffon chess.js (ES5, sans dépendance). Plateau 0x88 : case = rang*16 + colonne,
// rang 0 = première rangée des blancs. Pièces : 1 pion, 2 cavalier, 3 fou, 4 tour, 5 dame, 6 roi,
// positives pour les blancs, négatives pour les noirs.
var Chess = (function () {
    var P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
    var EP = 1, DOUBLE = 2, CASTLE = 3;
    var KNIGHT = [31, 33, 14, 18, -31, -33, -14, -18];
    var DIAG = [15, 17, -15, -17], ORTHO = [1, -1, 16, -16];
    var ALL = DIAG.concat(ORTHO);
    var LETTERS = { p: P, n: N, b: B, r: R, q: Q, k: K };

    function parseSquare(s) { return (s.charCodeAt(1) - 49) * 16 + s.charCodeAt(0) - 97; }

    function fromFen(fen) {
        var parts = fen.split(" ");
        var b = [], i;
        for (i = 0; i < 128; i++) b.push(0);
        var rank = 7, file = 0;
        for (i = 0; i < parts[0].length; i++) {
            var c = parts[0].charAt(i);
            if (c === "/") { rank--; file = 0; }
            else if (c >= "1" && c <= "8") file += +c;
            else {
                var piece = LETTERS[c.toLowerCase()];
                b[rank * 16 + file] = c === c.toLowerCase() ? -piece : piece;
                file++;
            }
        }
        var castle = 0;
        if (parts[2].indexOf("K") >= 0) castle |= 1;
        if (parts[2].indexOf("Q") >= 0) castle |= 2;
        if (parts[2].indexOf("k") >= 0) castle |= 4;
        if (parts[2].indexOf("q") >= 0) castle |= 8;
        return {
            b: b, turn: parts[1] === "b" ? -1 : 1, castle: castle,
            ep: parts[3] && parts[3] !== "-" ? parseSquare(parts[3]) : -1, half: +(parts[4] || 0)
        };
    }

    function start() { return fromFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"); }

    // La case sq est-elle attaquée par le camp "by" ?
    function attacked(s, sq, by) {
        var b = s.b, i, t, d, x;
        t = sq - by * 15; if (!(t & 0x88) && b[t] === by * P) return true;
        t = sq - by * 17; if (!(t & 0x88) && b[t] === by * P) return true;
        for (i = 0; i < 8; i++) {
            t = sq + KNIGHT[i]; if (!(t & 0x88) && b[t] === by * N) return true;
            t = sq + ALL[i]; if (!(t & 0x88) && b[t] === by * K) return true;
        }
        for (i = 0; i < 8; i++) {
            d = ALL[i];
            for (t = sq + d; !(t & 0x88); t += d) {
                x = b[t];
                if (x) {
                    if (x * by > 0) {
                        x = x * by;
                        if (x === Q || x === (i < 4 ? B : R)) return true;
                    }
                    break;
                }
            }
        }
        return false;
    }

    function inCheck(s, color) {
        for (var sq = 0; sq < 128; sq++) {
            if (!(sq & 0x88) && s.b[sq] === color * K) return attacked(s, sq, -color);
        }
        return false;
    }

    function push(list, from, to, flag, promo) { list.push({ from: from, to: to, flag: flag || 0, promo: promo || 0 }); }

    // Coups pseudo-légaux ; capturesOnly : prises et promotions seulement (recherche de calme).
    function pseudo(s, capturesOnly) {
        var b = s.b, us = s.turn, list = [], sq, t, i, d, p;
        for (sq = 0; sq < 128; sq++) {
            if (sq & 0x88) { sq += 7; continue; }
            p = b[sq] * us;
            if (p <= 0) continue;
            if (p === P) {
                var fwd = us * 16, last = us === 1 ? 7 : 0, first = us === 1 ? 1 : 6;
                t = sq + fwd;
                if (!(t & 0x88) && !b[t]) {
                    if ((t >> 4) === last) { for (i = Q; i >= N; i--) push(list, sq, t, 0, i); }
                    else if (!capturesOnly) {
                        push(list, sq, t);
                        if ((sq >> 4) === first && !b[t + fwd]) push(list, sq, t + fwd, DOUBLE);
                    }
                }
                for (i = -1; i <= 1; i += 2) {
                    t = sq + fwd + i;
                    if (t & 0x88) continue;
                    if (b[t] * us < 0) {
                        if ((t >> 4) === last) { for (d = Q; d >= N; d--) push(list, sq, t, 0, d); }
                        else push(list, sq, t);
                    } else if (t === s.ep) push(list, sq, t, EP);
                }
                continue;
            }
            var dirs = p === N ? KNIGHT : p === B ? DIAG : p === R ? ORTHO : ALL;
            var slides = p === B || p === R || p === Q;
            for (i = 0; i < dirs.length; i++) {
                d = dirs[i];
                for (t = sq + d; !(t & 0x88); t += d) {
                    if (b[t] * us > 0) break;
                    if (!capturesOnly || b[t]) push(list, sq, t);
                    if (b[t] || !slides) break;
                }
            }
            if (p === K && !capturesOnly) {
                var home = us === 1 ? 4 : 116;
                var kingSide = us === 1 ? 1 : 4, queenSide = us === 1 ? 2 : 8;
                if (sq === home && !attacked(s, home, -us)) {
                    if ((s.castle & kingSide) && b[home + 3] === us * R && !b[home + 1] && !b[home + 2] &&
                        !attacked(s, home + 1, -us)) push(list, sq, home + 2, CASTLE);
                    if ((s.castle & queenSide) && b[home - 4] === us * R && !b[home - 1] && !b[home - 2] && !b[home - 3] &&
                        !attacked(s, home - 1, -us)) push(list, sq, home - 2, CASTLE);
                }
            }
        }
        return list;
    }

    // Droits de roque perdus quand une pièce part de (ou arrive sur) une case.
    var LOSES = { 0: 2, 7: 1, 4: 3, 112: 8, 119: 4, 116: 12 };

    function make(s, m) {
        var b = s.b, us = s.turn;
        var undo = { piece: b[m.from], taken: b[m.to], castle: s.castle, ep: s.ep, half: s.half };
        s.half = (Math.abs(b[m.from]) === P || b[m.to]) ? 0 : s.half + 1;
        b[m.to] = m.promo ? us * m.promo : b[m.from];
        b[m.from] = 0;
        s.ep = -1;
        if (m.flag === EP) { undo.taken = b[m.to - us * 16]; b[m.to - us * 16] = 0; }
        else if (m.flag === DOUBLE) s.ep = m.from + us * 16;
        else if (m.flag === CASTLE) {
            var kingSide = m.to > m.from;
            var rookFrom = kingSide ? m.from + 3 : m.from - 4, rookTo = kingSide ? m.from + 1 : m.from - 1;
            b[rookTo] = b[rookFrom]; b[rookFrom] = 0;
        }
        s.castle &= ~((LOSES[m.from] || 0) | (LOSES[m.to] || 0));
        s.turn = -us;
        return undo;
    }

    function unmake(s, m, undo) {
        var b = s.b, us = -s.turn;
        s.turn = us;
        b[m.from] = undo.piece;
        b[m.to] = m.flag === EP ? 0 : undo.taken;
        if (m.flag === EP) b[m.to - us * 16] = undo.taken;
        else if (m.flag === CASTLE) {
            var kingSide = m.to > m.from;
            var rookFrom = kingSide ? m.from + 3 : m.from - 4, rookTo = kingSide ? m.from + 1 : m.from - 1;
            b[rookFrom] = b[rookTo]; b[rookTo] = 0;
        }
        s.castle = undo.castle; s.ep = undo.ep; s.half = undo.half;
    }

    function legal(s) {
        var moves = pseudo(s), out = [], us = s.turn;
        for (var i = 0; i < moves.length; i++) {
            var u = make(s, moves[i]);
            if (!inCheck(s, us)) out.push(moves[i]);
            unmake(s, moves[i], u);
        }
        return out;
    }

    function perft(s, depth) {
        if (!depth) return 1;
        var moves = pseudo(s), n = 0, us = s.turn;
        for (var i = 0; i < moves.length; i++) {
            var u = make(s, moves[i]);
            if (!inCheck(s, us)) n += perft(s, depth - 1);
            unmake(s, moves[i], u);
        }
        return n;
    }

    function key(s) { return s.b.join(",") + s.turn + "/" + s.castle + "/" + s.ep; }

    // null (la partie continue), "mate", "stalemate", "fifty", "repetition" ou "material".
    // history : clés des positions déjà vues, position courante comprise.
    function result(s, history) {
        if (!legal(s).length) return inCheck(s, s.turn) ? "mate" : "stalemate";
        if (s.half >= 100) return "fifty";
        var k = key(s), seen = 0, i;
        for (i = 0; history && i < history.length; i++) if (history[i] === k) seen++;
        if (seen >= 3) return "repetition";
        var minor = 0;
        for (i = 0; i < 128; i++) {
            var p = Math.abs(s.b[i] || 0);
            if (p === P || p === R || p === Q) return null;
            if (p === N || p === B) minor++;
        }
        return minor <= 1 ? "material" : null;
    }

    // --- Évaluation : matériel + tables de position (vues des blancs, rangée 8 en tête) ---
    var VALUE = [0, 100, 320, 330, 500, 900, 0];
    var TABLES = [null,
        [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
        [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
        [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
        [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
        [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
        [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
    ];
    var KING_END = [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50];

    // Score du point de vue du camp au trait.
    function evaluate(s) {
        var score = 0, heavy = 0, sq, p, a;
        for (sq = 0; sq < 128; sq++) {
            if (sq & 0x88) { sq += 7; continue; }
            a = Math.abs(s.b[sq]);
            if (a > P && a < K) heavy += VALUE[a];
        }
        for (sq = 0; sq < 128; sq++) {
            if (sq & 0x88) { sq += 7; continue; }
            p = s.b[sq];
            if (!p) continue;
            a = Math.abs(p);
            var file = sq & 7, rank = sq >> 4;
            var index = (p > 0 ? 7 - rank : rank) * 8 + file;
            var table = a === K && heavy <= 2600 ? KING_END : TABLES[a];
            score += (p > 0 ? 1 : -1) * (VALUE[a] + table[index]);
        }
        return score * s.turn;
    }

    var MATE = 100000, TIMEOUT = {};

    function order(s, moves, first) {
        for (var i = 0; i < moves.length; i++) {
            var m = moves[i], taken = Math.abs(s.b[m.to]);
            m.rank = (taken ? 10 * VALUE[taken] - VALUE[Math.abs(s.b[m.from])] + 1000 : 0) + (m.promo ? VALUE[m.promo] : 0);
            if (first && m.from === first.from && m.to === first.to && m.promo === first.promo) m.rank = 1e9;
        }
        return moves.sort(function (a, b) { return b.rank - a.rank; });
    }

    function tick(ctx) {
        if (ctx.deadline && (++ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) throw TIMEOUT;
    }

    function quiesce(s, alpha, beta, ctx) {
        tick(ctx);
        var stand = evaluate(s);
        if (stand >= beta) return beta;
        if (stand > alpha) alpha = stand;
        var moves = order(s, pseudo(s, true)), us = s.turn;
        for (var i = 0; i < moves.length; i++) {
            var u = make(s, moves[i]);
            var score = inCheck(s, us) ? null : -quiesce(s, -beta, -alpha, ctx);
            unmake(s, moves[i], u);
            if (score === null) continue;
            if (score >= beta) return beta;
            if (score > alpha) alpha = score;
        }
        return alpha;
    }

    function negamax(s, depth, alpha, beta, ply, ctx) {
        tick(ctx);
        if (depth === 0) return ctx.quiet ? quiesce(s, alpha, beta, ctx) : evaluate(s);
        var moves = order(s, pseudo(s)), us = s.turn, any = false;
        for (var i = 0; i < moves.length; i++) {
            var u = make(s, moves[i]);
            if (inCheck(s, us)) { unmake(s, moves[i], u); continue; }
            any = true;
            var score = s.half >= 100 ? 0 : -negamax(s, depth - 1, -beta, -alpha, ply + 1, ctx);
            unmake(s, moves[i], u);
            if (score >= beta) return beta;
            if (score > alpha) alpha = score;
        }
        if (!any) return inCheck(s, us) ? -MATE + ply : 0;
        return alpha;
    }

    // depth : profondeur maximale ; noise : hasard ajouté (centipions) ; quiet : recherche de calme ;
    // time : budget en ms, la profondeur 1 étant toujours terminée.
    var LEVELS = [
        { depth: 1, noise: 160, quiet: false, time: 1000 },
        { depth: 2, noise: 45, quiet: false, time: 2000 },
        { depth: 3, noise: 8, quiet: true, time: 3000 },
        { depth: 6, noise: 0, quiet: true, time: 3000 }
    ];

    // Coup choisi pour le camp au trait (null s'il n'y en a pas). history : voir result().
    function bestMove(state, level, history) {
        var cfg = LEVELS[level], s = { b: state.b.slice(), turn: state.turn, castle: state.castle, ep: state.ep, half: state.half };
        var moves = order(s, legal(s));
        if (!moves.length) return null;
        var deadline = Date.now() + cfg.time, best = moves[0];
        for (var depth = 1; depth <= cfg.depth; depth++) {
            var ctx = { nodes: 0, quiet: cfg.quiet, deadline: depth > 1 ? deadline : 0 };
            // Copie : un dépassement de temps interrompt la recherche au milieu d'un coup.
            var work = { b: s.b.slice(), turn: s.turn, castle: s.castle, ep: s.ep, half: s.half };
            var top = -Infinity, choice = null;
            try {
                order(work, moves, best);
                for (var i = 0; i < moves.length; i++) {
                    var u = make(work, moves[i]);
                    // Avec du hasard, chaque coup reçoit son score exact ; sinon élagage alpha-bêta.
                    var floor = cfg.noise || top === -Infinity ? -Infinity : top;
                    var score = -negamax(work, depth - 1, -Infinity, -floor, 1, ctx);
                    if (history && history.indexOf(key(work)) >= 0 && score > -MATE / 2) score = Math.min(score, 0);
                    unmake(work, moves[i], u);
                    if (cfg.noise) score += (Math.random() - 0.5) * cfg.noise;
                    if (score > top) { top = score; choice = moves[i]; }
                }
            } catch (e) {
                if (e !== TIMEOUT) throw e;
                break;
            }
            best = choice;
            if (top > MATE / 2) break;
        }
        return best;
    }

    return {
        start: start, fromFen: fromFen, legal: legal, make: make, unmake: unmake, perft: perft,
        inCheck: inCheck, key: key, result: result, bestMove: bestMove, levels: LEVELS.length
    };
})();
if (typeof module !== "undefined") module.exports = Chess;
