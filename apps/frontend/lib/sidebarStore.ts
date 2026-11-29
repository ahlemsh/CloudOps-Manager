// Store minimaliste pour contrôler le drawer mobile depuis la Topbar
type Listener = (open: boolean) => void;
let _open = false;
const _listeners = new Set<Listener>();

export const sidebarStore = {
  get: () => _open,
  set: (val: boolean) => {
    _open = val;
    _listeners.forEach((l) => l(val));
  },
  subscribe: (l: Listener) => {
    _listeners.add(l);
    return () => { _listeners.delete(l); };
  },
};
