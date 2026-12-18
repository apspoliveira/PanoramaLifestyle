import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/** Web-only document shell: keeps the standard scroll reset and adds a visible keyboard focus ring. */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="pt">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: FOCUS_CSS }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

// Keyboard users need to see where they are; mouse and touch users do not get the ring (:focus-visible).
const FOCUS_CSS = `
[role="button"]:focus-visible, [role="link"]:focus-visible, [role="tab"]:focus-visible,
[role="checkbox"]:focus-visible, [role="radio"]:focus-visible, a:focus-visible, [tabindex]:focus-visible {
  outline: 3px solid #1C1B1F;
  outline-offset: 2px;
  box-shadow: 0 0 0 5px rgba(255, 255, 255, 0.9);
}
`;
