// One pending call across tabs. The sheet owns the countdown and selection.
let pending = null;
const listeners = new Set();
export const getPendingCall = () => pending;
export function subscribeCall(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function reviewCall(targets, direct) {
  if (pending) throw new Error("पहले वाली कॉल अभी बाकी है।");
  return new Promise(resolve => {
    const request = {
      targets,
      auto: direct && targets.length === 1 && targets[0].exact,
      direct,
      finish(target) {
        if (pending !== request || (target && !targets.includes(target))) return;
        pending = null;
        listeners.forEach(listener => listener());
        resolve(target);
      }
    };
    pending = request;
    listeners.forEach(listener => listener());
  });
}
