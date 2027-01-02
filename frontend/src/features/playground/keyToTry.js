/*
  Brings a new key from its dialog to the Playground, once. Only in memory: the
  browser keeps router state, addresses and storage after a reload, and a full
  key must not stay there.
*/
let key = "";

export function setKeyToTry(fullKey) {
  key = fullKey;
}

export const getKeyToTry = () => key;

export function clearKeyToTry() {
  key = "";
}
