// A random id for this phone / browser, kept in localStorage (bhaiya 7 Dec, security #4). Sent with every request
// (X-Device-Id) so the server can mail the member when their ID is opened on a NEW phone. It is not a secret and
// says nothing about the phone; clearing the browser data makes a new one (= one "new phone" mail).
const KEY = 'tw-device';
const OK = /^[A-Za-z0-9-]{16,64}$/;
let id: string | null = null;

function fresh(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes); // works on http too (randomUUID needs https)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function deviceId(): string {
  if (id) return id;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // private mode / storage off: an id for this visit only
  }
  id = saved && OK.test(saved) ? saved : fresh();
  if (id !== saved) {
    try {
      localStorage.setItem(KEY, id);
    } catch {
      // as above
    }
  }
  return id;
}

/** Tests only: forget the id held in memory. */
export function resetDeviceIdForTest() {
  id = null;
}
