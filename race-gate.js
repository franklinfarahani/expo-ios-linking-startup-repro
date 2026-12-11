import { requireNativeModule } from 'expo';

const native = requireNativeModule('RaceGate');
let state = Object.freeze({ snapshot: 'not read', receipt: 'none', receiptCount: 0, subscription: 'not started', route: 'not mounted', deliveries: [], events: [] });
let start;
const observers = new Set();

function update(change, event) {
  state = Object.freeze({ ...state, ...change, events: [...state.events, event] });
  native.writeReport(JSON.stringify(state));
  for (const observer of observers) observer();
}

function release() {
  if (start) {
    const install = start;
    start = undefined;
    console.log('[LinkingRace] installing actual Router subscription');
    install();
    update({ subscription: 'installed' }, 'subscription installed');
  }
}

native.addListener('onReceipt', ({ url }) => {
  update({ receipt: url, receiptCount: state.receiptCount + 1 }, `native RN notification ${url}`);
  console.log('[LinkingRace] actual native notification observed', url);
  release();
});

// Only the timing of registration is controlled. No URL is supplied to Router by this gate.
globalThis.__linkingRaceGate = {
  snapshot(url) {
    console.log('[LinkingRace] initial snapshot', url);
    update({ snapshot: url ?? 'null' }, `initial snapshot ${url ?? 'null'}`);
  },
  delivered(url) {
    update({ deliveries: [...state.deliveries, url] }, `Router callback ${url}`);
  },
  subscribe(install) {
    let cleanup;
    start = () => { cleanup = install(); };
    update({ subscription: 'held' }, 'subscription held');
    console.log('[LinkingRace] gate ready: snapshot read, subscription held');
    return () => {
      start = undefined;
      cleanup?.();
    };
  },
};

export const getRaceState = () => state;
export const subscribeToRaceState = (observer) => {
  observers.add(observer);
  return () => observers.delete(observer);
};
export const releaseSubscription = release;

export const markRoute = (route) => {
  if (state.route !== route) update({ route }, `route ${route}`);
};
