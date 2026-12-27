const HYDRATION_ATTRS = ['data-lwc-host-mutated', 'data-lwc-host-scope-token'];

/** @type {import('../../../configs/plugins/test-hydration.js').TestConfig} */
export default {
    snapshot(target) {
        const child = target.querySelector('x-child');
        return {
            child,
            targetAttrs: target.getAttributeNames(),
            childAttrs: child.getAttributeNames(),
        };
    },
    test(target, snapshots, consoleCalls) {
        const child = target.querySelector('x-child');
        expect(child).toBe(snapshots.child);

        // Sanity check: the server rendered the attributes
        expect(snapshots.targetAttrs).toEqual(expect.arrayContaining(HYDRATION_ATTRS));
        expect(snapshots.childAttrs).toEqual(expect.arrayContaining(HYDRATION_ATTRS));

        for (const attr of HYDRATION_ATTRS) {
            expect(target.hasAttribute(attr)).toBe(false);
            expect(child.hasAttribute(attr)).toBe(false);
        }

        expect(consoleCalls.warn).toHaveSize(0);
        expect(consoleCalls.error).toHaveSize(0);
    },
};
