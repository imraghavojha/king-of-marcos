// The pointer lock stand-in from tools/play. Hidden Chrome can decline to
// capture a physical pointer. Leave the input handlers and frame clock alone.
export function headless(page) {
  return page.addInitScript(() => {
    let held = null;
    Object.defineProperty(document,'pointerLockElement',{get: () => held});
    const tell = () => document.dispatchEvent(new Event('pointerlockchange'));
    Element.prototype.requestPointerLock = async function () { held = this; tell(); };
    document.exitPointerLock = () => { held = null; tell(); };
  });
}
