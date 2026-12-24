// Same energy, gradient and lower-triangle assembly order as newton.ts.
// A slot packs the block index above two bits. Bit 0 means transpose.
// Blocks have 8-byte alignment, so use memcpy for unaligned SIMD access.
typedef double Pair __attribute__((vector_size(16)));

static Pair load_pair(const double *p) {
    Pair v;
    __builtin_memcpy(&v, p, sizeof v);
    return v;
}

static void add_pair(double *p, Pair v) {
    v = load_pair(p) + v;
    __builtin_memcpy(p, &v, sizeof v);
}

// Both thread directions use the same piecewise law. Select each lane
// independently, keeping the scalar operation order inside each branch.
static Pair below_onset(Pair stretch, double onset, Pair lo, Pair hi) {
    typedef long long Mask __attribute__((vector_size(16)));
    Mask m = stretch < onset;
    return (Pair)((m & (Mask)lo) | (~m & (Mask)hi));
}

static double safe_length(double x) { return x < 1e-10 ? 1e-10 : x; }

static void stiffness(double *K, const double *f, double length, double q, double r, double th) {
    double il = 1 / safe_length(length);
    double a = 0.5 * th * r, b = 0.5 * th * q * il;
    for (int i = 0; i < 3; ++i)
        for (int j = i; j < 3; ++j) {
            double v = (a-b) * (f[i]*il) * (f[j]*il);
            K[3*i+j] = K[3*j+i] = i == j ? v + b : v;
        }
}

double membrane(unsigned count, const unsigned *faces, const double *inv,
                const double *weight, const unsigned *slots, const double *P,
                double *grad, double *blocks, int derivatives,
                const double *material) {
    const double mu = material[0], lm = material[1], th = material[2], onset = material[3];
    double E = 0;
    for (unsigned t = 0; t < count; ++t) {
        const unsigned *tri = faces + 3*t;
        const double *D = inv + 4*t;
        double f[6];
        for (int k = 0; k < 3; ++k) {
            double e1 = P[3*tri[1]+k] - P[3*tri[0]+k];
            double e2 = P[3*tri[2]+k] - P[3*tri[0]+k];
            f[k] = e1*D[0] + e2*D[2];
            f[3+k] = e1*D[1] + e2*D[3];
        }
        double nx = f[1]*f[5] - f[2]*f[4];
        double ny = f[2]*f[3] - f[0]*f[5];
        double nz = f[0]*f[4] - f[1]*f[3];
        double J = safe_length(__builtin_sqrt(nx*nx + ny*ny + nz*nz));
        double l0 = __builtin_sqrt(f[0]*f[0] + f[1]*f[1] + f[2]*f[2]);
        double l1 = __builtin_sqrt(f[3]*f[3] + f[4]*f[4] + f[5]*f[5]);
        Pair stretch = {l0-1, l1-1};
        Pair z = __builtin_elementwise_max(stretch, (Pair){0,0});
        Pair p = below_onset(z, onset, z*z*z/(3*onset), z*z - onset*z + onset*onset/3);
        double w = weight[t];
        E += w * (0.5*mu*(l0*l0 + l1*l1 - 2) - mu*(J-1) +
                  0.5*lm*(J-1)*(J-1) + 0.5*th*(p[0]+p[1]));
        if (!derivatives) continue;

        Pair q = below_onset(z, onset, z*z/onset, 2*z-onset);
        Pair r = below_onset(z, onset, 2*z/onset, (Pair){2,2});

        // Derivatives of area stretch with respect to the deformation columns.
        double hx = nx/J, hy = ny/J, hz = nz/J;
        double dJ[6] = {f[4]*hz-f[5]*hy, f[5]*hx-f[3]*hz, f[3]*hy-f[4]*hx,
                        hy*f[2]-hz*f[1], hz*f[0]-hx*f[2], hx*f[1]-hy*f[0]};
        double pr = lm*(J-1) - mu;
        double tension0 = 0.5*th*q[0]/safe_length(l0);
        double tension1 = 0.5*th*q[1]/safe_length(l1);
        double beta[6] = {-(D[0]+D[2]), -(D[1]+D[3]), D[0], D[1], D[2], D[3]};
        double g[3][3], K0[9], K1[9];
        for (int v = 0; v < 3; ++v) {
            double b0 = beta[2*v], b1 = beta[2*v+1];
            for (int k = 0; k < 3; ++k) {
                double p0 = w*(mu*f[k] + pr*dJ[k] + tension0*f[k]);
                double p1 = w*(mu*f[3+k] + pr*dJ[3+k] + tension1*f[3+k]);
                unsigned i = 3*tri[v]+k;
                grad[i] = grad[i] + b0*p0 + b1*p1;
                g[v][k] = b0*dJ[k] + b1*dJ[3+k];
            }
        }
        if (!blocks) continue; // Gradient only, preserving a previous factor.
        stiffness(K0, f, l0, q[0], r[0], th);
        stiffness(K1, f+3, l1, q[1], r[1], th);
        #pragma clang loop unroll(full)
        for (int v = 0; v < 3; ++v) {
            for (int u = 0; u <= v; ++u) {
                double b0 = beta[2*v]*beta[2*u], b1 = beta[2*v+1]*beta[2*u+1];
                unsigned slot = *slots++;
                double *L = blocks + 9*(slot >> 2);
                // Scale before transposing: (lm*x)*y and (lm*y)*x may round
                // differently. K0 and K1 are mirrored exactly by stiffness().
                const double scaled[3] = {lm*g[v][0], lm*g[v][1], lm*g[v][2]};
                const double *left = slot & 1 ? g[u] : scaled;
                const double *right = slot & 1 ? scaled : g[u];
                double diagonal = mu*(b0+b1);
                // Four contiguous pairs (00,01), (02,10), (11,12), (20,21)
                // and a scalar (22). Only the second pair straddles rows.
                Pair d = {diagonal, 0};
                Pair xy = load_pair(right), zx = {right[2], right[0]}, yz = load_pair(right+1);
                add_pair(L, w*(d + left[0]*xy + b0*load_pair(K0) + b1*load_pair(K1)));
                add_pair(L+2, w*((Pair){0,0} + load_pair(left)*zx + b0*load_pair(K0+2) + b1*load_pair(K1+2)));
                add_pair(L+4, w*(d + left[1]*yz + b0*load_pair(K0+4) + b1*load_pair(K1+4)));
                add_pair(L+6, w*((Pair){0,0} + left[2]*xy + b0*load_pair(K0+6) + b1*load_pair(K1+6)));
                L[8] += w*(diagonal + left[2]*right[2] + b0*K0[8] + b1*K1[8]);
            }
        }
    }
    return E;
}

// Use the same atan2 as the host, including its signed-zero behaviour.
__attribute__((import_module("env"), import_name("atan2")))
extern double angle(double y, double x);

typedef struct { double x, y, z; } Vec;
static Vec sub(Vec a, Vec b) { return (Vec){a.x-b.x, a.y-b.y, a.z-b.z}; }
static double dot(Vec a, Vec b) { return a.x*b.x + a.y*b.y + a.z*b.z; }
static Vec cross(Vec a, Vec b) {
    return (Vec){a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x};
}

static double dihedral(Vec a, Vec b, Vec c, Vec d, double g[4][3], int derivatives) {
    Vec p = cross(sub(c,a), sub(d,a)), q = cross(sub(d,b), sub(c,b));
    Vec e = sub(d,c);
    double len = __builtin_sqrt(dot(e,e)), s1 = dot(p,p), s2 = dot(q,q);
    if (s1 == 0 || s2 == 0) return __builtin_nan("");
    if (derivatives) {
        double a0 = dot(sub(a,d),e)/len, a1 = dot(sub(b,d),e)/len;
        double b0 = dot(sub(a,c),e)/len, b1 = dot(sub(b,c),e)/len;
        double u[3] = {p.x/s1, p.y/s1, p.z/s1};
        double v[3] = {q.x/s2, q.y/s2, q.z/s2};
        for (int i = 0; i < 3; ++i) {
            g[0][i] = -len*u[i];
            g[1][i] = -len*v[i];
            g[2][i] = -a0*u[i] - a1*v[i];
            g[3][i] = b0*u[i] + b1*v[i];
        }
    }
    return angle(dot(e,cross(p,q))/len, dot(p,q));
}

static inline __attribute__((always_inline)) void outer(double *blocks, unsigned slot, const double *a, const double *b, double w) {
    if (slot & 1) { const double *tmp = a; a = b; b = tmp; }
    double *L = blocks + 9*(slot >> 2);
    Pair xy = load_pair(b);
    for (int i = 0; i < 3; ++i) {
        double wi = w*a[i];
        add_pair(L+3*i, wi*xy);
        L[3*i+2] += wi*b[2];
    }
}

static inline __attribute__((always_inline)) double bending_loop(unsigned count, const unsigned *hinges, const double *rest,
               const double *weight, const int *slots, const Vec *P,
               double *grad, double *blocks, int derivatives) {
    const double pi = 3.141592653589793;
    double E = 0;
    for (unsigned h = 0; h < count; ++h) {
        const unsigned *id = hinges + 4*h;
        double g[4][3];
        double theta = dihedral(P[id[0]], P[id[1]], P[id[2]], P[id[3]], g, derivatives);
        double d = theta - rest[h], w = weight[h];
        if (d > pi) d -= 2*pi;
        else if (d < -pi) d += 2*pi;
        E += 0.5*w*d*d;
        if (!derivatives || !__builtin_isfinite(theta)) continue;
        const int *s = slots + 10*h;
        #pragma clang loop unroll(full)
        for (int a = 0; a < 4; ++a) {
            for (int i = 0; i < 3; ++i)
                grad[3*id[a]+i] += w*d*g[a][i];
            if (!blocks) continue;
            // Missing opposite pair (1,0) marks an uncoupled hinge. Match the
            // positive edge approximation without touching the absent block.
            if (s[1] < 0) {
                if (a >= 2) continue;
                for (int b = 2; b < 4; ++b) {
                    int base = b*(b+1)/2;
                    outer(blocks, s[base+a], g[a], g[a], -w);
                    outer(blocks, s[base+b], g[a], g[a], w);
                }
                outer(blocks, s[2*a], g[a], g[a], 2*w);
            } else {
                for (int b = 0; b <= a; ++b)
                    outer(blocks, s[a*(a+1)/2+b], g[a], g[b], w);
            }
        }
    }
    return E;
}

double bending(unsigned count, const unsigned *hinges, const double *rest,
               const double *weight, const int *slots, const Vec *P,
               double *grad, double *blocks, int derivatives) {
    // Specialise the line search so it never builds angle derivatives.
    if (!derivatives) return bending_loop(count, hinges, rest, weight, slots, P, grad, blocks, 0);
    return bending_loop(count, hinges, rest, weight, slots, P, grad, blocks, 1);
}

#ifdef __wasm_atomics__
// Direct wasm-ld linking omits Zig's compiler-rt. Match its fmax for
// __builtin_elementwise_max above, including NaNs and signed zero ties.
double fmax(double x, double y) {
    return x != x || x < y ? y : x;
}
#endif
