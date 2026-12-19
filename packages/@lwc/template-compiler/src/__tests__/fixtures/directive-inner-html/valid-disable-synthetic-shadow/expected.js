import _implicitStylesheets from "./valid-disable-synthetic-shadow.css";
import _implicitScopedStylesheets from "./valid-disable-synthetic-shadow.scoped.css?scoped=true";
import { freezeTemplate, registerTemplate } from "lwc";
function tmpl($api, $cmp, $slotset, $ctx) {
  const { shc: api_sanitize_html_content, h: api_element } = $api;
  return [
    api_element("div", {
      props: {
        innerHTML:
          $ctx._rawHtml$0 !== ($ctx._rawHtml$0 = $cmp.foo)
            ? ($ctx._sanitizedHtml$0 = api_sanitize_html_content($cmp.foo))
            : $ctx._sanitizedHtml$0,
      },
      key: 0,
    }),
  ];
  /*LWC compiler vX.X.X*/
}
export default registerTemplate(tmpl);
tmpl.stylesheets = [];
tmpl.stylesheetToken = "lwc-259ekilaq8f";
if (_implicitStylesheets) {
  tmpl.stylesheets.push.apply(tmpl.stylesheets, _implicitStylesheets);
}
if (_implicitScopedStylesheets) {
  tmpl.stylesheets.push.apply(tmpl.stylesheets, _implicitScopedStylesheets);
}
freezeTemplate(tmpl);
