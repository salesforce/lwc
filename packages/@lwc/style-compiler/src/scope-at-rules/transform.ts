/*
 * Copyright (c) 2018, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: MIT
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/MIT
 */
import valueParser from 'postcss-value-parser';
import { SHADOW_ATTRIBUTE } from '../utils/selectors-scoping';
import type { Root } from 'postcss';
import type { StyleCompilerCtx } from '../utils/error-recovery';

// Subset of prefixes for animation-related names that we expect people might be using.
// The most important is -webkit, which is actually part of the spec now. All -webkit prefixes
// are listed here: https://developer.mozilla.org/en-US/docs/Web/CSS/Webkit_Extensions
// -moz is also still supported as of Firefox 95.
// We could probably get away with just doing -webkit and -moz (since -ms never seems
// to have existed for keyframes/animations, and Opera has used Blink since 2013), but
// covering all the popular ones will at least make the compiled code more consistent
// for developers who are using all the variants.
// List based on a subset from https://github.com/wooorm/vendors/blob/2f489ad/index.js
const VENDOR_PREFIXES = ['moz', 'ms', 'o', 'webkit'];

// create a list like ['animation', '-webkit-animation', ...]
function getAllNames(name: string) {
    return new Set([name, ...VENDOR_PREFIXES.map((prefix) => `-${prefix}-${name}`)]);
}

const ANIMATION = getAllNames('animation');
const ANIMATION_NAME = getAllNames('animation-name');

export default function process(root: Root, ctx: StyleCompilerCtx) {
    const knownNames: Set<string> = new Set();
    root.walkAtRules((atRule) => {
        ctx.withErrorRecovery(() => {
            // Note that @-webkit-keyframes, @-moz-keyframes, etc. are not actually a thing supported
            // in any browser, even though you'll see it on some StackOverflow answers.
            if (atRule.name === 'keyframes') {
                const { params } = atRule;
                knownNames.add(params);
                atRule.params = `${params}-${SHADOW_ATTRIBUTE}`;
            }
        });
    });
    root.walkRules((rule) => {
        rule.walkDecls((decl) => {
            ctx.withErrorRecovery(() => {
                if (ANIMATION.has(decl.prop) || ANIMATION_NAME.has(decl.prop)) {
                    // Only inspect top-level tokens so commas in functions like steps() stay intact.
                    const value = valueParser(decl.value);
                    for (const node of value.nodes) {
                        if (node.type === 'word' && knownNames.has(node.value)) {
                            node.value += `-${SHADOW_ATTRIBUTE}`;
                        } else if (node.type === 'space') {
                            node.value = ' ';
                        }
                    }
                    decl.value = value.toString();
                }
            });
        });
    });
}
