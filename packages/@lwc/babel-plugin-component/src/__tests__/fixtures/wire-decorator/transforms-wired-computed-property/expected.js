import { registerDecorators as _registerDecorators } from "lwc";
import _tmpl from "./test.html";
import { LightningElement, registerComponent as _registerComponent } from "lwc";
import { getFoo } from "data-service";
const sym = Symbol("foo");
class Test extends LightningElement {
  constructor(...args) {
    super(...args);
    this.sym = "nope";
    this[sym] = void 0;
    this["computedStr"] = void 0;
  }
  [Symbol.for("method")]() {}
  /*LWC compiler vX.X.X*/
}
_registerDecorators(Test, {
  wire: {
    [sym]: {
      adapter: getFoo,
      config: function ($cmp) {
        return {};
      }
    },
    ["computedStr"]: {
      adapter: getFoo,
      config: function ($cmp) {
        return {};
      }
    },
    [Symbol.for("method")]: {
      adapter: getFoo,
      method: 1,
      config: function ($cmp) {
        return {};
      }
    }
  },
  fields: ["sym"]
});
const __lwc_component_class_internal = _registerComponent(Test, {
  tmpl: _tmpl,
  sel: "lwc-test",
  apiVersion: 9999999
});
export default __lwc_component_class_internal;