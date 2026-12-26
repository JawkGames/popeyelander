export function read(k, f) {
  try {
    return localStorage.getItem('lander.' + k) ?? f;
  } catch {
    return f;
  }
}
export function save(k, v) {
  try {
    localStorage.setItem('lander.' + k, v);
  } catch {}
}
