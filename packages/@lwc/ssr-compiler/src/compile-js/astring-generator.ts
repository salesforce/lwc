/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: MIT
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/MIT
 */

import { GENERATOR } from 'astring';

import type { Generator, State } from 'astring';
import type {
    ExportAllDeclaration,
    ExportNamedDeclaration,
    Identifier,
    ImportDeclaration,
    Literal,
} from 'estree';

type ModuleExportName = Identifier | Literal;

/**
 * A module may name an import or export with a string literal rather than an identifier, as in
 * `export { foo as 'some name' }`. `astring` reads `.name` off that node either way, which is
 * `undefined` for a literal, so it writes `as undefined` and silently changes what the module
 * exports. Handing it an identifier that carries the quoted text instead makes it write the
 * original spelling back out.
 */
function quoteLiteralName<T extends ModuleExportName | null | undefined>(node: T): T {
    return node?.type === 'Literal' && typeof node.value === 'string'
        ? ({ type: 'Identifier', name: JSON.stringify(node.value) } as unknown as T)
        : node;
}

/**
 * `astring`'s own generator, with the module declarations that can carry a string literal name
 * fixed up on the way through. The nodes are copied rather than edited, so the AST the caller
 * holds is left alone.
 */
export const generator: Generator = {
    ...GENERATOR,

    ImportDeclaration(node: ImportDeclaration, state: State) {
        GENERATOR.ImportDeclaration(
            {
                ...node,
                specifiers: node.specifiers.map((specifier) =>
                    specifier.type === 'ImportSpecifier'
                        ? { ...specifier, imported: quoteLiteralName(specifier.imported) }
                        : specifier
                ),
            },
            state
        );
    },

    ExportNamedDeclaration(node: ExportNamedDeclaration, state: State) {
        GENERATOR.ExportNamedDeclaration(
            {
                ...node,
                specifiers: node.specifiers.map((specifier) => ({
                    ...specifier,
                    local: quoteLiteralName(specifier.local),
                    exported: quoteLiteralName(specifier.exported),
                })),
            },
            state
        );
    },

    ExportAllDeclaration(node: ExportAllDeclaration, state: State) {
        GENERATOR.ExportAllDeclaration(
            { ...node, exported: quoteLiteralName(node.exported) },
            state
        );
    },
};
