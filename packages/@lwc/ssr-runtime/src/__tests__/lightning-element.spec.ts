import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { LightningElement, SYMBOL__SET_INTERNALS } from '../lightning-element';
import { renderAttrsNoYield } from '../render';

describe('SSR LightningElement', () => {
    beforeEach(() => {
        if (!(globalThis as any).lwcRuntimeFlags) {
            (globalThis as any).lwcRuntimeFlags = {};
        }
    });

    function createTestElement(props = {}, attrs = {}) {
        const el = new LightningElement({ tagName: 'x-test' });
        el[SYMBOL__SET_INTERNALS](props, attrs, new Set());
        return el;
    }

    describe('className reflection', () => {
        it('coerces assigned values to strings', () => {
            const stringHintValue = {
                [Symbol.toPrimitive](hint: string) {
                    return hint;
                },
            };
            const cases: Array<[unknown, string]> = [
                [undefined, 'undefined'],
                [null, 'null'],
                [0, '0'],
                [false, 'false'],
                [stringHintValue, 'string'],
            ];
            for (const [value, expected] of cases) {
                const attrs: any = {};
                const el = createTestElement({}, attrs);
                el.className = value;
                expect(renderAttrsNoYield(el, attrs, undefined, null)).toBe(` class="${expected}"`);
                expect(el.className).toBe(expected);
                expect(attrs.class).toBe(expected);
            }
        });

        it('throws when assigned a Symbol', () => {
            const attrs: any = {};
            const el = createTestElement({}, attrs);
            expect(() => {
                el.className = Symbol('class') as any;
            }).toThrow(TypeError);
            expect(el.className).toBe('');
            expect(attrs).toEqual({});
        });
    });

    describe('Unsupported Environment Methods', () => {
        it('throws appropriate errors for DOM properties', () => {
            const el = createTestElement();

            expect(() => el.children).toThrow('"getChildren" is not supported');
            expect(() => el.childNodes).toThrow('"getChildNodes" is not supported');
            expect(() => el.firstChild).toThrow('"getFirstChild" is not supported');
            expect(() => el.firstElementChild).toThrow('"getFirstElementChild" is not supported');
            expect(() => el.hostElement).toThrow('this.hostElement is not supported');
            expect(() => el.lastChild).toThrow('"getLastChild" is not supported');
            expect(() => el.lastElementChild).toThrow('"getLastElementChild" is not supported');
            expect(() => el.ownerDocument).toThrow('"ownerDocument" is not supported');
            expect(() => el.style).toThrow('"style" is not supported');
        });

        it('throws appropriate errors for DOM methods', () => {
            const el = createTestElement();

            expect(() => el.attachInternals()).toThrow('"attachInternals" is not supported');
            expect(() => el.dispatchEvent(null as any)).toThrow('"dispatchEvent" is not supported');
            expect(() => el.getBoundingClientRect()).toThrow(
                '"getBoundingClientRect" is not supported'
            );
            expect(() => el.getElementsByClassName('test')).toThrow(
                '"getElementsByClassName" is not supported'
            );
            expect(() => el.getElementsByTagName('div')).toThrow(
                '"getElementsByTagName" is not supported'
            );
            expect(() => el.querySelector('.test')).toThrow('"querySelector" is not supported');
            expect(() => el.querySelectorAll('.test')).toThrow(
                '"querySelectorAll" is not supported'
            );
        });

        it('throws appropriate errors for Namespace methods', () => {
            const el = createTestElement();

            expect(() => el.getAttributeNS(null, 'test')).toThrow(
                'Method "getAttributeNS" not implemented'
            );
            expect(() => el.hasAttributeNS(null, 'test')).toThrow(
                'Method "hasAttributeNS" not implemented'
            );
            expect(() => el.removeAttributeNS(null, 'test')).toThrow(
                'Method "removeAttributeNS" not implemented'
            );
            expect(() => el.setAttributeNS(null, 'test', 'value')).toThrow(
                'Method "setAttributeNS" not implemented'
            );
        });
    });

    describe('with signals enabled', () => {
        afterEach(() => {
            delete (globalThis as any).lwcRuntimeFlags.ENABLE_EXPERIMENTAL_SIGNALS;
        });

        it('calls connectContext when signals are enabled', () => {
            (globalThis as any).lwcRuntimeFlags.ENABLE_EXPERIMENTAL_SIGNALS = true;

            expect(() => {
                createTestElement();
            }).not.toThrow();
        });
    });

    describe('Event Listeners', () => {
        it('noop methods do not throw', () => {
            const el = createTestElement();
            expect(() => el.addEventListener('click', () => {})).not.toThrow();
            expect(() => el.removeEventListener('click', () => {})).not.toThrow();
        });
    });

    describe('Template property', () => {
        it('returns synthetic: false', () => {
            const el = createTestElement();
            expect(el.template).toEqual({ synthetic: false });
        });
    });

    describe('hidden attribute reflection', () => {
        it('toggling hidden adds and removes the attribute', () => {
            const el = createTestElement();

            expect(el.hidden).toBe(false);
            el.hidden = true;
            expect(el.hidden).toBe(true);

            el.hidden = false;
            expect(el.hidden).toBe(false);

            // Setting false when the attribute is already absent is a no-op.
            el.hidden = false;
            expect(el.hidden).toBe(false);
        });
    });
});
