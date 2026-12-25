/** @typedef {boolean | string | null} RootStateValue */

export class RootState {
  #read;
  #write;
  #original;
  /** @type {RootStateValue | undefined} */
  #applied;

  /**
   * @param {() => RootStateValue} read
   * @param {(value: RootStateValue) => void} write
   */
  constructor(read, write) {
    this.#read = read;
    this.#write = write;
    this.#original = read();
  }

  /**
   * @param {RootStateValue} value
   */
  apply(value) {
    const current = this.#read();
    if (this.#applied !== undefined && this.#applied !== current) {
      this.#original = current;
    }
    this.#applied = value;
    if (current !== value) {
      this.#write(value);
    }
  }

  restore() {
    if (this.#applied !== undefined && this.#read() === this.#applied) {
      this.#write(this.#original);
    }
  }
}
