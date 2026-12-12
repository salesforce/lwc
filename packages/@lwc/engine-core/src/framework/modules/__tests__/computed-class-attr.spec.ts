/*
 * Copyright (c) 2026, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: MIT
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/MIT
 */
import { describe, expect, it } from 'vitest';
import { getMapFromClassName } from '../computed-class-attr';

// Without class object binding, the template compiler passes the component's raw value
// through as `className`, so it can be any value, not just a string.
describe('getMapFromClassName', () => {
    it.each([undefined, null, ''])('returns an empty map for %o', (value) => {
        expect(getMapFromClassName(value)).toEqual({});
    });

    it('splits a string on spaces', () => {
        expect(getMapFromClassName('foo  bar')).toEqual({ foo: true, bar: true });
    });

    it.each([
        [1, { '1': true }],
        [0, { '0': true }],
        [false, { false: true }],
        [true, { true: true }],
    ])('stringifies the non-string value %o', (value, expected) => {
        expect(getMapFromClassName(value)).toEqual(expected);
    });

    it('uses the value of an object with a custom toString', () => {
        expect(getMapFromClassName({ toString: () => 'a b' })).toEqual({ a: true, b: true });
    });

    it('returns the cached map for the same string', () => {
        expect(getMapFromClassName(12)).toBe(getMapFromClassName('12'));
    });

    it('throws for values that cannot be converted to a string', () => {
        expect(() => getMapFromClassName(Symbol('x'))).toThrow(TypeError);
        expect(() => getMapFromClassName(Object.create(null))).toThrow(TypeError);
    });
});
