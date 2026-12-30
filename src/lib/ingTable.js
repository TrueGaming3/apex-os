// The library's ingredient table (macros and weights of ~400 foods). It ships
// with the recipe library, so it's null until that has loaded.
let T = null;
export const setIngTable = (t) => {
  T = t;
};
export const ingTable = () => T;
