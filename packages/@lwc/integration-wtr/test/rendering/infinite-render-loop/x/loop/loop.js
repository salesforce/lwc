import { LightningElement, api } from 'lwc';

export default class Loop extends LightningElement {
    @api target;
    count = 0;

    renderedCallback() {
        // Bound the loop so the test can finish even if detection is broken or disabled.
        if (this.count < this.target) {
            this.count++;
        }
    }
}
