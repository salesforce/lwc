import { wire, LightningElement } from "lwc";
import { getFoo } from "data-service";
const sym = Symbol("foo");
export default class Test extends LightningElement {
  sym = "nope";
  @wire(getFoo)
  [sym];
  @wire(getFoo)
  ["computedStr"];
  @wire(getFoo)
  [Symbol.for("method")]() {}
}
