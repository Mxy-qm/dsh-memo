//#region lib/types/index.js
/**
 * Session memo pad, node half. Pure UI plugin: the empty apply exists so the
 * plugin appears in the host cordis.yml / Loader; the browser half ships via
 * exports["./client"], discovered through the package.json dsh.client
 * declaration. No model tools, no host services, no host storage.
 *
 * @module @mxy-qm/dsh-memo
 */
/** Host plugin body — no host-side behavior for this surface plugin. */
function apply() {}
//#endregion
export { apply };
