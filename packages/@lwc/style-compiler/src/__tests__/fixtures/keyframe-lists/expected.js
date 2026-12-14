function stylesheet(token, useActualHostSelector, useNativeDirPseudoclass) {
  var shadowSelector = token ? ("[" + token + "]") : "";
  var hostSelector = token ? ("[" + token + "-host]") : "";
  var suffixToken = token ? ("-" + token) : "";
  return "@keyframes fade" + suffixToken + " {}@keyframes slide" + suffixToken + " {}div" + shadowSelector + " {animation-name: fade" + suffixToken + ", external, slide" + suffixToken + ";-webkit-animation-name: slide" + suffixToken + ",fade" + suffixToken + ";}span" + shadowSelector + " {animation: 1s steps(2, end) fade" + suffixToken + ",slide" + suffixToken + " 2s, external 3s;-webkit-animation: 1s fade" + suffixToken + ", 2s slide" + suffixToken + ";}p" + shadowSelector + " {animation-name: var(--name, fade), slide" + suffixToken + ";}";
  /*LWC compiler vX.X.X*/
}
export default [stylesheet];