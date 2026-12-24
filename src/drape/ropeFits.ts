// A new distribution creates a new mesh, even when its vertex count is unchanged.
// Keep at most one settled pose per slider stop for this exact stitch mapping.
export class RopeFits {
  private poses = new Map<number, Float32Array>();
  private current: number | undefined;
  previous: number | undefined;

  get reference() {
    return this.previous === undefined ? undefined : this.poses.get(this.previous);
  }

  remember(amount: number, pose: Float32Array) {
    if (this.current !== amount) {
      this.previous = this.current;
      this.current = amount;
    }
    this.poses.set(amount, pose.slice());
  }

  recall(amount: number) {
    return this.poses.get(amount)?.slice();
  }
}
