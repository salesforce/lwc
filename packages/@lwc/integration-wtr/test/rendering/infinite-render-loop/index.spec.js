import { createElement } from 'lwc';
import Loop from 'x/loop';
import { catchUnhandledRejectionsAndErrors } from '../../../helpers/utils.js';

const nextTask = () => new Promise((resolve) => setTimeout(resolve));

function startLoop(target) {
    const elm = createElement('x-loop', { is: Loop });
    elm.target = target;
    document.body.appendChild(elm);
    return elm;
}

describe('render loop detection', function () {
    // These cases intentionally exercise thousands of renders, including on slower browsers.
    this.timeout(15000);
    let errors;
    beforeEach(() => {
        errors = [];
    });
    catchUnhandledRejectionsAndErrors((error) => errors.push(error));

    it('counts each component separately and resets after yielding', async () => {
        const first = startLoop(600);
        const second = startLoop(600);
        await nextTask();
        expect(first.shadowRoot.textContent).toBe('600/600');
        expect(second.shadowRoot.textContent).toBe('600/600');
        await nextTask();
        first.target = 1200;
        await nextTask();
        expect(first.shadowRoot.textContent).toBe('1200/1200');
        expect(errors).toEqual([]);
    });

    it.runIf(process.env.NODE_ENV === 'production')(
        'does not limit re-renders in production',
        async () => {
            const elm = startLoop(1001);
            await nextTask();
            expect(elm.shadowRoot.textContent).toBe('1001/1001');
            expect(errors).toEqual([]);
        }
    );

    it.runIf(process.env.NODE_ENV !== 'production')(
        'stops runaway re-renders and allows a later update',
        async () => {
            const elm = startLoop(1001);
            await nextTask();
            await nextTask();
            expect(errors.length).toBe(1);
            expect(errors[0].message).toContain('renderedCallback()');
            expect(errors[0].wcStack).toContain('<x-loop>');
            expect(elm.shadowRoot.textContent).toBe('1000/1001');

            elm.target = 1002;
            await nextTask();
            expect(elm.shadowRoot.textContent).toBe('1002/1002');
        }
    );
});
