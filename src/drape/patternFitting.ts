/**
 * A fitting belongs to one drape, with a fixed figure, vertex order and sewing
 * plan. Coordinates are absolute x,y pairs in metres. Mesh files use inches.
 * Undo restores the cut. The cloth then settles from its current 3D pose.
 *
 * In a dressed preview, copy drape.fitting.committed at pointer down.
 * Map each drag from that copy and call preview with the new coordinates.
 * Await drape.stepAndPositions() before drawing and requesting another step.
 * Commit on pointer up or cancel on Escape. Rebuild the drape for a new
 * figure, remeshing, changed seams or new crease and reinforcement regions.
 */
export class PatternFitting {
  private readonly cuts: Float64Array[];
  private index = 0;
  private pending: Float64Array | undefined;

  constructor(original: Float64Array, private readonly apply: (cut: Float64Array) => void) {
    this.cuts = [original.slice()];
  }

  /** Start each drag from this copy so pointer events never accumulate error. */
  get committed() { return this.cuts[this.index]!.slice(); }
  get original() { return this.cuts[0]!.slice(); }
  get canUndo() { return this.index > 0; }
  get canRedo() { return this.index + 1 < this.cuts.length; }
  get previewing() { return this.pending !== undefined; }

  /** A rejected drag leaves the last valid cut intact. */
  preview(rest: Float64Array) {
    const cut = rest.slice();
    this.apply(cut);
    this.pending = cut;
  }

  /** A whole drag is one alteration, even if the solver displayed several previews. */
  commit() {
    if (!this.pending) return;
    const current = this.cuts[this.index]!;
    if (!this.pending.every((x, i) => x === current[i])) {
      this.cuts.splice(this.index + 1, Infinity, this.pending);
      this.index++;
    }
    this.pending = undefined;
  }

  cancel() {
    if (this.pending) this.restore(this.index);
  }

  undo() {
    if (this.pending) this.cancel();
    else if (this.canUndo) this.restore(this.index - 1);
  }

  redo() {
    if (this.pending) this.cancel();
    else if (this.canRedo) this.restore(this.index + 1);
  }

  private restore(index: number) {
    this.apply(this.cuts[index]!);
    this.index = index;
    this.pending = undefined;
  }
}
