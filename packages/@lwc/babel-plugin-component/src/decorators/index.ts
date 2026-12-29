/*
 * Copyright (c) 2023, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: MIT
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/MIT
 */
import { addNamed } from '@babel/helper-module-imports';
import { DecoratorErrors, generateErrorMessage, LWCClassErrors } from '@lwc/errors';
import { APIFeature, getAPIVersionFromNumber, isAPIFeatureEnabled } from '@lwc/shared';
import { DECORATOR_TYPES, LWC_PACKAGE_ALIAS, REGISTER_DECORATORS_ID } from '../constants';
import { handleError, isClassMethod, isGetterClassMethod, isSetterClassMethod } from '../utils';
import api from './api';
import wire from './wire';
import track from './track';
import type { BabelAPI, BabelTypes, LwcBabelPluginPass } from '../types';
import type { Node, types, Visitor, NodePath } from '@babel/core';
import type { ClassBodyItem, ImportSpecifier, LwcDecoratorName } from './types';

const DECORATOR_TRANSFORMS = [api, wire, track];
const AVAILABLE_DECORATORS = DECORATOR_TRANSFORMS.map((transform) => transform.name).join(', ');

export type DecoratorType = (typeof DECORATOR_TYPES)[keyof typeof DECORATOR_TYPES];

export interface DecoratorMeta {
    name: LwcDecoratorName;
    propertyName: string;
    path: NodePath<types.Decorator>;
    decoratedNodeType: DecoratorType | null;
    type?: DecoratorType;
}

function isLwcDecoratorName(name: string) {
    return DECORATOR_TRANSFORMS.some((transform) => transform.name === name);
}

/**
 * Returns a list of all the references to an identifier
 * @param identifier
 */
function getReferences(identifier: NodePath<types.Identifier>) {
    return identifier.scope.getBinding(identifier.node.name)!.referencePaths;
}

/**
 * Returns the type of decorator depdending on the property or method if get applied to
 * @param decoratorPath
 * @param state
 */
function getDecoratedNodeType(
    decoratorPath: NodePath<types.Decorator>,
    state: LwcBabelPluginPass
): DecoratorType | null {
    const propertyOrMethod = decoratorPath.parentPath;
    if (isClassMethod(propertyOrMethod)) {
        return DECORATOR_TYPES.METHOD;
    } else if (isGetterClassMethod(propertyOrMethod)) {
        return DECORATOR_TYPES.GETTER;
    } else if (isSetterClassMethod(propertyOrMethod)) {
        return DECORATOR_TYPES.SETTER;
    } else if (propertyOrMethod.isClassProperty()) {
        return DECORATOR_TYPES.PROPERTY;
    }

    handleError(
        propertyOrMethod,
        {
            errorInfo: DecoratorErrors.INVALID_DECORATOR_TYPE,
        },
        state
    );

    // We should only be here when we are running in errorRecoveryMode
    // otherwise, the handleError method should already "throw"
    // since, we couldn't determine a node type, we will return a null here
    // so we can filter out this node and attempt to proceed with the compilation process
    return null;
}

function validateImportedLwcDecoratorUsage(
    engineImportSpecifiers: ImportSpecifier[],
    state: LwcBabelPluginPass
) {
    engineImportSpecifiers
        .filter(({ name }) => isLwcDecoratorName(name))
        .reduce(
            (acc, { name, path }) => {
                // Get a list of all the  local references
                const local = path.get('imported') as NodePath<types.Identifier>;
                const references = getReferences(local).map((reference) => ({
                    name,
                    reference,
                }));

                return [...acc, ...references] as {
                    name: string;
                    reference: NodePath<types.Node>;
                }[];
            },
            [] as { name: string; reference: NodePath<types.Node> }[]
        )
        .forEach(({ name, reference }) => {
            // Get the decorator from the identifier
            // If the the decorator is:
            //   - an identifier @track : the decorator is the parent of the identifier
            //   - a call expression @wire("foo") : the decorator is the grand-parent of the identifier
            const decorator = reference.parentPath!.isDecorator()
                ? reference.parentPath
                : reference.parentPath!.parentPath!;

            if (!decorator.isDecorator()) {
                handleError(
                    decorator,
                    {
                        errorInfo: DecoratorErrors.IS_NOT_DECORATOR,
                        messageArgs: [name],
                    },
                    state
                );
            }

            const propertyOrMethod = decorator.parentPath;
            if (
                propertyOrMethod === null ||
                (!propertyOrMethod.isClassProperty() && !propertyOrMethod.isClassMethod())
            ) {
                handleError(
                    propertyOrMethod === null ? decorator : propertyOrMethod,
                    {
                        errorInfo: DecoratorErrors.IS_NOT_CLASS_PROPERTY_OR_CLASS_METHOD,
                        messageArgs: [name],
                    },
                    state
                );
            }
        });
}

function isImportedFromLwcSource(bindingPath: NodePath) {
    return (
        bindingPath.isImportSpecifier() &&
        (bindingPath.parent as types.ImportDeclaration).source.value === 'lwc'
    );
}

/**
 * Validate the usage of decorator by calling each validation function
 * @param decorators
 * @param state
 */
function validate(decorators: DecoratorMeta[], state: LwcBabelPluginPass) {
    for (const { name, path } of decorators) {
        const binding = path.scope.getBinding(name);
        if (binding === undefined || !isImportedFromLwcSource(binding.path)) {
            handleInvalidDecoratorError(path, state);
        }
    }
    DECORATOR_TRANSFORMS.forEach(({ validate }) => validate(decorators, state));
}

/**
 * Remove import specifiers. It also removes the import statement if the specifier list becomes empty
 * @param engineImportSpecifiers
 */
function removeImportedDecoratorSpecifiers(
    engineImportSpecifiers: { name: any; path: NodePath<Node> }[]
) {
    engineImportSpecifiers
        .filter(({ name }) => isLwcDecoratorName(name))
        .forEach(({ path }) => {
            const importStatement = path.parentPath as NodePath<types.ImportDeclaration>;
            path.remove();
            if (importStatement.get('specifiers').length === 0) {
                importStatement.remove();
            }
        });
}

function handleInvalidDecoratorError(path: NodePath<types.Decorator>, state: LwcBabelPluginPass) {
    const expressionPath = path.get('expression');
    const { node } = path;
    const { expression } = node;

    let name;
    if (expressionPath.isIdentifier()) {
        name = (expression as types.Identifier).name;
    } else if (expressionPath.isCallExpression()) {
        name = ((expression as types.CallExpression).callee as types.V8IntrinsicIdentifier).name;
    }

    if (name) {
        handleError(
            path.parentPath,
            {
                errorInfo: DecoratorErrors.INVALID_DECORATOR_WITH_NAME,
                messageArgs: [name, AVAILABLE_DECORATORS, LWC_PACKAGE_ALIAS],
            },
            state
        );
    } else {
        handleError(
            path.parentPath,
            {
                errorInfo: DecoratorErrors.INVALID_DECORATOR,
                messageArgs: [AVAILABLE_DECORATORS, LWC_PACKAGE_ALIAS],
            },
            state
        );
    }
}

function collectDecoratorPaths(bodyItems: NodePath<types.Node>[]): NodePath<types.Decorator>[] {
    return bodyItems.reduce((acc: NodePath<types.Decorator>[], bodyItem) => {
        const decorators = bodyItem.get('decorators');
        if (decorators && (decorators as NodePath<types.Decorator>[]).length) {
            acc.push(...(decorators as NodePath<types.Decorator>[]));
        }
        return acc;
    }, []);
}

function getDecoratorMetadata(
    decoratorPath: NodePath<types.Decorator>,
    state: LwcBabelPluginPass
): DecoratorMeta | null {
    const expressionPath = decoratorPath.get('expression') as NodePath<types.Node>;

    let name: LwcDecoratorName;
    if (expressionPath.isIdentifier()) {
        name = expressionPath.node.name as LwcDecoratorName;
    } else if (expressionPath.isCallExpression()) {
        name = (expressionPath.node.callee as types.V8IntrinsicIdentifier).name as LwcDecoratorName;
    } else {
        handleInvalidDecoratorError(decoratorPath, state);
        return null;
    }

    const propertyName = ((decoratorPath.parent as types.ClassMethod).key as types.Identifier).name;
    const decoratedNodeType = getDecoratedNodeType(decoratorPath, state);

    return {
        name,
        propertyName,
        path: decoratorPath,
        decoratedNodeType,
    };
}

function getMetadataObjectPropertyList(
    t: BabelTypes,
    decoratorMetas: DecoratorMeta[],
    classBodyItems: NodePath<ClassBodyItem>[],
    state: LwcBabelPluginPass
) {
    const list = [
        ...api.transform(t, decoratorMetas, classBodyItems, state),
        ...track.transform(t, decoratorMetas),
        ...wire.transform(t, decoratorMetas, state),
    ];

    const fieldNames = classBodyItems
        .filter((field) => field.isClassProperty({ computed: false, static: false }))
        .filter((field) => !(field.node as types.ClassProperty).decorators)
        .map((field) => ((field.node as types.ClassProperty).key as types.Identifier).name);
    if (fieldNames.length) {
        list.push(t.objectProperty(t.identifier('fields'), t.valueToNode(fieldNames)));
    }

    return list;
}

function warnOnDuplicateMembers(items: NodePath<ClassBodyItem>[], state: LwcBabelPluginPass) {
    const seen = new Map<string, 'field' | 'method' | 'accessor' | 'warned'>();
    for (const item of items) {
        if (!item.isClassMethod() && !item.isClassProperty()) {
            continue;
        }
        const { node } = item;
        const { key } = node;
        if (
            node.static ||
            node.computed ||
            (key.type !== 'Identifier' && key.type !== 'StringLiteral')
        ) {
            continue;
        }
        const name = key.type === 'Identifier' ? key.name : key.value;
        const kind =
            node.type === 'ClassProperty'
                ? 'field'
                : node.kind === 'method'
                  ? 'method'
                  : 'accessor';
        const previous = seen.get(name);
        if (previous === undefined) {
            seen.set(name, kind);
        } else if (previous !== kind && previous !== 'warned') {
            // A getter and setter can both conflict with the same field. Warn only once.
            seen.set(name, 'warned');
            const message = generateErrorMessage(LWCClassErrors.DUPLICATE_CLASS_MEMBER, [name]);
            const start = key.loc?.start;
            const position = start ? `:${start.line}:${start.column + 1}` : '';
            const location = state.filename ? ` (${state.filename}${position})` : '';
            // Keep the warning non-fatal even for builds that treat Rollup warnings as errors.
            // eslint-disable-next-line no-console
            console.warn(`${message}${location}`);
        }
    }
}

function decorators({ types: t }: BabelAPI): Visitor<LwcBabelPluginPass> {
    function createRegisterDecoratorsCallExpression(
        path: NodePath<types.Class>,
        classExpression: types.Identifier | types.ClassExpression,
        props: any[]
    ) {
        const id = addNamed(path, REGISTER_DECORATORS_ID, LWC_PACKAGE_ALIAS);
        return t.callExpression(id, [classExpression, t.objectExpression(props)]);
    }

    // Babel reinvokes visitors for node reinsertion so we use this to avoid an infinite loop.
    const visitedClasses = new WeakSet();

    return {
        Class(path, state) {
            const { node } = path;

            if (visitedClasses.has(node)) {
                return;
            }
            visitedClasses.add(node);

            const classBodyItems: NodePath<ClassBodyItem>[] = path.get(
                'body.body'
            ) as NodePath<ClassBodyItem>[];
            if (classBodyItems.length === 0) {
                return;
            }

            if (
                node.superClass === null &&
                isAPIFeatureEnabled(
                    APIFeature.SKIP_UNNECESSARY_REGISTER_DECORATORS,
                    getAPIVersionFromNumber(state.opts.apiVersion)
                )
            ) {
                // Any class exposing a field *must* extend either LightningElement or some other superclass.
                // Even in the case of superclasses and mixins that expose fields, those must extend something as well.
                // So we can skip classes without a superclass to avoid adding unnecessary registerDecorators calls.
                // However, we only do this in later API versions to avoid a breaking change.
                return;
            }

            const decoratorPaths = collectDecoratorPaths(classBodyItems);
            const decoratorMetas = decoratorPaths
                .map((path) => getDecoratorMetadata(path, state))
                .filter((meta) => meta !== null);

            validate(decoratorMetas, state);

            if (node.superClass) {
                warnOnDuplicateMembers(classBodyItems, state);
            }

            const metaPropertyList = getMetadataObjectPropertyList(
                t,
                decoratorMetas,
                classBodyItems,
                state
            );
            if (metaPropertyList.length === 0) {
                return;
            }

            decoratorPaths.forEach((path) => path.remove());

            const isAnonymousClassDeclaration =
                path.isClassDeclaration() && !path.get('id').isIdentifier();
            const shouldTransformAsClassExpression =
                path.isClassExpression() || isAnonymousClassDeclaration;

            if (shouldTransformAsClassExpression) {
                // Example:
                //      export default class extends LightningElement {}
                // Output:
                //      export default registerDecorators(class extends LightningElement {});
                // if it does not have an id, we can treat it as a ClassExpression
                const classExpression = t.toExpression(node);
                path.replaceWith(
                    createRegisterDecoratorsCallExpression(path, classExpression, metaPropertyList)
                );
            } else {
                // Example: export default class NamedClass extends LightningElement {}
                // Output:
                //      export default class NamedClass extends LightningElement {}
                //      registerDecorators(NamedClass);
                // Note: This will be further transformed
                const statementPath = path.getStatementParent();
                statementPath!.insertAfter(
                    t.expressionStatement(
                        createRegisterDecoratorsCallExpression(path, node.id!, metaPropertyList)
                    )
                );
            }
        },
    };
}

export { decorators, removeImportedDecoratorSpecifiers, validateImportedLwcDecoratorUsage };
