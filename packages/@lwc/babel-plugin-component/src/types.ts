/*
 * Copyright (c) 2023, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: MIT
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/MIT
 */
import type * as BabelCoreNamespace from '@babel/core';
import type { PluginPass, types } from '@babel/core';
import type { InstrumentationObject } from '@lwc/errors';

export type BabelAPI = typeof BabelCoreNamespace;
export type BabelTypes = typeof types;

/** Options accepted by `@lwc/babel-plugin-component`. */
export interface LwcBabelPluginOptions {
    /**
     * Whether the module is imported explicitly. When `true`, the default export is not
     * automatically wrapped in a `registerComponent` call. Defaults to `false`.
     */
    isExplicitImport?: boolean;
    /** Config applied to dynamic `import()` expressions. When omitted, they are left unchanged. */
    dynamicImports?: {
        /**
         * Module specifier of a custom loader. When set, each `import(specifier)` is rewritten to
         * `load(specifier)`, where `load` is a named import from this module.
         */
        loader?: string;
        /** When `true`, an error is reported if the `import()` specifier is not a string literal. */
        strictSpecifier?: boolean;
    };
    /** The namespace of the component. For example, the namespace in `<my-component>` is `"my"`. */
    namespace: string;
    /** The name of the component. For example, the name in `<my-component>` is `"component"`. */
    name: string;
    /**
     * Instrumentation object to gather metrics and non-error logs for internal use.
     * See the `@lwc/errors` package for details on the interface.
     */
    instrumentation?: InstrumentationObject;
    /**
     * API version to associate with the compiled component. Values correspond to Salesforce
     * platform releases. Defaults to the latest API version.
     */
    apiVersion?: number;
    /** When `true`, enables usage of `ElementInternals` in synthetic shadow DOM. */
    enableSyntheticElementInternals?: boolean;
    /**
     * Set to `true` when the private method transforms also run on this module. Adds
     * `enablePrivateMethods: true` to the generated `registerComponent` options.
     */
    enablePrivateMethods?: boolean;
    /**
     * Full module path of a feature flag to import and enforce at runtime
     * (e.g. `'@salesforce/featureFlag/name'`).
     */
    componentFeatureFlagModulePath?: string;
}

export interface LwcBabelPluginPass extends PluginPass {
    opts: LwcBabelPluginOptions;
    loaderRef?: types.Identifier;
}
