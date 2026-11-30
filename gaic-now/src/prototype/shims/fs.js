// Browser shim: the prototype only uses MemoryStore, so file access is never called.
const no = () => { throw new Error('fs is not available in the browser prototype'); };
export default { mkdirSync: no, existsSync: () => false, readFileSync: no, writeFileSync: no, renameSync: no, readdirSync: () => [] };
