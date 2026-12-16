/*
 * Copyright (c) 2026, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: MIT
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/MIT
 */
import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest';
import { setFeatureFlagForTest } from '@lwc/features';
import { createFragment } from '../index';

const FORBIDDEN_ERROR = 'Illegal parseFragment invocation.';

describe('createFragment', () => {
    it('returns the first node of fragments without iframes or templates', () => {
        const fragment = createFragment('<div><span>hello</span></div>') as Element;
        expect(fragment.outerHTML).toBe('<div><span>hello</span></div>');
    });

    it.each([
        ['a comment', '<div><!-- <iframe srcdoc="hi"> --></div>'],
        ['escaped text', '<div>&lt;iframe</div>'],
        ['a custom element tag name', '<iframe-custom-element></iframe-custom-element>'],
    ])('allows <iframe in %s', (_, html) => {
        expect((createFragment(html) as Element).outerHTML).toBe(html);
    });

    it.each([
        ['a comment', '<div><!-- <template> --></div>'],
        ['escaped text', '<div>&lt;template</div>'],
        ['a custom element tag name', '<template-custom-element></template-custom-element>'],
    ])('allows <template in %s', (_, html) => {
        expect((createFragment(html) as Element).outerHTML).toBe(html);
    });

    it.each([
        '<iframe-custom-element></iframe-custom-element>',
        '<iframefoo></iframefoo>',
        '<template-custom-element></template-custom-element>',
        '<templatebar></templatebar>',
    ])('skips the querySelector check for %s', (html) => {
        const spy = vi.spyOn(DocumentFragment.prototype, 'querySelector');
        try {
            createFragment(html);
            expect(spy).not.toHaveBeenCalled();
        } finally {
            spy.mockRestore();
        }
    });

    it.each([
        ['space', '<iframe srcdoc="hi"></iframe>'],
        ['tab', '<iframe\tsrcdoc="hi"></iframe>'],
        ['line feed', '<iframe\nsrcdoc="hi"></iframe>'],
        ['carriage return', '<iframe\rsrcdoc="hi"></iframe>'],
        ['form feed', '<iframe\fsrcdoc="hi"></iframe>'],
        ['slash', '<iframe/></iframe>'],
        ['>', '<iframe></iframe>'],
    ])('throws on an iframe tag name followed by %s', (_, html) => {
        expect(() => createFragment(html)).toThrow(FORBIDDEN_ERROR);
    });

    it.each([
        ['space', '<template shadowrootmode="open"></template>'],
        ['tab', '<template\tshadowrootmode="open"></template>'],
        ['line feed', '<template\nshadowrootmode="open"></template>'],
        ['carriage return', '<template\rshadowrootmode="open"></template>'],
        ['form feed', '<template\fshadowrootmode="open"></template>'],
        ['slash', '<template/></template>'],
        ['>', '<template></template>'],
    ])('throws on a template tag name followed by %s', (_, html) => {
        expect(() => createFragment(html)).toThrow(FORBIDDEN_ERROR);
    });

    it.each([
        ['root', '<iframe srcdoc="hi"></iframe>'],
        ['uppercase root', '<IFRAME srcdoc="hi"></IFRAME>'],
        ['mixed-case root', '<iFrAmE srcdoc="hi"></iFrAmE>'],
        ['descendant', '<div><p><iframe srcdoc="hi"></iframe></p></div>'],
        ['sibling of the root', '<div></div><iframe srcdoc="hi"></iframe>'],
        [
            'child of SVG foreignObject',
            '<svg><foreignObject><iframe></iframe></foreignObject></svg>',
        ],
    ])('throws on an iframe as the %s', (_, html) => {
        expect(() => createFragment(html)).toThrow(FORBIDDEN_ERROR);
    });

    it.each([
        ['root', '<template></template>'],
        ['uppercase root', '<TEMPLATE></TEMPLATE>'],
        ['descendant', '<div><p><template></template></p></div>'],
        ['parent of an iframe', '<template><iframe srcdoc="hi"></iframe></template>'],
        ['declarative shadow root', '<div><template shadowrootmode="open"></template></div>'],
        ['child of SVG', '<svg><template></template></svg>'],
    ])('throws on a template as the %s', (_, html) => {
        expect(() => createFragment(html)).toThrow(FORBIDDEN_ERROR);
    });

    // `setFeatureFlagForTest` is a no-op in production, so the flag can't be enabled there.
    describe.skipIf(process.env.NODE_ENV === 'production')(
        'with ENABLE_LOOSE_PARSE_FRAGMENT',
        () => {
            beforeAll(() => {
                setFeatureFlagForTest('ENABLE_LOOSE_PARSE_FRAGMENT', true);
            });

            afterAll(() => {
                setFeatureFlagForTest('ENABLE_LOOSE_PARSE_FRAGMENT', false);
            });

            it.each([
                '<iframe srcdoc="hi"></iframe>',
                '<template></template>',
                '<template><iframe srcdoc="hi"></iframe></template>',
            ])('allows %s', (html) => {
                expect((createFragment(html) as Element).outerHTML).toBe(html);
            });
        }
    );
});
