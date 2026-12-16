// The prerender script is bundled with browser resolution but executed in Node.
// As a result `react-dom/server` resolves to its browser build, whose Fizz
// renderer opens a MessageChannel at module load to schedule work. In Node, an
// open MessagePort keeps the event loop alive forever, so `vite build` hangs
// after printing "Prerendered N pages".
//
// Keep these ports from holding the process open: unref them, and make ref() a
// no-op because assigning `port.onmessage` (which React does) re-refs the port.
// Messages are still delivered while the build runs; they just no longer
// prevent the process from exiting.
//
// This module must be imported before anything that loads React DOM.

type UnrefablePort = {
  ref?: () => unknown;
  unref?: () => void;
};

const NativeMessageChannel = globalThis.MessageChannel;

if (typeof NativeMessageChannel === "function") {
  class UnrefMessageChannel extends NativeMessageChannel {
    constructor() {
      super();
      for (const port of [
        this.port1 as unknown as UnrefablePort,
        this.port2 as unknown as UnrefablePort,
      ]) {
        port.ref = () => port;
        port.unref?.();
      }
    }
  }

  globalThis.MessageChannel = UnrefMessageChannel;
}
