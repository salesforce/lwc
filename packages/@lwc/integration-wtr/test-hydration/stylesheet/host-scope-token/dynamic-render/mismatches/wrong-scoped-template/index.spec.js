import { expectConsoleCallsDev } from '../../../../../../helpers/utils.js';

/** @type {import('../../../../../../configs/plugins/test-hydration.js').TestConfig} */
export default {
    props: {
        showA: false,
    },
    clientProps: {
        showA: true,
    },
    snapshot(target) {
        const child = target.shadowRoot.querySelector('x-child');
        return {
            child,
            hostScopeToken: child.getAttribute('data-lwc-host-scope-token'),
            h1: child.shadowRoot.querySelector('h1'),
        };
    },
    test(target, snapshots, consoleCalls) {
        const child = target.shadowRoot.querySelector('x-child');
        const h1 = child.shadowRoot.querySelector('h1');

        // <x-child> is not considered mismatched but its children are
        expect(child).toBe(snapshots.child);
        expect(h1).not.toBe(snapshots.h1);
        expect(snapshots.hostScopeToken).not.toBeNull();
        expect(child.classList.contains(snapshots.hostScopeToken)).toBe(false);

        expect(
            getComputedStyle(child).getPropertyValue('--from-template').trim().replace(/"/g, "'")
        ).toBe("'a'");

        expectConsoleCallsDev(consoleCalls, {
            error: [],
            warn: [
                'Hydration attribute mismatch on: <style> - rendered on server: class="lwc-3hsmkt14797" - expected on client: class="lwc-2fs4h5b0o15"',
                'Hydration attribute mismatch on: <h1> - rendered on server: class="lwc-3hsmkt14797" - expected on client: class="lwc-2fs4h5b0o15"',
                'Hydration host scope token mismatch on: <x-child> - rendered on server: class="lwc-3hsmkt14797-host" - expected on client: class="lwc-2fs4h5b0o15-host"',
                'Hydration completed with errors.',
            ],
        });
    },
};
