/*
 * Copyright (c) 2024, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: MIT
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/MIT
 */

import { builders as b, is } from 'estree-toolkit';
import { esTemplate } from '../../estemplate';
import { irChildrenToEs } from '../ir-to-es';
import { optimizeAdjacentYieldStmts } from '../shared';
import { getScopedExpression } from '../expression';

import type { ForOf as IrForOf } from '@lwc/template-compiler';
import type { ForOfStatement as EsForOfStatement } from 'estree';
import type { Transformer } from '../types';

const bForOfYieldFrom = esTemplate`
    for (let ${is.identifier} of toIteratorDirective(${is.expression} ?? [])) {
        ${is.statement};
    }
`<EsForOfStatement>;

export const ForOf: Transformer<IrForOf> = function ForEach(node, cxt): EsForOfStatement[] {
    const id = node.iterator.name;
    cxt.pushLocalVars([id]);
    const forEachStatements = irChildrenToEs(node.children, cxt);
    cxt.popLocalVars();

    const iterable = getScopedExpression(node.expression, cxt);

    cxt.import('toIteratorDirective');

    return [
        bForOfYieldFrom(b.identifier(id), iterable, optimizeAdjacentYieldStmts(forEachStatements)),
    ];
};
