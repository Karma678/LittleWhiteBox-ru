(function() {
	var j = Uint8Array, X = Uint16Array, ze = Int32Array, we = new j([
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		1,
		1,
		1,
		1,
		2,
		2,
		2,
		2,
		3,
		3,
		3,
		3,
		4,
		4,
		4,
		4,
		5,
		5,
		5,
		5,
		0,
		0,
		0,
		0
	]), Se = new j([
		0,
		0,
		0,
		0,
		1,
		1,
		2,
		2,
		3,
		3,
		4,
		4,
		5,
		5,
		6,
		6,
		7,
		7,
		8,
		8,
		9,
		9,
		10,
		10,
		11,
		11,
		12,
		12,
		13,
		13,
		0,
		0
	]), ke = new j([
		16,
		17,
		18,
		0,
		8,
		7,
		9,
		6,
		10,
		5,
		11,
		4,
		12,
		3,
		13,
		2,
		14,
		1,
		15
	]), Re = function(e, r) {
		for (var t = new X(31), n = 0; n < 31; ++n) t[n] = r += 1 << e[n - 1];
		for (var a = new ze(t[30]), n = 1; n < 30; ++n) for (var o = t[n]; o < t[n + 1]; ++o) a[o] = o - t[n] << 5 | n;
		return {
			b: t,
			r: a
		};
	}, Le = Re(we, 2), Ue = Le.b, Te = Le.r;
	Ue[28] = 258, Te[258] = 28;
	for (var De = Re(Se, 0), vr = De.b, We = De.r, Pe = new X(32768), I = 0; I < 32768; ++I) {
		var te = (I & 43690) >> 1 | (I & 21845) << 1;
		te = (te & 52428) >> 2 | (te & 13107) << 2, te = (te & 61680) >> 4 | (te & 3855) << 4, Pe[I] = ((te & 65280) >> 8 | (te & 255) << 8) >> 1;
	}
	for (var Z = (function(e, r, t) {
		for (var n = e.length, a = 0, o = new X(r); a < n; ++a) e[a] && ++o[e[a] - 1];
		var u = new X(r);
		for (a = 1; a < r; ++a) u[a] = u[a - 1] + o[a - 1] << 1;
		var h;
		if (t) {
			h = new X(1 << r);
			var p = 15 - r;
			for (a = 0; a < n; ++a) if (e[a]) for (var g = a << 4 | e[a], i = r - e[a], c = u[e[a] - 1]++ << i, d = c | (1 << i) - 1; c <= d; ++c) h[Pe[c] >> p] = g;
		} else for (h = new X(n), a = 0; a < n; ++a) e[a] && (h[a] = Pe[u[e[a] - 1]++] >> 15 - e[a]);
		return h;
	}), ne = new j(288), I = 0; I < 144; ++I) ne[I] = 8;
	for (var I = 144; I < 256; ++I) ne[I] = 9;
	for (var I = 256; I < 280; ++I) ne[I] = 7;
	for (var I = 280; I < 288; ++I) ne[I] = 8;
	for (var fe = new j(32), I = 0; I < 32; ++I) fe[I] = 5;
	var gr = Z(ne, 9, 0), yr = Z(ne, 9, 1), pr = Z(fe, 5, 0), mr = Z(fe, 5, 1), Oe = function(e) {
		for (var r = e[0], t = 1; t < e.length; ++t) e[t] > r && (r = e[t]);
		return r;
	}, K = function(e, r, t) {
		var n = r / 8 | 0;
		return (e[n] | e[n + 1] << 8) >> (r & 7) & t;
	}, be = function(e, r) {
		var t = r / 8 | 0;
		return (e[t] | e[t + 1] << 8 | e[t + 2] << 16) >> (r & 7);
	}, Be = function(e) {
		return (e + 7) / 8 | 0;
	}, he = function(e, r, t) {
		return (r == null || r < 0) && (r = 0), (t == null || t > e.length) && (t = e.length), new j(e.subarray(r, t));
	}, dr = [
		"unexpected EOF",
		"invalid block type",
		"invalid length/literal",
		"invalid distance",
		"stream finished",
		"no stream handler",
		,
		"no callback",
		"invalid UTF-8 data",
		"extra field too long",
		"date not in range 1980-2099",
		"filename too long",
		"stream finishing",
		"invalid zip data"
	], J = function(e, r, t) {
		var n = new Error(r || dr[e]);
		if (n.code = e, Error.captureStackTrace && Error.captureStackTrace(n, J), !t) throw n;
		return n;
	}, wr = function(e, r, t, n) {
		var a = e.length, o = n ? n.length : 0;
		if (!a || r.f && !r.l) return t || new j(0);
		var u = !t, h = u || r.i != 2, p = r.i;
		u && (t = new j(a * 3));
		var g = function(de) {
			var oe = t.length;
			if (de > oe) {
				var le = new j(Math.max(oe * 2, de));
				le.set(t), t = le;
			}
		}, i = r.f || 0, c = r.p || 0, d = r.b || 0, T = r.l, O = r.d, A = r.m, $ = r.n, N = a * 8;
		do {
			if (!T) {
				i = K(e, c, 1);
				var D = K(e, c + 1, 3);
				if (c += 3, D) if (D == 1) T = yr, O = mr, A = 9, $ = 5;
				else if (D == 2) {
					var F = K(e, c, 31) + 257, b = K(e, c + 10, 15) + 4, s = F + K(e, c + 5, 31) + 1;
					c += 14;
					for (var l = new j(s), m = new j(19), v = 0; v < b; ++v) m[ke[v]] = K(e, c + v * 3, 7);
					c += b * 3;
					for (var w = Oe(m), y = (1 << w) - 1, _ = Z(m, w, 1), v = 0; v < s;) {
						var f = _[K(e, c, y)];
						c += f & 15;
						var M = f >> 4;
						if (M < 16) l[v++] = M;
						else {
							var S = 0, z = 0;
							for (M == 16 ? (z = 3 + K(e, c, 3), c += 2, S = l[v - 1]) : M == 17 ? (z = 3 + K(e, c, 7), c += 3) : M == 18 && (z = 11 + K(e, c, 127), c += 7); z--;) l[v++] = S;
						}
					}
					var C = l.subarray(0, F), B = l.subarray(F);
					A = Oe(C), $ = Oe(B), T = Z(C, A, 1), O = Z(B, $, 1);
				} else J(1);
				else {
					var M = Be(c) + 4, x = e[M - 4] | e[M - 3] << 8, P = M + x;
					if (P > a) {
						p && J(0);
						break;
					}
					h && g(d + x), t.set(e.subarray(M, P), d), r.b = d += x, r.p = c = P * 8, r.f = i;
					continue;
				}
				if (c > N) {
					p && J(0);
					break;
				}
			}
			h && g(d + 131072);
			for (var V = (1 << A) - 1, k = (1 << $) - 1, W = c;; W = c) {
				var S = T[be(e, c) & V], R = S >> 4;
				if (c += S & 15, c > N) {
					p && J(0);
					break;
				}
				if (S || J(2), R < 256) t[d++] = R;
				else if (R == 256) {
					W = c, T = null;
					break;
				} else {
					var L = R - 254;
					if (R > 264) {
						var v = R - 257, E = we[v];
						L = K(e, c, (1 << E) - 1) + Ue[v], c += E;
					}
					var q = O[be(e, c) & k], Q = q >> 4;
					q || J(3), c += q & 15;
					var B = vr[Q];
					if (Q > 3) {
						var E = Se[Q];
						B += be(e, c) & (1 << E) - 1, c += E;
					}
					if (c > N) {
						p && J(0);
						break;
					}
					h && g(d + 131072);
					var se = d + L;
					if (d < B) {
						var me = o - B, _e = Math.min(B, se);
						for (me + d < 0 && J(3); d < _e; ++d) t[d] = n[me + d];
					}
					for (; d < se; ++d) t[d] = t[d - B];
				}
			}
			r.l = T, r.p = W, r.b = d, r.f = i, T && (i = 1, r.m = A, r.d = O, r.n = $);
		} while (!i);
		return d != t.length && u ? he(t, 0, d) : t.subarray(0, d);
	}, re = function(e, r, t) {
		t <<= r & 7;
		var n = r / 8 | 0;
		e[n] |= t, e[n + 1] |= t >> 8;
	}, ce = function(e, r, t) {
		t <<= r & 7;
		var n = r / 8 | 0;
		e[n] |= t, e[n + 1] |= t >> 8, e[n + 2] |= t >> 16;
	}, Ce = function(e, r) {
		for (var t = [], n = 0; n < e.length; ++n) e[n] && t.push({
			s: n,
			f: e[n]
		});
		var a = t.length, o = t.slice();
		if (!a) return {
			t: qe,
			l: 0
		};
		if (a == 1) {
			var u = new j(t[0].s + 1);
			return u[t[0].s] = 1, {
				t: u,
				l: 1
			};
		}
		t.sort(function(P, F) {
			return P.f - F.f;
		}), t.push({
			s: -1,
			f: 25001
		});
		var h = t[0], p = t[1], g = 0, i = 1, c = 2;
		for (t[0] = {
			s: -1,
			f: h.f + p.f,
			l: h,
			r: p
		}; i != a - 1;) h = t[t[g].f < t[c].f ? g++ : c++], p = t[g != i && t[g].f < t[c].f ? g++ : c++], t[i++] = {
			s: -1,
			f: h.f + p.f,
			l: h,
			r: p
		};
		for (var d = o[0].s, n = 1; n < a; ++n) o[n].s > d && (d = o[n].s);
		var T = new X(d + 1), O = Ee(t[i - 1], T, 0);
		if (O > r) {
			var n = 0, A = 0, $ = O - r, N = 1 << $;
			for (o.sort(function(F, b) {
				return T[b.s] - T[F.s] || F.f - b.f;
			}); n < a; ++n) {
				var D = o[n].s;
				if (T[D] > r) A += N - (1 << O - T[D]), T[D] = r;
				else break;
			}
			for (A >>= $; A > 0;) {
				var M = o[n].s;
				T[M] < r ? A -= 1 << r - T[M]++ - 1 : ++n;
			}
			for (; n >= 0 && A; --n) {
				var x = o[n].s;
				T[x] == r && (--T[x], ++A);
			}
			O = r;
		}
		return {
			t: new j(T),
			l: O
		};
	}, Ee = function(e, r, t) {
		return e.s == -1 ? Math.max(Ee(e.l, r, t + 1), Ee(e.r, r, t + 1)) : r[e.s] = t;
	}, He = function(e) {
		for (var r = e.length; r && !e[--r];);
		for (var t = new X(++r), n = 0, a = e[0], o = 1, u = function(p) {
			t[n++] = p;
		}, h = 1; h <= r; ++h) if (e[h] == a && h != r) ++o;
		else {
			if (!a && o > 2) {
				for (; o > 138; o -= 138) u(32754);
				o > 2 && (u(o > 10 ? o - 11 << 5 | 28690 : o - 3 << 5 | 12305), o = 0);
			} else if (o > 3) {
				for (u(a), --o; o > 6; o -= 6) u(8304);
				o > 2 && (u(o - 3 << 5 | 8208), o = 0);
			}
			for (; o--;) u(a);
			o = 1, a = e[h];
		}
		return {
			c: t.subarray(0, n),
			n: r
		};
	}, ue = function(e, r) {
		for (var t = 0, n = 0; n < r.length; ++n) t += e[n] * r[n];
		return t;
	}, Je = function(e, r, t) {
		var n = t.length, a = Be(r + 2);
		e[a] = n & 255, e[a + 1] = n >> 8, e[a + 2] = e[a] ^ 255, e[a + 3] = e[a + 1] ^ 255;
		for (var o = 0; o < n; ++o) e[a + o + 4] = t[o];
		return (a + 4 + n) * 8;
	}, Ve = function(e, r, t, n, a, o, u, h, p, g, i) {
		re(r, i++, t), ++a[256];
		for (var c = Ce(a, 15), d = c.t, T = c.l, O = Ce(o, 15), A = O.t, $ = O.l, N = He(d), D = N.c, M = N.n, x = He(A), P = x.c, F = x.n, b = new X(19), s = 0; s < D.length; ++s) ++b[D[s] & 31];
		for (var s = 0; s < P.length; ++s) ++b[P[s] & 31];
		for (var l = Ce(b, 7), m = l.t, v = l.l, w = 19; w > 4 && !m[ke[w - 1]]; --w);
		var y = g + 5 << 3, _ = ue(a, ne) + ue(o, fe) + u, f = ue(a, d) + ue(o, A) + u + 14 + 3 * w + ue(b, m) + 2 * b[16] + 3 * b[17] + 7 * b[18];
		if (p >= 0 && y <= _ && y <= f) return Je(r, i, e.subarray(p, p + g));
		var S, z, C, B;
		if (re(r, i, 1 + (f < _)), i += 2, f < _) {
			S = Z(d, T, 0), z = d, C = Z(A, $, 0), B = A;
			var V = Z(m, v, 0);
			re(r, i, M - 257), re(r, i + 5, F - 1), re(r, i + 10, w - 4), i += 14;
			for (var s = 0; s < w; ++s) re(r, i + 3 * s, m[ke[s]]);
			i += 3 * w;
			for (var k = [D, P], W = 0; W < 2; ++W) for (var R = k[W], s = 0; s < R.length; ++s) {
				var L = R[s] & 31;
				re(r, i, V[L]), i += m[L], L > 15 && (re(r, i, R[s] >> 5 & 127), i += R[s] >> 12);
			}
		} else S = gr, z = ne, C = pr, B = fe;
		for (var s = 0; s < h; ++s) {
			var E = n[s];
			if (E > 255) {
				var L = E >> 18 & 31;
				ce(r, i, S[L + 257]), i += z[L + 257], L > 7 && (re(r, i, E >> 23 & 31), i += we[L]);
				var q = E & 31;
				ce(r, i, C[q]), i += B[q], q > 3 && (ce(r, i, E >> 5 & 8191), i += Se[q]);
			} else ce(r, i, S[E]), i += z[E];
		}
		return ce(r, i, S[256]), i + z[256];
	}, Sr = new ze([
		65540,
		131080,
		131088,
		131104,
		262176,
		1048704,
		1048832,
		2114560,
		2117632
	]), qe = new j(0), Ar = function(e, r, t, n, a, o) {
		var u = o.z || e.length, h = new j(n + u + 5 * (1 + Math.ceil(u / 7e3)) + a), p = h.subarray(n, h.length - a), g = o.l, i = (o.r || 0) & 7;
		if (r) {
			i && (p[0] = o.r >> 3);
			for (var c = Sr[r - 1], d = c >> 13, T = c & 8191, O = (1 << t) - 1, A = o.p || new X(32768), $ = o.h || new X(O + 1), N = Math.ceil(t / 3), D = 2 * N, M = function(le) {
				return (e[le] ^ e[le + 1] << N ^ e[le + 2] << D) & O;
			}, x = new ze(25e3), P = new X(288), F = new X(32), b = 0, s = 0, l = o.i || 0, m = 0, v = o.w || 0, w = 0; l + 2 < u; ++l) {
				var y = M(l), _ = l & 32767, f = $[y];
				if (A[_] = f, $[y] = _, v <= l) {
					var S = u - l;
					if ((b > 7e3 || m > 24576) && (S > 423 || !g)) {
						i = Ve(e, p, 0, x, P, F, s, m, w, l - w, i), m = b = s = 0, w = l;
						for (var z = 0; z < 286; ++z) P[z] = 0;
						for (var z = 0; z < 30; ++z) F[z] = 0;
					}
					var C = 2, B = 0, V = T, k = _ - f & 32767;
					if (S > 2 && y == M(l - k)) for (var W = Math.min(d, S) - 1, R = Math.min(32767, l), L = Math.min(258, S); k <= R && --V && _ != f;) {
						if (e[l + C] == e[l + C - k]) {
							for (var E = 0; E < L && e[l + E] == e[l + E - k]; ++E);
							if (E > C) {
								if (C = E, B = k, E > W) break;
								for (var q = Math.min(k, E - 2), Q = 0, z = 0; z < q; ++z) {
									var se = l - k + z & 32767, me = se - A[se] & 32767;
									me > Q && (Q = me, f = se);
								}
							}
						}
						_ = f, f = A[_], k += _ - f & 32767;
					}
					if (B) {
						x[m++] = 268435456 | Te[C] << 18 | We[B];
						var _e = Te[C] & 31, de = We[B] & 31;
						s += we[_e] + Se[de], ++P[257 + _e], ++F[de], v = l + C, ++b;
					} else x[m++] = e[l], ++P[e[l]];
				}
			}
			for (l = Math.max(l, v); l < u; ++l) x[m++] = e[l], ++P[e[l]];
			i = Ve(e, p, g, x, P, F, s, m, w, l - w, i), g || (o.r = i & 7 | p[i / 8 | 0] << 3, i -= 7, o.h = $, o.p = A, o.i = l, o.w = v);
		} else {
			for (var l = o.w || 0; l < u + g; l += 65535) {
				var oe = l + 65535;
				oe >= u && (p[i / 8 | 0] = g, oe = u), i = Je(p, i + 1, e.subarray(l, oe));
			}
			o.i = u;
		}
		return he(h, 0, n + Be(i) + a);
	}, _r = (function() {
		for (var e = /* @__PURE__ */ new Int32Array(256), r = 0; r < 256; ++r) {
			for (var t = r, n = 9; --n;) t = (t & 1 && -306674912) ^ t >>> 1;
			e[r] = t;
		}
		return e;
	})(), zr = function() {
		var e = -1;
		return {
			p: function(r) {
				for (var t = e, n = 0; n < r.length; ++n) t = _r[t & 255 ^ r[n]] ^ t >>> 8;
				e = t;
			},
			d: function() {
				return ~e;
			}
		};
	}, kr = function(e, r, t, n, a) {
		if (!a && (a = { l: 1 }, r.dictionary)) {
			var o = r.dictionary.subarray(-32768), u = new j(o.length + e.length);
			u.set(o), u.set(e, o.length), e = u, a.w = o.length;
		}
		return Ar(e, r.level == null ? 6 : r.level, r.mem == null ? a.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(e.length))) * 1.5) : 20 : 12 + r.mem, t, n, a);
	}, Xe = function(e, r) {
		var t = {};
		for (var n in e) t[n] = e[n];
		for (var n in r) t[n] = r[n];
		return t;
	}, ee = function(e, r) {
		return e[r] | e[r + 1] << 8;
	}, G = function(e, r) {
		return (e[r] | e[r + 1] << 8 | e[r + 2] << 16 | e[r + 3] << 24) >>> 0;
	}, Ie = function(e, r) {
		return G(e, r) + G(e, r + 4) * 4294967296;
	}, H = function(e, r, t) {
		for (; t; ++r) e[r] = t, t >>>= 8;
	};
	function Tr(e, r) {
		return kr(e, r || {}, 0, 0);
	}
	function Pr(e, r) {
		return wr(e, { i: 2 }, r && r.out, r && r.dictionary);
	}
	var Ke = function(e, r, t, n) {
		for (var a in e) {
			var o = e[a], u = r + a, h = n;
			Array.isArray(o) && (h = Xe(n, o[1]), o = o[0]), o instanceof j ? t[u] = [o, h] : (t[u += "/"] = [new j(0), h], Ke(o, u, t, n));
		}
	}, Ge = typeof TextEncoder < "u" && new TextEncoder(), $e = typeof TextDecoder < "u" && new TextDecoder();
	try {
		$e.decode(qe, { stream: !0 });
	} catch {}
	var br = function(e) {
		for (var r = "", t = 0;;) {
			var n = e[t++], a = (n > 127) + (n > 223) + (n > 239);
			if (t + a > e.length) return {
				s: r,
				r: he(e, t - 1)
			};
			a ? a == 3 ? (n = ((n & 15) << 18 | (e[t++] & 63) << 12 | (e[t++] & 63) << 6 | e[t++] & 63) - 65536, r += String.fromCharCode(55296 | n >> 10, 56320 | n & 1023)) : a & 1 ? r += String.fromCharCode((n & 31) << 6 | e[t++] & 63) : r += String.fromCharCode((n & 15) << 12 | (e[t++] & 63) << 6 | e[t++] & 63) : r += String.fromCharCode(n);
		}
	};
	function Ae(e, r) {
		if (r) {
			for (var t = new j(e.length), n = 0; n < e.length; ++n) t[n] = e.charCodeAt(n);
			return t;
		}
		if (Ge) return Ge.encode(e);
		for (var a = e.length, o = new j(e.length + (e.length >> 1)), u = 0, h = function(i) {
			o[u++] = i;
		}, n = 0; n < a; ++n) {
			if (u + 5 > o.length) {
				var p = new j(u + 8 + (a - n << 1));
				p.set(o), o = p;
			}
			var g = e.charCodeAt(n);
			g < 128 || r ? h(g) : g < 2048 ? (h(192 | g >> 6), h(128 | g & 63)) : g > 55295 && g < 57344 ? (g = 65536 + (g & 1047552) | e.charCodeAt(++n) & 1023, h(240 | g >> 18), h(128 | g >> 12 & 63), h(128 | g >> 6 & 63), h(128 | g & 63)) : (h(224 | g >> 12), h(128 | g >> 6 & 63), h(128 | g & 63));
		}
		return he(o, 0, u);
	}
	function Ye(e, r) {
		if (r) {
			for (var t = "", n = 0; n < e.length; n += 16384) t += String.fromCharCode.apply(null, e.subarray(n, n + 16384));
			return t;
		} else {
			if ($e) return $e.decode(e);
			var a = br(e), o = a.s, t = a.r;
			return t.length && J(8), o;
		}
	}
	var Br = function(e, r) {
		return r + 30 + ee(e, r + 26) + ee(e, r + 28);
	}, Cr = function(e, r, t) {
		var n = ee(e, r + 28), a = Ye(e.subarray(r + 46, r + 46 + n), !(ee(e, r + 8) & 2048)), o = r + 46 + n, u = G(e, r + 20), h = t && u == 4294967295 ? Er(e, o) : [
			u,
			G(e, r + 24),
			G(e, r + 42)
		], p = h[0], g = h[1], i = h[2];
		return [
			ee(e, r + 10),
			p,
			g,
			a,
			o + ee(e, r + 30) + ee(e, r + 32),
			i
		];
	}, Er = function(e, r) {
		for (; ee(e, r) != 1; r += 4 + ee(e, r + 2));
		return [
			Ie(e, r + 12),
			Ie(e, r + 4),
			Ie(e, r + 20)
		];
	}, Me = function(e) {
		var r = 0;
		if (e) for (var t in e) {
			var n = e[t].length;
			n > 65535 && J(9), r += n + 4;
		}
		return r;
	}, Qe = function(e, r, t, n, a, o, u, h) {
		var p = n.length, g = t.extra, i = h && h.length, c = Me(g);
		H(e, r, u != null ? 33639248 : 67324752), r += 4, u != null && (e[r++] = 20, e[r++] = t.os), e[r] = 20, r += 2, e[r++] = t.flag << 1 | (o < 0 && 8), e[r++] = a && 8, e[r++] = t.compression & 255, e[r++] = t.compression >> 8;
		var d = new Date(t.mtime == null ? Date.now() : t.mtime), T = d.getFullYear() - 1980;
		if ((T < 0 || T > 119) && J(10), H(e, r, T << 25 | d.getMonth() + 1 << 21 | d.getDate() << 16 | d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1), r += 4, o != -1 && (H(e, r, t.crc), H(e, r + 4, o < 0 ? -o - 2 : o), H(e, r + 8, t.size)), H(e, r + 12, p), H(e, r + 14, c), r += 16, u != null && (H(e, r, i), H(e, r + 6, t.attrs), H(e, r + 10, u), r += 14), e.set(n, r), r += p, c) for (var O in g) {
			var A = g[O], $ = A.length;
			H(e, r, +O), H(e, r + 2, $), e.set(A, r + 4), r += 4 + $;
		}
		return i && (e.set(h, r), r += i), r;
	}, Ir = function(e, r, t, n, a) {
		H(e, r, 101010256), H(e, r + 8, t), H(e, r + 10, t), H(e, r + 12, n), H(e, r + 16, a);
	};
	function $r(e, r) {
		r || (r = {});
		var t = {}, n = [];
		Ke(e, "", t, r);
		var a = 0, o = 0;
		for (var u in t) {
			var h = t[u], p = h[0], g = h[1], i = g.level == 0 ? 0 : 8, c = Ae(u), d = c.length, T = g.comment, O = T && Ae(T), A = O && O.length, $ = Me(g.extra);
			d > 65535 && J(11);
			var N = i ? Tr(p, g) : p, D = N.length, M = zr();
			M.p(p), n.push(Xe(g, {
				size: p.length,
				crc: M.d(),
				c: N,
				f: c,
				m: O,
				u: d != u.length || O && T.length != A,
				o: a,
				compression: i
			})), a += 30 + d + $ + D, o += 76 + 2 * (d + $) + (A || 0) + D;
		}
		for (var x = new j(o + 22), P = a, F = o - a, b = 0; b < n.length; ++b) {
			var c = n[b];
			Qe(x, c.o, c, c.f, c.u, c.c.length);
			var s = 30 + c.f.length + Me(c.extra);
			x.set(c.c, c.o + s), Qe(x, a, c, c.f, c.u, c.c.length, c.o, c.m), a += 16 + s + (c.m ? c.m.length : 0);
		}
		return Ir(x, a, n.length, F, P), x;
	}
	function Mr(e, r) {
		for (var t = {}, n = e.length - 22; G(e, n) != 101010256; --n) (!n || e.length - n > 65558) && J(13);
		var a = ee(e, n + 8);
		if (!a) return {};
		var o = G(e, n + 16), u = o == 4294967295 || a == 65535;
		if (u) {
			var h = G(e, n - 12);
			u = G(e, h) == 101075792, u && (a = G(e, h + 32), o = G(e, h + 48));
		}
		for (var p = r && r.filter, g = 0; g < a; ++g) {
			var i = Cr(e, o, u), c = i[0], d = i[1], T = i[2], O = i[3], A = i[4], $ = i[5], N = Br(e, $);
			o = A, (!p || p({
				name: O,
				size: d,
				originalSize: T,
				compression: c
			})) && (c ? c == 8 ? t[O] = Pr(e.subarray(N, N + d), { out: new j(T) }) : J(14, "unknown compression type " + c) : t[O] = he(e, N, N + d));
		}
		return t;
	}
	var xr = Object.create, Ze = Object.defineProperty, jr = Object.getOwnPropertyDescriptor, Nr = Object.getOwnPropertyNames, Fr = Object.getPrototypeOf, Rr = Object.prototype.hasOwnProperty, xe = (e, r) => () => {
		try {
			return r || e((r = { exports: {} }).exports, r), r.exports;
		} catch (t) {
			throw r = 0, t;
		}
	}, Lr = (e, r, t, n) => {
		if (r && typeof r == "object" || typeof r == "function") for (let a of Nr(r)) !Rr.call(e, a) && a !== t && Ze(e, a, {
			get: () => r[a],
			enumerable: !(n = jr(r, a)) || n.enumerable
		});
		return e;
	}, Ur = (e, r, t) => (t = e != null ? xr(Fr(e)) : {}, Lr(r || !e || !e.__esModule ? Ze(t, "default", {
		value: e,
		enumerable: !0
	}) : t, e)), Dr = xe(() => {}), Wr = xe(() => {}), je = Ur(xe((e, r) => {
		(function() {
			"use strict";
			var t = "input is invalid type", n = typeof window == "object", a = n ? window : {};
			a.JS_SHA256_NO_WINDOW && (n = !1);
			var o = !n && typeof self == "object", u = !a.JS_SHA256_NO_NODE_JS && !1;
			u ? a = globalThis : o && (a = self);
			var h = !a.JS_SHA256_NO_COMMON_JS && typeof r == "object" && r.exports, p = typeof define == "function" && define.amd, g = !a.JS_SHA256_NO_ARRAY_BUFFER && typeof ArrayBuffer < "u", i = "0123456789abcdef".split(""), c = [
				-2147483648,
				8388608,
				32768,
				128
			], d = [
				24,
				16,
				8,
				0
			], T = [
				1116352408,
				1899447441,
				3049323471,
				3921009573,
				961987163,
				1508970993,
				2453635748,
				2870763221,
				3624381080,
				310598401,
				607225278,
				1426881987,
				1925078388,
				2162078206,
				2614888103,
				3248222580,
				3835390401,
				4022224774,
				264347078,
				604807628,
				770255983,
				1249150122,
				1555081692,
				1996064986,
				2554220882,
				2821834349,
				2952996808,
				3210313671,
				3336571891,
				3584528711,
				113926993,
				338241895,
				666307205,
				773529912,
				1294757372,
				1396182291,
				1695183700,
				1986661051,
				2177026350,
				2456956037,
				2730485921,
				2820302411,
				3259730800,
				3345764771,
				3516065817,
				3600352804,
				4094571909,
				275423344,
				430227734,
				506948616,
				659060556,
				883997877,
				958139571,
				1322822218,
				1537002063,
				1747873779,
				1955562222,
				2024104815,
				2227730452,
				2361852424,
				2428436474,
				2756734187,
				3204031479,
				3329325298
			], O = [
				"hex",
				"array",
				"digest",
				"arrayBuffer"
			], A = [];
			(a.JS_SHA256_NO_NODE_JS || !Array.isArray) && (Array.isArray = function(s) {
				return Object.prototype.toString.call(s) === "[object Array]";
			}), g && (a.JS_SHA256_NO_ARRAY_BUFFER_IS_VIEW || !ArrayBuffer.isView) && (ArrayBuffer.isView = function(s) {
				return typeof s == "object" && s.buffer && s.buffer.constructor === ArrayBuffer;
			});
			var $ = function(s, l) {
				return function(m) {
					return new P(l, !0).update(m)[s]();
				};
			}, N = function(s) {
				var l = $("hex", s);
				u && (l = D(l, s)), l.create = function() {
					return new P(s);
				}, l.update = function(w) {
					return l.create().update(w);
				};
				for (var m = 0; m < O.length; ++m) {
					var v = O[m];
					l[v] = $(v, s);
				}
				return l;
			}, D = function(s, l) {
				var m = Dr(), v = Wr().Buffer, w = l ? "sha224" : "sha256", y;
				v.from && !a.JS_SHA256_NO_BUFFER_FROM ? y = v.from : y = function(f) {
					return new v(f);
				};
				var _ = function(f) {
					if (typeof f == "string") return m.createHash(w).update(f, "utf8").digest("hex");
					if (f == null) throw new Error(t);
					return f.constructor === ArrayBuffer && (f = new Uint8Array(f)), Array.isArray(f) || ArrayBuffer.isView(f) || f.constructor === v ? m.createHash(w).update(y(f)).digest("hex") : s(f);
				};
				return _;
			}, M = function(s, l) {
				return function(m, v) {
					return new F(m, l, !0).update(v)[s]();
				};
			}, x = function(s) {
				var l = M("hex", s);
				l.create = function(w) {
					return new F(w, s);
				}, l.update = function(w, y) {
					return l.create(w).update(y);
				};
				for (var m = 0; m < O.length; ++m) {
					var v = O[m];
					l[v] = M(v, s);
				}
				return l;
			};
			function P(s, l) {
				l ? (A[0] = A[16] = A[1] = A[2] = A[3] = A[4] = A[5] = A[6] = A[7] = A[8] = A[9] = A[10] = A[11] = A[12] = A[13] = A[14] = A[15] = 0, this.blocks = A) : this.blocks = [
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0
				], s ? (this.h0 = 3238371032, this.h1 = 914150663, this.h2 = 812702999, this.h3 = 4144912697, this.h4 = 4290775857, this.h5 = 1750603025, this.h6 = 1694076839, this.h7 = 3204075428) : (this.h0 = 1779033703, this.h1 = 3144134277, this.h2 = 1013904242, this.h3 = 2773480762, this.h4 = 1359893119, this.h5 = 2600822924, this.h6 = 528734635, this.h7 = 1541459225), this.block = this.start = this.bytes = this.hBytes = 0, this.finalized = this.hashed = !1, this.first = !0, this.is224 = s;
			}
			P.prototype.update = function(s) {
				if (!this.finalized) {
					var l, m = typeof s;
					if (m !== "string") {
						if (m === "object") {
							if (s === null) throw new Error(t);
							if (g && s.constructor === ArrayBuffer) s = new Uint8Array(s);
							else if (!Array.isArray(s) && (!g || !ArrayBuffer.isView(s))) throw new Error(t);
						} else throw new Error(t);
						l = !0;
					}
					for (var v, w = 0, y, _ = s.length, f = this.blocks; w < _;) {
						if (this.hashed && (this.hashed = !1, f[0] = this.block, this.block = f[16] = f[1] = f[2] = f[3] = f[4] = f[5] = f[6] = f[7] = f[8] = f[9] = f[10] = f[11] = f[12] = f[13] = f[14] = f[15] = 0), l) for (y = this.start; w < _ && y < 64; ++w) f[y >>> 2] |= s[w] << d[y++ & 3];
						else for (y = this.start; w < _ && y < 64; ++w) v = s.charCodeAt(w), v < 128 ? f[y >>> 2] |= v << d[y++ & 3] : v < 2048 ? (f[y >>> 2] |= (192 | v >>> 6) << d[y++ & 3], f[y >>> 2] |= (128 | v & 63) << d[y++ & 3]) : v < 55296 || v >= 57344 ? (f[y >>> 2] |= (224 | v >>> 12) << d[y++ & 3], f[y >>> 2] |= (128 | v >>> 6 & 63) << d[y++ & 3], f[y >>> 2] |= (128 | v & 63) << d[y++ & 3]) : (v = 65536 + ((v & 1023) << 10 | s.charCodeAt(++w) & 1023), f[y >>> 2] |= (240 | v >>> 18) << d[y++ & 3], f[y >>> 2] |= (128 | v >>> 12 & 63) << d[y++ & 3], f[y >>> 2] |= (128 | v >>> 6 & 63) << d[y++ & 3], f[y >>> 2] |= (128 | v & 63) << d[y++ & 3]);
						this.lastByteIndex = y, this.bytes += y - this.start, y >= 64 ? (this.block = f[16], this.start = y - 64, this.hash(), this.hashed = !0) : this.start = y;
					}
					return this.bytes > 4294967295 && (this.hBytes += this.bytes / 4294967296 << 0, this.bytes = this.bytes % 4294967296), this;
				}
			}, P.prototype.finalize = function() {
				if (!this.finalized) {
					this.finalized = !0;
					var s = this.blocks, l = this.lastByteIndex;
					s[16] = this.block, s[l >>> 2] |= c[l & 3], this.block = s[16], l >= 56 && (this.hashed || this.hash(), s[0] = this.block, s[16] = s[1] = s[2] = s[3] = s[4] = s[5] = s[6] = s[7] = s[8] = s[9] = s[10] = s[11] = s[12] = s[13] = s[14] = s[15] = 0), s[14] = this.hBytes << 3 | this.bytes >>> 29, s[15] = this.bytes << 3, this.hash();
				}
			}, P.prototype.hash = function() {
				var s = this.h0, l = this.h1, m = this.h2, v = this.h3, w = this.h4, y = this.h5, _ = this.h6, f = this.h7, S = this.blocks, z, C, B, V, k, W, R, L, E, q, Q;
				for (z = 16; z < 64; ++z) k = S[z - 15], C = (k >>> 7 | k << 25) ^ (k >>> 18 | k << 14) ^ k >>> 3, k = S[z - 2], B = (k >>> 17 | k << 15) ^ (k >>> 19 | k << 13) ^ k >>> 10, S[z] = S[z - 16] + C + S[z - 7] + B << 0;
				for (Q = l & m, z = 0; z < 64; z += 4) this.first ? (this.is224 ? (L = 300032, k = S[0] - 1413257819, f = k - 150054599 << 0, v = k + 24177077 << 0) : (L = 704751109, k = S[0] - 210244248, f = k - 1521486534 << 0, v = k + 143694565 << 0), this.first = !1) : (C = (s >>> 2 | s << 30) ^ (s >>> 13 | s << 19) ^ (s >>> 22 | s << 10), B = (w >>> 6 | w << 26) ^ (w >>> 11 | w << 21) ^ (w >>> 25 | w << 7), L = s & l, V = L ^ s & m ^ Q, R = w & y ^ ~w & _, k = f + B + R + T[z] + S[z], W = C + V, f = v + k << 0, v = k + W << 0), C = (v >>> 2 | v << 30) ^ (v >>> 13 | v << 19) ^ (v >>> 22 | v << 10), B = (f >>> 6 | f << 26) ^ (f >>> 11 | f << 21) ^ (f >>> 25 | f << 7), E = v & s, V = E ^ v & l ^ L, R = f & w ^ ~f & y, k = _ + B + R + T[z + 1] + S[z + 1], W = C + V, _ = m + k << 0, m = k + W << 0, C = (m >>> 2 | m << 30) ^ (m >>> 13 | m << 19) ^ (m >>> 22 | m << 10), B = (_ >>> 6 | _ << 26) ^ (_ >>> 11 | _ << 21) ^ (_ >>> 25 | _ << 7), q = m & v, V = q ^ m & s ^ E, R = _ & f ^ ~_ & w, k = y + B + R + T[z + 2] + S[z + 2], W = C + V, y = l + k << 0, l = k + W << 0, C = (l >>> 2 | l << 30) ^ (l >>> 13 | l << 19) ^ (l >>> 22 | l << 10), B = (y >>> 6 | y << 26) ^ (y >>> 11 | y << 21) ^ (y >>> 25 | y << 7), Q = l & m, V = Q ^ l & v ^ q, R = y & _ ^ ~y & f, k = w + B + R + T[z + 3] + S[z + 3], W = C + V, w = s + k << 0, s = k + W << 0, this.chromeBugWorkAround = !0;
				this.h0 = this.h0 + s << 0, this.h1 = this.h1 + l << 0, this.h2 = this.h2 + m << 0, this.h3 = this.h3 + v << 0, this.h4 = this.h4 + w << 0, this.h5 = this.h5 + y << 0, this.h6 = this.h6 + _ << 0, this.h7 = this.h7 + f << 0;
			}, P.prototype.hex = function() {
				this.finalize();
				var s = this.h0, l = this.h1, m = this.h2, v = this.h3, w = this.h4, y = this.h5, _ = this.h6, f = this.h7, S = i[s >>> 28 & 15] + i[s >>> 24 & 15] + i[s >>> 20 & 15] + i[s >>> 16 & 15] + i[s >>> 12 & 15] + i[s >>> 8 & 15] + i[s >>> 4 & 15] + i[s & 15] + i[l >>> 28 & 15] + i[l >>> 24 & 15] + i[l >>> 20 & 15] + i[l >>> 16 & 15] + i[l >>> 12 & 15] + i[l >>> 8 & 15] + i[l >>> 4 & 15] + i[l & 15] + i[m >>> 28 & 15] + i[m >>> 24 & 15] + i[m >>> 20 & 15] + i[m >>> 16 & 15] + i[m >>> 12 & 15] + i[m >>> 8 & 15] + i[m >>> 4 & 15] + i[m & 15] + i[v >>> 28 & 15] + i[v >>> 24 & 15] + i[v >>> 20 & 15] + i[v >>> 16 & 15] + i[v >>> 12 & 15] + i[v >>> 8 & 15] + i[v >>> 4 & 15] + i[v & 15] + i[w >>> 28 & 15] + i[w >>> 24 & 15] + i[w >>> 20 & 15] + i[w >>> 16 & 15] + i[w >>> 12 & 15] + i[w >>> 8 & 15] + i[w >>> 4 & 15] + i[w & 15] + i[y >>> 28 & 15] + i[y >>> 24 & 15] + i[y >>> 20 & 15] + i[y >>> 16 & 15] + i[y >>> 12 & 15] + i[y >>> 8 & 15] + i[y >>> 4 & 15] + i[y & 15] + i[_ >>> 28 & 15] + i[_ >>> 24 & 15] + i[_ >>> 20 & 15] + i[_ >>> 16 & 15] + i[_ >>> 12 & 15] + i[_ >>> 8 & 15] + i[_ >>> 4 & 15] + i[_ & 15];
				return this.is224 || (S += i[f >>> 28 & 15] + i[f >>> 24 & 15] + i[f >>> 20 & 15] + i[f >>> 16 & 15] + i[f >>> 12 & 15] + i[f >>> 8 & 15] + i[f >>> 4 & 15] + i[f & 15]), S;
			}, P.prototype.toString = P.prototype.hex, P.prototype.digest = function() {
				this.finalize();
				var s = this.h0, l = this.h1, m = this.h2, v = this.h3, w = this.h4, y = this.h5, _ = this.h6, f = this.h7, S = [
					s >>> 24 & 255,
					s >>> 16 & 255,
					s >>> 8 & 255,
					s & 255,
					l >>> 24 & 255,
					l >>> 16 & 255,
					l >>> 8 & 255,
					l & 255,
					m >>> 24 & 255,
					m >>> 16 & 255,
					m >>> 8 & 255,
					m & 255,
					v >>> 24 & 255,
					v >>> 16 & 255,
					v >>> 8 & 255,
					v & 255,
					w >>> 24 & 255,
					w >>> 16 & 255,
					w >>> 8 & 255,
					w & 255,
					y >>> 24 & 255,
					y >>> 16 & 255,
					y >>> 8 & 255,
					y & 255,
					_ >>> 24 & 255,
					_ >>> 16 & 255,
					_ >>> 8 & 255,
					_ & 255
				];
				return this.is224 || S.push(f >>> 24 & 255, f >>> 16 & 255, f >>> 8 & 255, f & 255), S;
			}, P.prototype.array = P.prototype.digest, P.prototype.arrayBuffer = function() {
				this.finalize();
				var s = /* @__PURE__ */ new ArrayBuffer(this.is224 ? 28 : 32), l = new DataView(s);
				return l.setUint32(0, this.h0), l.setUint32(4, this.h1), l.setUint32(8, this.h2), l.setUint32(12, this.h3), l.setUint32(16, this.h4), l.setUint32(20, this.h5), l.setUint32(24, this.h6), this.is224 || l.setUint32(28, this.h7), s;
			};
			function F(s, l, m) {
				var v, w = typeof s;
				if (w === "string") {
					var y = [], _ = s.length, f = 0, S;
					for (v = 0; v < _; ++v) S = s.charCodeAt(v), S < 128 ? y[f++] = S : S < 2048 ? (y[f++] = 192 | S >>> 6, y[f++] = 128 | S & 63) : S < 55296 || S >= 57344 ? (y[f++] = 224 | S >>> 12, y[f++] = 128 | S >>> 6 & 63, y[f++] = 128 | S & 63) : (S = 65536 + ((S & 1023) << 10 | s.charCodeAt(++v) & 1023), y[f++] = 240 | S >>> 18, y[f++] = 128 | S >>> 12 & 63, y[f++] = 128 | S >>> 6 & 63, y[f++] = 128 | S & 63);
					s = y;
				} else if (w === "object") {
					if (s === null) throw new Error(t);
					if (g && s.constructor === ArrayBuffer) s = new Uint8Array(s);
					else if (!Array.isArray(s) && (!g || !ArrayBuffer.isView(s))) throw new Error(t);
				} else throw new Error(t);
				s.length > 64 && (s = new P(l, !0).update(s).array());
				var z = [], C = [];
				for (v = 0; v < 64; ++v) {
					var B = s[v] || 0;
					z[v] = 92 ^ B, C[v] = 54 ^ B;
				}
				P.call(this, l, m), this.update(C), this.oKeyPad = z, this.inner = !0, this.sharedMemory = m;
			}
			F.prototype = new P(), F.prototype.finalize = function() {
				if (P.prototype.finalize.call(this), this.inner) {
					this.inner = !1;
					var s = this.array();
					P.call(this, this.is224, this.sharedMemory), this.update(this.oKeyPad), this.update(s), P.prototype.finalize.call(this);
				}
			};
			var b = N();
			b.sha256 = b, b.sha224 = N(!0), b.sha256.hmac = x(), b.sha224.hmac = x(!0), h ? r.exports = b : (a.sha256 = b.sha256, a.sha224 = b.sha224, p && define(function() {
				return b;
			}));
		})();
	})(), 1).sha256;
	function er(e = "") {
		const r = String(e || ""), t = r.lastIndexOf("."), n = Math.max(r.lastIndexOf("/"), r.lastIndexOf("\\"));
		return t === -1 || t < n ? "" : r.slice(t).toLowerCase();
	}
	const ve = "local/", Hr = "session-local-source", Jr = /* @__PURE__ */ new Map([
		[".png", "image/png"],
		[".jpg", "image/jpeg"],
		[".jpeg", "image/jpeg"],
		[".webp", "image/webp"],
		[".gif", "image/gif"]
	]);
	function rr(e = "") {
		return Jr.get(er(e)) || "";
	}
	function Vr(e = "") {
		const r = ae(e);
		return !r.startsWith("local/") || r.includes("..") || !rr(r) || r.split("/").some((t) => !t || t === "." || /[\p{Cc}]/u.test(t)) ? "" : r;
	}
	function qr(e, r = "source") {
		return String(e || "").trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").replace(/\s+/g, " ").split("/").filter(Boolean).join("-").trim() || r;
	}
	function ae(e = "") {
		return String(e || "").trim().replace(/\\/g, "/").replace(/^\/+/, "");
	}
	function Xr(e = "") {
		return ae(e).split("/").filter(Boolean)[1] || "";
	}
	function Kr(e = "") {
		const r = ae(e).replace(/\/+$/, "");
		if (!r.startsWith("local/") || r.includes("..")) return "";
		const t = r.split("/").filter(Boolean);
		return t.length < 2 ? "" : t.length === 2 ? ve : `${ve}${t[1]}/`;
	}
	function Gr(e = "") {
		const r = ae(e), t = Kr(r);
		return !t || !r.startsWith(t) ? "" : r.slice(t.length);
	}
	function tr(e = "", r = "source") {
		const t = ae(e).replace(/\/+$/, "");
		return t === "local" ? ve : t.startsWith("local/") && !t.includes("..") && t.split("/").filter(Boolean).length >= 2 ? `${t}/` : `${ve}${qr(r, "source")}/`;
	}
	function Yr(e = "") {
		const r = ae(e).replace(/^\/+|\/+$/g, "");
		return !r || r.includes("..") ? "" : r;
	}
	function Qr(e = []) {
		const r = /* @__PURE__ */ new Set();
		return e.forEach((t) => {
			const n = String(t?.relativePath || "").split("/").filter(Boolean).slice(0, -1);
			n.forEach((a, o) => {
				r.add(n.slice(0, o + 1).join("/"));
			});
		}), Array.from(r).sort((t, n) => t.localeCompare(n, "zh-CN"));
	}
	function Zr(e = {}, r = "") {
		return Object.prototype.hasOwnProperty.call(e, "originalContent") ? e.originalContent === null ? null : typeof e.originalContent == "string" ? e.originalContent : r : r;
	}
	function Ne(e = {}) {
		if (!e || typeof e != "object") return null;
		const r = ae(e.path || e.publicPath || "");
		if (!r.startsWith("local/") || r.includes("..")) return null;
		const t = String(e.name || "").trim() || r.split("/").pop() || "file", n = {
			path: r,
			publicPath: r,
			relativePath: ae(e.relativePath || Gr(r) || t) || t,
			name: t,
			source: Hr,
			extension: er(r),
			rootPath: tr(e.rootPath, Xr(r) || "source")
		};
		if (e.kind === "image") return !Vr(r) || e.mimeType !== rr(r) || !Number.isSafeInteger(e.sizeBytes) || e.sizeBytes < 1 || typeof e.blobId != "string" || !e.blobId ? null : {
			...n,
			kind: "image",
			mimeType: e.mimeType,
			sizeBytes: e.sizeBytes,
			blobId: e.blobId
		};
		const a = typeof e.content == "string" ? e.content : "";
		return {
			...n,
			sizeBytes: Math.max(0, Number(e.sizeBytes) || new TextEncoder().encode(a).length),
			content: a,
			originalContent: Zr(e, a),
			...typeof e.originalGroupHash == "string" ? { originalGroupHash: e.originalGroupHash } : {}
		};
	}
	function et({ sourceId: e, label: r, rootPath: t, importedAt: n, files: a, directories: o } = {}) {
		const u = String(r || "").trim() || "source", h = Array.isArray(a) ? a.map(Ne).filter((p) => p !== null) : [];
		return {
			sourceId: String(e || "").trim(),
			label: u,
			rootPath: tr(t, u),
			importedAt: Number.isFinite(Number(n)) ? Number(n) : Date.now(),
			files: h,
			directories: Array.from(/* @__PURE__ */ new Set([...Array.isArray(o) ? o.map(Yr).filter(Boolean) : [], ...Qr(h)])).sort((p, g) => p.localeCompare(g, "zh-CN"))
		};
	}
	function rt(e = []) {
		return Array.isArray(e) ? e.map((r) => {
			if (!r || typeof r != "object") return null;
			const t = String(r.sourceId || "").trim();
			if (!t) return null;
			const n = Array.isArray(r.files) ? r.files.map(Ne).filter((a) => a !== null) : [];
			return et({
				sourceId: t,
				label: r.label,
				rootPath: r.rootPath,
				importedAt: r.importedAt,
				files: n,
				directories: r.directories
			});
		}).filter((r) => r !== null).filter((r) => r.files.length || r.directories.length || r.rootPath) : [];
	}
	function tt(e = []) {
		const r = rt(e), t = /* @__PURE__ */ new Set(), n = /* @__PURE__ */ new Set([ve]), a = /* @__PURE__ */ new Set(), o = /* @__PURE__ */ new Set(), u = [];
		return r.forEach((h) => {
			const p = String(h?.sourceId || "").trim(), g = String(h?.rootPath || "").trim();
			p ? a.has(p) ? u.push(`duplicate_source_id:${p}`) : a.add(p) : u.push("missing_source_id"), g ? o.has(g) ? u.push(`duplicate_root_path:${g}`) : (o.add(g), n.add(g)) : u.push("missing_root_path"), (Array.isArray(h?.directories) ? h.directories : []).forEach((i) => {
				const c = `${g}${String(i || "").replace(/\/+$/, "")}/`;
				n.add(c);
			}), (Array.isArray(h?.files) ? h.files : []).forEach((i) => {
				const c = String(i?.publicPath || i?.path || "").trim();
				if (!c) {
					u.push("missing_file_path");
					return;
				}
				if (t.has(c)) {
					u.push(`duplicate_file_path:${c}`);
					return;
				}
				t.add(c), c.startsWith(g) || u.push(`file_outside_root:${c}`);
				const d = String(i?.relativePath || "").trim();
				d && c.slice(g.length) !== d && u.push(`relative_path_mismatch:${c}`);
			});
		}), t.forEach((h) => {
			const p = h.split("/");
			let g = "";
			for (let i = 0; i < p.length - 1; i += 1) g = g ? `${g}${p[i]}/` : `${p[i]}/`, t.has(g.replace(/\/+$/, "")) && u.push(`file_directory_conflict:${g}`);
		}), n.forEach((h) => {
			const p = String(h || "").replace(/\/+$/, "");
			p && t.has(p) && u.push(`file_directory_conflict:${p}`);
		}), {
			ok: u.length === 0,
			errors: u
		};
	}
	function nt(e = []) {
		return tt(e);
	}
	Object.freeze({
		title: "Редактировать карточку персонажа",
		open: "Открыть файл карточки персонажа",
		save: "Записать в карточку персонажа",
		saved: "Записано в карточку персонажа",
		assets: "Картинки карточки персонажа",
		openCurrent: "Редактировать текущую карточку персонажа",
		openHint: "Редактировать записи, регулярные выражения и регулярные задачи по названию",
		checkRules: "Посмотреть правила",
		testRules: "Проверить с помощником",
		testRequest: "请帮我测试当前文件涉及的变量玩法。有错误就修复并重新测试，告诉我结果。",
		variableFiles: {
			variables: "Правила переменных",
			"definition.json": "Определение правил",
			functions: "Функции расчёта",
			tools: "Инструменты модели",
			scripts: "Скрипты этапов"
		},
		savedLater: "Записано содержимое на момент нажатия; последующие правки остаются в рабочей области",
		noCard: "Сначала откройте карточку персонажа",
		changedCard: "Текущая карточка персонажа сменилась; вернитесь к нужной карточке и повторите запись",
		setAvatar: "Сменить обложку карточки персонажа",
		avatarSaved: (e) => `Обложка «${e}» заменена`,
		avatarTarget: "Укажите карточку персонажа, у которой нужно сменить обложку.",
		avatarUnsafeFileName: "Имя файла этой карточки персонажа не позволяет безопасно сменить обложку. Переименуйте карточку в менеджере карточек, убрав «.png» из названия, и повторите.",
		avatarImageMissing: "Не удалось найти это изображение в рабочей области; выберите изображение, которое всё ещё находится в рабочей области.",
		avatarImageInvalid: "Не удалось открыть это изображение; обложка не изменена. Выберите другое изображение.",
		avatarSaveFailed: (e) => `SillyTavern не принял замену изображения (HTTP ${e}).`,
		avatarUnconfirmed: "Не удалось подтвердить замену обложки; проверьте аватар персонажа, прежде чем повторять.",
		avatarRefreshFailed: "Обновите страницу, чтобы увидеть новый аватар.",
		conflict: "Версия в SillyTavern отличается от исходной, записанной в черновике. Этот пункт не записан, черновик сохранён.",
		missingOriginal: "Этот пункт уже есть в SillyTavern, но в черновике рабочей области нет исходной версии для сравнения. Пункт не записан, черновик сохранён.",
		overwriteSelection: "Файлы, указанные для перезаписи, должны входить в файлы текущей записи.",
		overwriteVariableFile: "Правила переменных сохраняются пакетом целиком; перезапись по отдельным файлам невозможна. Черновик сохранён.",
		designTitle: "Дизайн-документ карточки персонажа",
		designReadFailed: "Не удалось прочитать дизайн-документ; проверьте подключение к SillyTavern и повторите.",
		designWriteFailed: "Не удалось сохранить дизайн-документ; проверьте подключение к SillyTavern и повторите.",
		designDeleteFailed: "Не удалось удалить дизайн-документ; проверьте подключение к SillyTavern и повторите.",
		designMoveConflict: "Под новым названием уже есть другой дизайн-документ. Сначала сохраните оба варианта в рабочей области, устраните дубликат и повторите.",
		designDraftConflict: "Дизайн-документ обновился в SillyTavern, черновик рабочей области сохранён. Сначала сохраните нужные черновики, затем прочитайте дизайн-документ заново для объединения.",
		designWorkspaceChanged: "Во время чтения содержимое рабочей области изменилось; ваши правки сохранены. Откройте файл карточки персонажа заново.",
		lifecyclePending: (e, r) => r ? `Карточка персонажа переименована; перенос рабочей области и дизайн-документа из «${e}» в «${r}» ещё не завершён.` : `Карточка персонажа «${e}» удалена; очистка рабочей области и дизайн-документа ещё не завершена.`,
		lifecycleRetry: "Нажмите на это уведомление, чтобы повторить; повторное открытие файла нужной карточки тоже запустит попытку. После обновления страницы обработка продолжится.",
		lifecycleRestoreFailed: "Не удалось восстановить незавершённые переименования и удаления карточек персонажей. Остальные функции доступны; нажмите на это уведомление, чтобы повторить.",
		lifecycleRecordRetry: "Запись восстановления ещё не сохранена. Не закрывайте страницу и нажмите на это уведомление, чтобы повторить.",
		missing: "В рабочей области нет этого файла",
		unsupported: "У этого файла нет места для записи в карточку персонажа",
		invalidObject: "Настройки должны быть JSON-объектом",
		identity: "Поле id существующих записей нужно сохранять; для новых записей используйте отдельный файл и новый id.",
		invalidDocument: "Файл записи должен содержать JSON-настройки (id, name, settings) между двумя строками ---, далее идёт текст или скрипт.",
		invalidIdentity: "Поле id записи лорбука должно быть неотрицательным целым; id регулярного выражения и регулярной задачи — непустой строкой.",
		documentSettings: "Название указывается в name, текст или скрипт — после блока настроек; в settings указываются только остальные настройки.",
		duplicateIdentity: "Несколько файлов рабочей области указывают на одну запись; сначала объедините правки.",
		unnamed: "Без названия",
		body: "Текст",
		settings: "Настроить",
		script: "Скрипт",
		replacement: "Замена",
		source: "Полный файл",
		assetInvalid: "Данные картинки карточки персонажа не совпадают с исходным файлом; выберите изображение заново.",
		damagedAsset: (e, r) => `Данные изображения №${e}${r ? ` (${r})` : ""} повреждены. Исходная запись сохранена в карточке персонажа; изображение можно заменить или удалить.`,
		assetMissing: "Не удалось найти исходное изображение для этого ключа.",
		assetDraftNote: "Черновик обновлён; изменения вступят в силу после записи в карточку персонажа",
		assetDraftUnchanged: "Содержимое черновика не изменилось; в карточке персонажа действует результат записи",
		assetActions: {
			list: "Посмотреть картинки карточки персонажа",
			read: "Предпросмотр картинки карточки персонажа",
			set: "Задать черновик картинки карточки персонажа",
			remove: "Удалить черновик картинки карточки персонажа"
		},
		assetListIncomplete: "Некоторые файлы задач не читаются; исправьте перечисленные файлы и снова откройте изображения.",
		assetListSummary: (e, r) => `Прочитано задач с изображениями: ${e}${r ? `; файлов задач не читается: ${r}` : ""}`,
		assetImageLabel: (e, r) => `${e} · ${r}`,
		assetDraftImageMissing: (e, r) => `У черновика картинки с ключом «${e}» отсутствует исходное изображение (${r}). Выберите изображение заново, задайте его этому ключу и запишите в карточку персонажа.`,
		assetOpenRequired: "Сначала откройте рабочую область текущей карточки персонажа.",
		assetTaskPath: "Укажите файл задачи изображений в папке tasks/ текущей карточки персонажа.",
		assetTaskRequired: "Этот файл не является отдельной задачей изображений; укажите для изображения новый файл задачи.",
		assetKey: "Ключ изображения должен начинаться с латинской буквы или цифры и содержать не более 80 символов; допустимы латинские буквы, цифры, точка, подчёркивание и дефис.",
		folders: {
			cards: "Карточка персонажа",
			assets: "Картинки карточки персонажа",
			world_book: "Лорбук",
			regex: "Регулярные выражения",
			tasks: "Регулярные задачи",
			message: "Пролог"
		},
		fields: {
			"design.md": "Дизайн-документ",
			"card.json": "Материалы персонажа",
			"description.md": "Описание персонажа",
			"personality.md": "Характер",
			"scenario.md": "Сцена",
			"mes_example.md": "Примеры диалога",
			"system_prompt.md": "Системный промпт",
			"post_history_instructions.md": "Инструкции после истории",
			"creator_notes.md": "Заметки создателя"
		},
		greeting: (e) => e === 0 ? "Первое приветствие" : `Альтернативное приветствие ${e}`,
		greetingGap: "Новое приветствие должно идти после текущих номеров",
		unconfirmed: "Не удалось подтвердить результат записи; прочитайте содержимое SillyTavern заново",
		noFiles: "Укажите файлы для записи",
		unsupportedSetting: "В card.json редактируются только название, теги, автор, версия и основной лорбук; текст и записи редактируйте в соответствующих файлах",
		help: "Файлы редактируются в рабочей области; карточка персонажа меняется только после записи.",
		failed: "Часть файлов не записана",
		unchanged: "Содержимое не изменилось"
	});
	function at(e) {
		return new Map(e.flatMap((r) => r.files.filter((t) => t.kind === "image").map((t) => [t.blobId, t])));
	}
	const ge = {
		title: "Архив SillyTavern",
		upload: "Сохранить локальные данные в SillyTavern",
		restore: "Синхронизировать из SillyTavern на устройство",
		uploadConfirm: "Сохранит историю чата и рабочую область помощника 小白X с этого устройства в SillyTavern. Если архив уже есть, он будет заменён. Данные этого устройства останутся.",
		restoreConfirm: "Заменит историю чата и рабочую область помощника 小白X на этом устройстве архивом SillyTavern. Уникальные данные этого устройства будут перезаписаны, архив SillyTavern останется.",
		save: "Сохранить в SillyTavern",
		replace: "Заменить локальные данные",
		cancel: "Отмена",
		close: "Закрыть",
		stopWaiting: "Остановить ожидание",
		saving: "Сохранение в SillyTavern…",
		restoring: "Загрузка архива…",
		unpacking: "Распаковка и проверка архива…",
		applying: "Восстановление истории чата и рабочей области…",
		downloadProgress(e, r, t) {
			const [n, a] = r >= 1e6 ? ["MB", 1e6] : r >= 1e3 ? ["kB", 1e3] : ["B", 1], o = (u) => Number((u / a).toFixed(1));
			return `${o(e)} / ${o(r)} ${n} · ${t}%`;
		},
		uploaded: "Сохранено в SillyTavern",
		restored: "Восстановлено из SillyTavern",
		busy: "Дождитесь завершения текущей операции, прежде чем использовать архив SillyTavern.",
		edit: "Сначала завершите редактирование сообщения.",
		unsaved: "Есть несохранённые изменения в рабочей области — сначала сохраните их.",
		invalid: "Архив неполный или повреждён.",
		version: "Эта версия архива не поддерживается текущим помощником.",
		tooLarge: "Архив превышает 256 MiB и не может быть безопасно обработан на этом устройстве.",
		unreadable: "Устройству не удалось прочитать данные архива.",
		missing: "У этой учётной записи SillyTavern ещё нет архива помощника 小白X.",
		unknown: "Загрузка прервана; не удалось подтвердить, получил ли SillyTavern архив. Проверьте соединение и повторите попытку.",
		http: (e) => `Запрос к файлам SillyTavern завершился с ошибкой (${e}).`
	}, nr = Object.freeze({
		pending: "Ожидает",
		in_progress: "Выполняется",
		completed: "Выполнено"
	}), ar = 12, ir = 160;
	function sr(e) {
		return Array.isArray(e) && e.length <= ar && e.every((r) => r && typeof r == "object" && Object.keys(r).length === 2 && typeof r.content == "string" && r.content.trim().length > 0 && r.content.length <= ir && !/[\r\n]/u.test(r.content) && typeof r.status == "string" && Object.hasOwn(nr, r.status));
	}
	[
		"Save the current task checklist. Each successful write replaces the previous checklist.",
		"Update promptly when a stage finishes or the approach changes.",
		"When moving to the next step, mark the finished step complete and the next step in progress in one write.",
		"Before giving the final reply, update the checklist if it differs from the actual progress. Leave unfinished steps unchecked and explain in the reply what remains and why.",
		"Returns {ok:true} after saving. Validation or save failures return ok:false, error and message, and leave the previous checklist unchanged."
	].join(`
`), Object.keys(nr);
	const or = "littlewhitebox-assistant-backup", lr = 1, ye = "assistant.json", ie = "manifest.json", fr = (e) => `images/${e}`, Y = (e) => e !== null && typeof e == "object" && !Array.isArray(e), Fe = (e) => Array.isArray(e) && e.every((r) => typeof r == "string");
	function U(e) {
		if (!e) throw new Error(ge.invalid);
	}
	var hr = class extends Error {};
	function pe(e) {
		if (e > 268435456) throw new hr(ge.tooLarge);
	}
	function cr(e) {
		try {
			return JSON.parse(Ye(e));
		} catch {
			throw new Error(ge.invalid);
		}
	}
	function ur(e) {
		U(Y(e) && Array.isArray(e.messages) && Array.isArray(e.plans) && Array.isArray(e.compactions) && e.compactions.every(Y) && Fe(e.archivedSkillIds) && Array.isArray(e.localSources) && Fe(e.deletedCardFiles));
		for (const n of e.messages) U(Y(n) && [
			"user",
			"assistant",
			"tool",
			"notice"
		].includes(n.role) && typeof n.content == "string" && !n.streaming && !n.approvalRequest && !("sessionId" in n) && !("order" in n) && (n.compactionEpoch === void 0 || Number.isSafeInteger(n.compactionEpoch) && n.compactionEpoch >= 0 && n.compactionEpoch <= e.compactions.length) && (n.toolCalls === void 0 || Array.isArray(n.toolCalls) && n.toolCalls.every((a) => Y(a) && typeof a.id == "string" && typeof a.name == "string" && typeof a.arguments == "string")) && (n.thoughts === void 0 || Array.isArray(n.thoughts) && n.thoughts.every((a) => Y(a) && typeof a.text == "string")) && (n.attachments === void 0 || Array.isArray(n.attachments) && n.attachments.every((a) => Y(a) && a.kind === "image" && typeof a.name == "string")));
		for (const n of e.compactions) {
			if (n.plan !== void 0) {
				const a = n.plan;
				U(Y(a) && sr(a.steps) && a.steps.length > 0 && (a.throughUser === void 0 || a.throughUser === !0) && (a.inHistory === void 0 || a.inHistory === !0));
			}
			n.turnStart?.planSteps !== void 0 && U(sr(n.turnStart.planSteps));
		}
		const r = /* @__PURE__ */ new Set();
		for (const n of e.plans) U(Y(n) && typeof n.id == "string" && n.id && !r.has(n.id) && !("sessionId" in n) && typeof n.title == "string" && typeof n.status == "string"), r.add(n.id);
		const t = /* @__PURE__ */ new Map();
		for (const n of e.localSources) {
			U(Y(n) && typeof n.sourceId == "string" && n.sourceId && typeof n.rootPath == "string" && Array.isArray(n.files) && Fe(n.directories));
			for (const a of n.files) {
				const o = Y(a) && Ne(a);
				if (U(o && o.path === a.path && (a.kind === "image" || typeof a.content == "string")), a.kind !== "image") continue;
				const u = t.get(a.blobId);
				U(!u || u.mimeType === a.mimeType && u.sizeBytes === a.sizeBytes), t.set(a.blobId, a);
			}
		}
		return U(nt(e.localSources).ok && e.deletedCardFiles.every((n) => n.startsWith("local/cards/") && !n.includes(".."))), [...at(e.localSources).values()];
	}
	async function st({ data: e, blobs: r }) {
		const t = ur(e);
		U(t.length === r.length);
		const n = Ae(JSON.stringify(e)), a = { [ye]: n }, o = { [ye]: je(n) };
		let u = n.length;
		for (const [p, g] of r.entries()) U(g instanceof Blob && g.size === t[p].sizeBytes && g.type === t[p].mimeType), u += g.size;
		pe(u);
		for (const [p, g] of r.entries()) {
			const i = new Uint8Array(await g.arrayBuffer()), c = fr(p);
			o[c] = je(i), a[c] = [i, { level: 0 }];
		}
		a[ie] = Ae(JSON.stringify({
			format: or,
			version: lr,
			hashes: o
		})), pe(u + a[ie].length);
		const h = $r(a, { level: 1 });
		return pe(h.length), h;
	}
	function ot(e) {
		pe(e.byteLength);
		let r, t = 0;
		const n = /* @__PURE__ */ new Set();
		try {
			r = Mr(e, { filter(h) {
				return U(!n.has(h.name) && (h.name === ie || h.name === ye || /^images\/\d+$/.test(h.name))), n.add(h.name), t += h.originalSize, pe(t), !0;
			} });
		} catch (h) {
			throw h instanceof hr ? h : new Error(ge.invalid, { cause: h });
		}
		U(r[ie] && r[ye]);
		const a = cr(r[ie]);
		if (U(a?.format === or), a.version !== lr) throw new Error(ge.version);
		U(Y(a.hashes) && n.size === Object.keys(a.hashes).length + 1);
		for (const h of n) h !== ie && U(je(r[h]) === a.hashes[h]);
		const o = cr(r[ye]), u = ur(o);
		return U(n.size === u.length + 2), {
			data: o,
			blobs: u.map((h, p) => {
				const g = r[fr(p)];
				return U(g && g.byteLength === h.sizeBytes), new Blob([g], { type: h.mimeType });
			})
		};
	}
	self.onmessage = async ({ data: { operation: e, value: r } }) => {
		try {
			if (e === "encode") {
				const t = await st(r);
				self.postMessage({ value: t }, [t.buffer]);
			} else self.postMessage({ value: ot(r) });
		} catch (t) {
			self.postMessage({ error: String(t?.message || t) });
		}
	};
})();
