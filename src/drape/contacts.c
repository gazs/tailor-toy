// Same face, cell and vertex order as findContacts in newton.ts.
// Each contact occupies eight doubles. The triangle index also identifies
// its three vertices, and the first weight is 1 - wb - wc.
typedef struct { double v, face, gap, wb, wc, nx, ny, nz; } Contact;

static unsigned key(int i, int j, int k) {
    return ((i + 512u) * 1024 + j + 512u) * 1024 + k + 512u;
}

static int sign(double x) { return (x > 0) - (x < 0); }

static int excluded(const unsigned *offset, const unsigned *near, unsigned v,
                    unsigned a, unsigned b, unsigned c) {
    for (unsigned i = offset[v]; i < offset[v+1]; i++) {
        unsigned u = near[i];
        if (u == a || u == b || u == c) return 1;
    }
    return 0;
}

static int cell(double x, double reach) {
    return (int)__builtin_floor(x / reach);
}

// Keep floating-point inputs in memory, as in membrane().
typedef struct { double reach, gap, half; } ContactSettings;

// Build once, then both face ranges read exactly the same vertex chains.
int contact_grid(unsigned n, const double (*P)[3], unsigned bits,
                 int *heads, int *next, unsigned *keys, const ContactSettings *settings) {
    const double reach = settings->reach;
    const unsigned shift = 32 - bits;
    for (unsigned i = 0; i < (1u << bits); i++) heads[i] = -1;
    for (unsigned v = 0; v < n; v++) {
        // Outside this range the packed key could wrap and alias another
        // cell. Let the double-precision JS grid handle unusual coordinates.
        double limit = 2040*reach;
        if (!(__builtin_fabs(P[v][0]) < limit && __builtin_fabs(P[v][1]) < limit &&
              __builtin_fabs(P[v][2]) < limit)) return 0;
        unsigned id = key(cell(P[v][0], reach), cell(P[v][1], reach), cell(P[v][2], reach));
        unsigned slot = (id * 0x9e3779b1u) >> shift;
        keys[v] = id;
        next[v] = heads[slot];
        heads[slot] = v;
    }
    return 1;
}

// Return the required capacity even if the caller needs to grow and retry.
unsigned find_contacts(unsigned first, unsigned end, const double (*P)[3], const unsigned (*faces)[3],
                       const unsigned short *panel, const unsigned char *layers,
                       const signed char *collar, const unsigned char *pleat, int turned,
                       const unsigned *offset, const unsigned *near,
                       unsigned bits, const int *heads, const int *next, const unsigned *keys,
                       const ContactSettings *settings, Contact *out, unsigned capacity) {
    const double reach = settings->reach, gap = settings->gap, half = settings->half;
    const unsigned shift = 32 - bits;
    unsigned found = 0;
    for (unsigned t = first; t < end; t++) {
        unsigned a = faces[t][0], b = faces[t][1], c = faces[t][2];
        const double *p = P[a], *q = P[b], *r = P[c];
        double ux = q[0]-p[0], uy = q[1]-p[1], uz = q[2]-p[2];
        double vx = r[0]-p[0], vy = r[1]-p[1], vz = r[2]-p[2];
        double nx = uy*vz-uz*vy, ny = uz*vx-ux*vz, nz = ux*vy-uy*vx;
        double len = __builtin_sqrt(nx*nx + ny*ny + nz*nz);
        if (len < 1e-12) continue;
        double d11 = ux*ux + uy*uy + uz*uz;
        double d12 = ux*vx + uy*vy + uz*vz;
        double d22 = vx*vx + vy*vy + vz*vz;
        double det = d11*d22 - d12*d12;
        if (det <= 0) continue;
        int lo[3], hi[3];
        int ply = collar ? collar[a]+collar[b]+collar[c] : 0;
        for (int axis = 0; axis < 3; axis++) {
            double normal = axis == 0 ? nx : axis == 1 ? ny : nz;
            double pad = axis == 2 && ((layers && layers[a]) || ply) ? reach : reach*__builtin_fabs(normal)/len;
            double low = p[axis] < q[axis] ? p[axis] : q[axis];
            double high = p[axis] > q[axis] ? p[axis] : q[axis];
            lo[axis] = cell((low < r[axis] ? low : r[axis]) - pad, reach);
            hi[axis] = cell((high > r[axis] ? high : r[axis]) + pad, reach);
        }
        for (int i = lo[0]; i <= hi[0]; i++)
        for (int j = lo[1]; j <= hi[1]; j++)
        for (int k = lo[2]; k <= hi[2]; k++) {
            unsigned id = key(i,j,k);
            for (int v = heads[(id * 0x9e3779b1u) >> shift]; v >= 0; v = next[v]) {
                if (keys[v] != id) continue;
                double dx = P[v][0]-p[0], dy = P[v][1]-p[1], dz = P[v][2]-p[2];
                // Opposing fronts use the outward axis even at a wrinkled edge.
                if (layers && layers[v] && layers[a] && panel[v] != panel[a] && __builtin_fabs(nz) > 1e-4*len) {
                    double wb = (dx*vy - dy*vx)/nz, wc = (ux*dy - uy*dx)/nz;
                    if (wb < 0 || wc < 0 || wb+wc > 1) continue;
                    if (__builtin_fabs(dz - wb*uz - wc*vz) <= reach) {
                        if (found < capacity) out[found] = (Contact){v,t,gap,wb,wc,0,0,sign(layers[v]-layers[a])};
                        found++;
                    }
                    continue;
                }
                // The fall covers both halves of the stand at centre back.
                // Use the same two-inch radius and outward axis as newton.ts.
                if (collar && (collar[v] == 2 || collar[v] == -2) && collar[v]*ply < 0 &&
                    __builtin_fabs(P[v][0]) < 0.0508 && __builtin_fabs(nz) > 0.25*len) {
                    double wb = (dx*vy - dy*vx)/nz, wc = (ux*dy - uy*dx)/nz;
                    if (wb >= 0 && wc >= 0 && wb+wc <= 1 && __builtin_fabs(dz - wb*uz - wc*vz) < reach) {
                        if (found < capacity) out[found] = (Contact){v,t,4*half,wb,wc,0,0,-sign(collar[v])};
                        found++;
                        continue;
                    }
                }
                if ((!collar || !collar[v]) && (v == a || v == b || v == c)) continue;
                double r1 = dx*ux + dy*uy + dz*uz, r2 = dx*vx + dy*vy + dz*vz;
                double wb = (d22*r1 - d12*r2)/det, wc = (d11*r2 - d12*r1)/det;
                if (wb < 0 || wc < 0 || wb+wc > 1) continue;
                double height = (dx*nx + dy*ny + dz*nz)/len;
                if (__builtin_fabs(height) > reach) continue;
                int side = sign(height);
                double clearance = gap;
                // The turned collar can touch inside the two-ring exclusion.
                if (collar && collar[v] && panel[v] == panel[a] &&
                    collar[v]*(collar[a]+collar[b]+collar[c]) < 0) {
                    if (!side) side = -1;
                    clearance = 4*half;
                } else {
                    if (excluded(offset, near, v, a, b, c)) continue;
                    if (turned && layers && layers[v] && layers[a] && __builtin_fabs(nz) > 0.25*len) {
                        int top = layers[a] > layers[b] ? layers[a] : layers[b];
                        int order = layers[v] - (top > layers[c] ? top : layers[c]);
                        if (order) side = sign(order*nz);
                    }
                    if (!side) continue;
                    if (pleat && pleat[v] && panel[a] == panel[v] &&
                        (pleat[a] == pleat[v] || pleat[b] == pleat[v] || pleat[c] == pleat[v]))
                        clearance = 2*half;
                }
                if (found < capacity) out[found] = (Contact){v,t,clearance,wb,wc,side*nx/len,side*ny/len,side*nz/len};
                found++;
            }
        }
    }
    return found;
}

// Keep the running sum across batches so even very dense folds accumulate
// in the same order as the scalar solver. A null blocks pointer preserves
// the previous factor during gradient-only updates.
double contact_energy(unsigned count, const Contact *contacts, const unsigned (*faces)[3],
                      const double (*P)[3], const double *stiffness, double (*grad)[3],
                      double *blocks, const unsigned *diagonal, const double *priorEnergy) {
    double E = priorEnergy ? *priorEnergy : 0;
    for (unsigned i = 0; i < count; ++i) {
        const Contact *q = contacts + i;
        const unsigned *tri = faces[(unsigned)q->face];
        unsigned v = (unsigned)q->v;
        unsigned ids[] = {v, tri[0], tri[1], tri[2]};
        double c[] = {1, -(1 - q->wb - q->wc), -q->wb, -q->wc};
        double normal[] = {q->nx, q->ny, q->nz};
        double g = -q->gap;
        for (int a = 0; a < 4; ++a)
            for (int k = 0; k < 3; ++k)
                g += c[a] * normal[k] * P[ids[a]][k];
        if (g >= 0) continue;
        double kc = stiffness[v];
        E += 0.5 * kc * g * g;
        if (!grad) continue;
        for (int a = 0; a < 4; ++a) {
            unsigned u = ids[a];
            for (int k = 0; k < 3; ++k)
                grad[u][k] += kc * g * c[a] * normal[k];
            if (!blocks) continue;
            // Only diagonal blocks belong to the fixed sparse pattern.
            double *block = blocks + diagonal[u];
            double weight = kc * c[a] * c[a];
            for (int k = 0; k < 3; ++k)
                for (int j = 0; j < 3; ++j)
                    block[3*k+j] += weight * normal[k] * normal[j];
        }
    }
    return E;
}
