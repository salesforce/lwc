/*
 * Copyright (c) 2024, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: MIT
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/MIT
 */

/**
 * A feature flag can have three different values:
 * - `null`: The feature is **present** and **disabled** by default. It can be enabled at runtime.
 * - `true`: The feature is **present** and **enabled**. The flag is enabled in the generated output
 * and can't be disabled at runtime.
 * - `false`: The feature is entirely **disabled**. The code behind the flag is stripped away from
 * the generated output.
 */
export type FeatureFlagValue = boolean | null;

/**
 * Map of feature flags to whether each feature is enabled. Feature flags can be toggled to change
 * the behavior of LWC components.
 */
export interface FeatureFlagMap {
    /**
     * This is only used to test that feature flags are actually working
     * @internal
     */
    PLACEHOLDER_TEST_FLAG: FeatureFlagValue;

    /**
     * When true, disables native custom element lifecycle globally (i.e. uses synthetic custom element lifecycle).
     * When false, native custom element lifecycle is enabled globally.
     */
    DISABLE_NATIVE_CUSTOM_ELEMENT_LIFECYCLE: FeatureFlagValue;

    /**
     * Flag to invoke the wire adapter update method right after the component is connected, instead
     * of next tick. It only affects wire configurations that depend on component values.
     */
    ENABLE_WIRE_SYNC_EMIT: FeatureFlagValue;

    /**
     * Disables unscoped CSS in Light DOM
     */
    DISABLE_LIGHT_DOM_UNSCOPED_CSS: FeatureFlagValue;

    /**
     * Flag to enable the "frozen template" feature. With this flag enabled, the template object
     * imported from HTML files is frozen and cannot be modified. E.g. this will throw:
     * ```js
     * import template from './template.html';
     * template.stylesheets = [];
     * ```
     */
    ENABLE_FROZEN_TEMPLATE: FeatureFlagValue;

    /**
     * EXPERIMENTAL FEATURE, DO NOT USE IN PRODUCTION
     * If true, allows the engine to expose reactivity to signals as describe in @lwc/signals.
     */
    ENABLE_EXPERIMENTAL_SIGNALS: FeatureFlagValue;

    /**
     * If true, ignore `@lwc/synthetic-shadow` even if it's loaded on the page. Instead, run all components in
     * native shadow mode.
     */
    DISABLE_SYNTHETIC_SHADOW: FeatureFlagValue;

    /**
     * If false or unset, use strict constructor validation.
     * If true, use legacy constructor check (reference equality only).
     */
    DISABLE_STRICT_VALIDATION: FeatureFlagValue;

    /**
     * If true, the synthetic-shadow `NodeList`/`HTMLCollection` `item` method skips the receiver
     * check and returns `this[index]` for any receiver, as it did prior to 266.
     */
    // Remove in 270
    ENABLE_LEGACY_ITEM_POLYFILL: FeatureFlagValue;

    /**
     * If true, synthetic shadow exposes the unemulated `ShadowRoot.getElementById` as `undefined`
     * so value-based feature detection falls back to `querySelector`. If false or unset (default),
     * it stays a stub that throws when invoked.
     */
    // Remove in 270
    ENABLE_SHADOW_ROOT_UNDEFINED_GET_ELEMENT_BY_ID: FeatureFlagValue;

    /**
     * If true, the synthetic-shadow `HTMLCollection.namedItem` method always inspects the
     * out-of-bounds `items[length]` slot instead of the current index, reproducing the broken
     * lookup behavior it had prior to 266. If false or unset (default), it iterates items correctly.
     */
    // Remove in 270
    ENABLE_BROKEN_HTML_COLLECTION_NAMED_ITEM: FeatureFlagValue;

    /**
     * If true, the `attributeChangedCallback` guard behaves as it did prior to 266.
     */
    // Remove in 270
    ENABLE_LEGACY_ATTRIBUTE_CHANGED_CALLBACK: FeatureFlagValue;

    /**
     * Kill-switch for the W-23680734 hardening. If true, reverts the sanitized-HTML brand check
     * used by `lwc:inner-html` to the legacy structural `sanitizedHtmlContentSymbol in value` /
     * `value[symbol]` behavior. If false or unset (default), the brand is verified by WeakMap
     * identity, which does not depend on the object's own property semantics.
     */
    DISABLE_SANITIZED_HTML_CONTENT_IDENTITY_CHECK: FeatureFlagValue;

    /**
     * Kill-switch: when true, native `ShadowRoot` `innerHTML`/`setHTMLUnsafe` writes bypass the
     * `sanitizeHtmlContent` hook they are otherwise routed through.
     */
    DISABLE_NATIVE_SHADOWROOT_SINK_SANITIZATION: FeatureFlagValue;

    /** Set to `true` when LWC is running in an environment with legacy Locker enabled. */
    LEGACY_LOCKER_ENABLED: FeatureFlagValue;

    /**
     * Kill-switch: when true, `rendererFactory` can be invoked more than once. If false or unset
     * (default), the original `rendererFactory` throws on every invocation after the first.
     */
    DISABLE_RENDERER_FACTORY_GUARD: FeatureFlagValue;

    /**
     * Kill-switch: when true, `parseFragment` does no validation. If false or unset,
     * it throws on invalid input.
     */
    ENABLE_LOOSE_PARSE_FRAGMENT: FeatureFlagValue;
}

export type FeatureFlagName = keyof FeatureFlagMap;
