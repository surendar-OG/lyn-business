/**
 * WebMCP declarative form annotations.
 *
 * Chrome's WebMCP declarative API turns a semantic HTML form into an
 * agent-callable tool from four attributes: `toolname`, `tooldescription`,
 * `toolautosubmit` and `toolparamdescription`. The attributes are inert in
 * browsers that do not implement the proposal, so the form behaves exactly as
 * before while agent-capable browsers can discover and fill it.
 *
 * React's JSX typings do not include the attributes yet, so they are declared
 * here rather than hidden behind casts in the component.
 */
import 'react';

declare module 'react' {
  interface FormHTMLAttributes<T> {
    toolname?: string;
    tooldescription?: string;
    toolautosubmit?: boolean | 'true' | 'false';
  }

  interface InputHTMLAttributes<T> {
    toolparamdescription?: string;
    toolparamtitle?: string;
  }

  interface TextareaHTMLAttributes<T> {
    toolparamdescription?: string;
    toolparamtitle?: string;
  }
}
