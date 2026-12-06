// mammoth's prebuilt browser bundle: same API as the package entry, no Node built-ins needed.
declare module 'mammoth/mammoth.browser.js' {
  import mammoth from 'mammoth';
  export default mammoth;
}
