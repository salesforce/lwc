import path from 'node:path';
import { describe, test, expect } from 'vitest';
import { CompilerError } from '@lwc/errors';
import { LWC_VERSION_COMMENT_REGEX } from '@lwc/shared';
import { compileComponentForSSR, compileTemplateForSSR } from '../index';

expect.addSnapshotSerializer({
    test(val) {
        return val instanceof CompilerError;
    },
    serialize(val: CompilerError, config, indentation, depth, refs, printer) {
        return printer(
            {
                message: val.message,
                location: val.location,
                filename: val.filename,
            },
            config,
            indentation,
            depth,
            refs
        );
    },
});

describe('component compilation', () => {
    test('implicit templates imports do not use full file paths', () => {
        const src = `
        import { LightningElement } from 'lwc';
        export default class extends LightningElement {}
        `;
        const filename = path.resolve('component.js');
        const { code } = compileComponentForSSR(src, filename, {});
        expect(code).toContain('import __lwcTmpl from "./component.html"');
    });
    test('explicit templates imports do not use full file paths', () => {
        const src = `
        import { LightningElement } from 'lwc';
        import explicit from './explicit.html';
        export default class extends LightningElement {}
        `;
        const filename = path.resolve('component.js');
        const { code } = compileComponentForSSR(src, filename, {});
        expect(code).toContain('import explicit from "./explicit.html"');
    });
    test('components include LWC version comment', () => {
        const src = `
      import { LightningElement } from 'lwc';
      export default class extends LightningElement {}
      `;
        const filename = path.resolve('component.js');
        const { code } = compileComponentForSSR(src, filename, {});
        expect(code).toMatch(LWC_VERSION_COMMENT_REGEX);
    });
    test('supports .ts file imports', () => {
        const src = `
            import { LightningElement } from 'lwc';
            export default class extends LightningElement {}
        `;
        const filename = path.resolve('component.ts');
        const { code } = compileComponentForSSR(src, filename, {});
        expect(code).toContain('import __lwcTmpl from "./component.html"');
    });

    describe('wire decorator', () => {
        test('error when using @wire and @track together', () => {
            const src = `import { track, wire, LightningElement } from "lwc";
import { getFoo } from "data-service";
export default class Test extends LightningElement {
  @track
  @wire(getFoo, { key1: "$prop1", key2: ["fixed", "array"] })
  wiredWithTrack;
}
`;
            expect(() => compileComponentForSSR(src, 'test.js', {}))
                .toThrowErrorMatchingInlineSnapshot(`
          {
            "filename": "test.js",
            "location": {
              "column": 2,
              "length": 59,
              "line": 5,
              "start": 156,
            },
            "message": "LWC1095: @wire method or property cannot be used with @track",
          }
        `);
        });
        test('throws when wired method is combined with @api', () => {
            const src = `import { api, wire, LightningElement } from "lwc";
import { getFoo } from "data-service";
export default class Test extends LightningElement {
  @api
  @wire(getFoo, { key1: "$prop1", key2: ["fixed"] })
  wiredWithApi() {}
}
`;

            expect(() => compileComponentForSSR(src, 'test.js', {}))
                .toThrowErrorMatchingInlineSnapshot(`
            {
              "filename": "test.js",
              "location": {
                "column": 2,
                "length": 50,
                "line": 5,
                "start": 152,
              },
              "message": "LWC1095: @wire method or property cannot be used with @api",
            }
          `);
        });
        test('throws when computed property is expression', () => {
            const src = `import { wire, LightningElement } from "lwc";
import { getFoo } from "data-service";
const symbol = Symbol.for("key");
export default class Test extends LightningElement {
  // accidentally an array expression = oops!
  @wire(getFoo, { [[symbol]]: "$prop1", key2: ["fixed", "array"] })
  wiredFoo;
}
`;

            expect(() => compileComponentForSSR(src, 'test.js', {}))
                .toThrowErrorMatchingInlineSnapshot(`
                  {
                    "filename": "test.js",
                    "location": {
                      "column": 2,
                      "length": 77,
                      "line": 6,
                      "start": 220,
                    },
                    "message": "LWC1200: Computed property in @wire config must be a constant or primitive literal.",
                  }
                `);
        });
    });

    describe('string literal module names', () => {
        const filename = path.resolve('component.js');
        const component = `
        import { LightningElement } from 'lwc';
        export default class extends LightningElement {}
        `;

        test('keeps a string literal export name', () => {
            const src = `
            ${component}
            const value = 1;
            export { value as 'the-value' };
            `;
            const { code } = compileComponentForSSR(src, filename, {});
            expect(code).toContain('export {value as "the-value"}');
        });

        test('keeps a string literal name on a re-export', () => {
            const src = `
            ${component}
            export { 'a-b' as other } from './other.js';
            `;
            const { code } = compileComponentForSSR(src, filename, {});
            expect(code).toContain('export {"a-b" as other} from "./other.js"');
        });

        test('keeps a string literal name on a namespace re-export', () => {
            const src = `
            ${component}
            export * as 'the-namespace' from './other.js';
            `;
            const { code } = compileComponentForSSR(src, filename, {});
            expect(code).toContain('export * as "the-namespace" from "./other.js"');
        });

        test('keeps a string literal import name', () => {
            const src = `
            import { LightningElement } from 'lwc';
            import { 'a-b' as value } from './other.js';
            export default class extends LightningElement {}
            export const used = value;
            `;
            const { code } = compileComponentForSSR(src, filename, {});
            expect(code).toContain('import {"a-b" as value} from "./other.js"');
        });

        test('escapes a quote inside a string literal name', () => {
            const src = `
            ${component}
            const value = 1;
            export { value as 'qu"ote' };
            `;
            const { code } = compileComponentForSSR(src, filename, {});
            expect(code).toContain('export {value as "qu\\"ote"}');
        });
    });
});

describe('template compilation', () => {
    test('template include LWC version comment', () => {
        const src = `<template></template>`;
        const filename = path.resolve('component.html');
        const { code } = compileTemplateForSSR(src, filename, {});
        expect(code).toMatch(LWC_VERSION_COMMENT_REGEX);
    });

    test('iterator directive resolves a nested member expression against the instance', () => {
        const src = `<template>
            <template iterator:it={items.nested.data}>
                <li key={it.value}>{it.value}</li>
            </template>
        </template>`;
        const { code } = compileTemplateForSSR(src, path.resolve('component.html'), {});
        expect(code).toContain('instance.items.nested.data');
    });
});
