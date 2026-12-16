// Assemble row-major 3x3 blocks in the same order as BlockCholesky.factor.
// Keep IEEE double precision, including the pivot floor and NaN propagation.
static double pivot(double x) {
    return __builtin_sqrt(x < 1e-12 ? 1e-12 : x);
}

typedef double Pair __attribute__((vector_size(16)));

typedef struct { double row[3][3]; } Block;

// The shared kernel stores the first two rows of a solved off-diagonal
// block as three SIMD pairs (00,10), (01,11), (02,12). Each destination
// can then load its source pairs directly. The diagonal and third row keep
// their usual layout. Use the same format during serial startup and retries
// so repeated solves never need to track which worker produced the factor.
#ifdef __wasm_atomics__
enum { paired = 1 };
#else
enum { paired = 0 };
#endif

static inline Block unpack(Block b) {
    return (Block){{{b.row[0][0], b.row[0][2], b.row[1][1]},
                    {b.row[0][1], b.row[1][0], b.row[1][2]},
                    {b.row[2][0], b.row[2][1], b.row[2][2]}}};
}

static inline __attribute__((always_inline)) void normalise(
        Block *diag, Block *end, Pair (*packed)[3]) {
    double a00 = pivot(diag->row[0][0]);
    double a10 = diag->row[1][0] / a00;
    double a20 = diag->row[2][0] / a00;
    double a11 = pivot(diag->row[1][1] - a10*a10);
    double a21 = (diag->row[2][1] - a20*a10) / a11;
    double a22 = pivot(diag->row[2][2] - a20*a20 - a21*a21);
    *diag = (Block){{{a00, 0, 0}, {a10, a11, 0}, {a20, a21, a22}}};

    // Private byte kernels cache the pairs on the stack for this column.
    for (Block *b = diag + 1; b < end; ++b) {
        Pair x = {b->row[0][0], b->row[1][0]};
        Pair y = {b->row[0][1], b->row[1][1]};
        Pair z = {b->row[0][2], b->row[1][2]};
        x /= a00;
        y = (y - a10*x) / a11;
        z = (z - a20*x - a21*y) / a22;
        double *w = b->row[2];
        w[0] /= a00;
        w[1] = (w[1] - a10*w[0]) / a11;
        w[2] = (w[2] - a20*w[0] - a21*w[1]) / a22;
        if (packed) {
            packed[b - diag][0] = x;
            packed[b - diag][1] = y;
            packed[b - diag][2] = z;
        }
        if (paired) {
            *b = (Block){{{x[0], x[1], y[0]}, {y[1], z[0], z[1]}, {w[0], w[1], w[2]}}};
        } else {
            *b = (Block){{{x[0], y[0], z[0]}, {x[1], y[1], z[1]}, {w[0], w[1], w[2]}}};
        }
    }
}

static inline __attribute__((always_inline)) void subtract(
        Block *column, Block *b, Block *end, const unsigned char *relative,
        const unsigned *absolute, const Pair (*cursor)[3]) {
    const Block q = paired ? unpack(*b) : *b;
    // Pack each product into four adjacent pairs and a scalar:
    // (00,01) (02,10) (11,12) (20,21) 22. Only the second
    // pair straddles rows. The right-hand pairs are loop invariant.
    Pair xy[3], zx[3], yz[3];
    for (int j = 0; j < 3; ++j) {
        xy[j] = (Pair){q.row[0][j], q.row[1][j]};
        zx[j] = (Pair){q.row[2][j], q.row[0][j]};
        yz[j] = (Pair){q.row[1][j], q.row[2][j]};
    }
    for (Block *a = b; a < end; ++a) {
        const Block p = *a;
        Block *target = column + (relative ? *relative++ : *absolute++);
        Pair cross[3];
        if (paired) {
            // Consecutive 72-byte blocks are only 8-byte aligned.
            __builtin_memcpy(cross, a, sizeof cross);
        } else {
            for (int j = 0; j < 3; ++j)
                cross[j] = cursor ? (*cursor)[j] : (Pair){p.row[0][j], p.row[1][j]};
            if (cursor) ++cursor;
        }
        Pair t[4];
        __builtin_memcpy(t, target, sizeof t);
        t[0] -= cross[0][0]*xy[0] + cross[1][0]*xy[1] + cross[2][0]*xy[2];
        t[1] -= cross[0]*zx[0] + cross[1]*zx[1] + cross[2]*zx[2];
        t[2] -= cross[0][1]*yz[0] + cross[1][1]*yz[1] + cross[2][1]*yz[2];
        t[3] -= p.row[2][0]*xy[0] + p.row[2][1]*xy[1] + p.row[2][2]*xy[2];
        __builtin_memcpy(target, t, sizeof t);
        target->row[2][2] -= p.row[2][0]*q.row[2][0]
                           + p.row[2][1]*q.row[2][1]
                           + p.row[2][2]*q.row[2][2];
    }
}

// Two predecessors sharing a target suffix update the same destination
// blocks. Keep each destination in registers through both subtractions.
static inline void subtract_pair(Block *column, const Block *a, const Block *b,
                                 unsigned count, const unsigned char *targets,
                                 const Pair (*first)[3], const Pair (*second)[3]) {
    const Block *sources[2] = {a, b};
    Pair xy[2][3], zx[2][3], yz[2][3];
    for (int i = 0; i < 2; ++i) {
        const Block q = *sources[i];
        for (int j = 0; j < 3; ++j) {
            xy[i][j] = (Pair){q.row[0][j], q.row[1][j]};
            zx[i][j] = (Pair){q.row[2][j], q.row[0][j]};
            yz[i][j] = (Pair){q.row[1][j], q.row[2][j]};
        }
    }
    for (unsigned k = 0; k < count; k++) {
        Block *target = column + targets[k];
        Pair t[4];
        __builtin_memcpy(t, target, sizeof t);
        double last = target->row[2][2];
        #pragma clang loop unroll(full)
        for (int i = 0; i < 2; i++) {
            const Block *p = sources[i] + k;
            Pair cross[3];
            __builtin_memcpy(cross, (i ? second : first) + k, sizeof cross);
            const double *r = p->row[2];
            t[0] -= cross[0][0]*xy[i][0] + cross[1][0]*xy[i][1] + cross[2][0]*xy[i][2];
            t[1] -= cross[0]*zx[i][0] + cross[1]*zx[i][1] + cross[2]*zx[i][2];
            t[2] -= cross[0][1]*yz[i][0] + cross[1][1]*yz[i][1] + cross[2][1]*yz[i][2];
            t[3] -= r[0]*xy[i][0] + r[1]*xy[i][1] + r[2]*xy[i][2];
            last -= r[0]*zx[i][0][0] + r[1]*zx[i][1][0] + r[2]*zx[i][2][0];
        }
        __builtin_memcpy(target, t, sizeof t);
        target->row[2][2] = last;
    }
}

// Specialise both layouts so the inner update never branches on index width.
static inline __attribute__((always_inline)) void factor_columns(
        unsigned n, const unsigned *restrict start, const unsigned *restrict offsets,
        const void *restrict targets, Block *restrict blocks, const unsigned *restrict bases) {
    for (unsigned k = 0; k < n; ++k) {
        Block *diag = blocks + start[k];
        Block *end = blocks + start[k + 1];
        Pair packed[256][3];
        normalise(diag, end, bases && !paired ? packed : 0);

        // Columns with identical trailing rows share a suffix of the target list.
        const unsigned char *relative = (const unsigned char *)targets + offsets[k];
        const unsigned *absolute = bases ? 0 : (const unsigned *)targets + offsets[k];
        // Two consecutive columns with the same trailing rows form a panel.
        if (!paired && bases && end - diag >= 6 && k + 1 < n &&
            bases[diag + 1 - blocks] == start[k + 1] &&
            start[k + 2] - start[k + 1] == end - diag - 1 &&
            offsets[k + 1] == offsets[k] + (end - diag - 1)) {
            // Finish the second pivot column first. Its remaining updates
            // use the same indices as the first, one packed slot earlier.
            subtract(end, diag + 1, end, relative, 0, packed + 1);
            relative += end - diag - 1;
            Pair second[256][3];
            normalise(end, blocks + start[k + 2], second);
            for (Block *b = diag + 2; b < end; ++b) {
                unsigned i = b - diag;
                subtract_pair(blocks + bases[b - blocks], b, end + i - 1,
                              end - b, relative, packed + i, second + i - 1);
                relative += end - b;
            }
            ++k;
            continue;
        }
        for (Block *b = diag + 1; b < end; ++b) {
            // A byte offset is relative to the diagonal of destination column j.
            // Wide matrices use absolute block indices and pass no base table.
            Block *column = bases ? blocks + bases[b - blocks] : blocks;
            subtract(column, b, end, bases ? relative : 0, absolute, bases && !paired ? packed + (b - diag) : 0);
            if (bases) relative += end - b;
            else absolute += end - b;
        }
    }
}

void factor(unsigned n, const unsigned *start, const unsigned *offsets,
            const void *targets, Block *blocks, const unsigned *bases) {
    if (bases) factor_columns(n, start, offsets, targets, blocks, bases);
    else factor_columns(n, start, offsets, targets, blocks, 0);
}

// Visit columns in elimination order but address x in cloth order. The
// first row of each column is its diagonal, so it gives the pivot vertex.
void solve(unsigned n, const unsigned *restrict start, const unsigned *restrict rows,
           const Block *restrict blocks, double (*restrict x)[3]) {
    for (unsigned k = 0; k < n; ++k) {
        const Block d = blocks[start[k]];
        unsigned vertex = rows[start[k]];
        double y0 = x[vertex][0] / d.row[0][0];
        double y1 = (x[vertex][1] - d.row[1][0]*y0) / d.row[1][1];
        double y2 = (x[vertex][2] - d.row[2][0]*y0 - d.row[2][1]*y1) / d.row[2][2];
        x[vertex][0] = y0;
        x[vertex][1] = y1;
        x[vertex][2] = y2;
        for (unsigned b = start[k]+1; b < start[k+1]; ++b) {
            double *v = x[rows[b]];
            const Block p = paired ? unpack(blocks[b]) : blocks[b];
            for (int i = 0; i < 3; ++i) {
                const double *r = p.row[i];
                v[i] -= r[0]*y0 + r[1]*y1 + r[2]*y2;
            }
        }
    }
    for (unsigned k = n; k-- > 0;) {
        unsigned vertex = rows[start[k]];
        double s[3] = {x[vertex][0], x[vertex][1], x[vertex][2]};
        for (unsigned b = start[k]+1; b < start[k+1]; ++b) {
            const double *v = x[rows[b]];
            if (paired) {
                // The two adjacent entries of each stored pair multiply
                // the same two coordinates throughout this block.
                Pair r[3], xy;
                __builtin_memcpy(r, blocks + b, sizeof r);
                __builtin_memcpy(&xy, v, sizeof xy);
                for (int i = 0; i < 3; ++i) {
                    Pair t = r[i] * xy;
                    s[i] -= t[0] + t[1] + blocks[b].row[2][i]*v[2];
                }
            } else {
                const Block p = blocks[b];
                for (int i = 0; i < 3; ++i)
                    s[i] -= p.row[0][i]*v[0] + p.row[1][i]*v[1] + p.row[2][i]*v[2];
            }
        }
        const Block d = blocks[start[k]];
        x[vertex][2] = s[2] / d.row[2][2];
        x[vertex][1] = (s[1] - d.row[2][1]*x[vertex][2]) / d.row[1][1];
        x[vertex][0] = (s[0] - d.row[1][0]*x[vertex][1] - d.row[2][0]*x[vertex][2]) / d.row[0][0];
    }
}

#ifdef __wasm_atomics__
// The helper is idle during assembly. Use memory.fill for the whole matrix.
void clear_blocks(Block *blocks, unsigned count) {
    __builtin_memset(blocks, 0, sizeof(Block) * count);
}

typedef struct { unsigned source, block, offset; } Contribution;

// Left-looking factorisation. Each lane owns alternate destination columns,
// consuming predecessors in serial order. Publishing a column makes all its
// blocks immutable until both lanes finish this epoch.
int parallel(unsigned n, const unsigned *start, const unsigned *ptr,
             const Contribution *list, const unsigned char *targets,
             Block *blocks, int *ready, unsigned lane, int epoch) {
    for (unsigned k = lane; k < n; k += 2) {
        Block *column = blocks + start[k];
        for (unsigned h = ptr[k]; h < ptr[k + 1]; ++h) {
            Contribution in = list[h];
            // Bound the wait if the other worker is suspended or lost.
            unsigned spins = 100000000;
            while (__atomic_load_n(ready + in.source, __ATOMIC_ACQUIRE) != epoch)
                if (!--spins) return 0;
            subtract(column, blocks + in.block, blocks + start[in.source + 1],
                     targets + in.offset, 0, 0);
        }
        normalise(column, blocks + start[k + 1], 0);
        __atomic_store_n(ready + k, epoch, __ATOMIC_RELEASE);
    }
    return 1;
}
#endif
