// linalg-tool content script: floating launcher on Feishu / Lark doc pages.
//
// Renders a single fixed-position button in a closed-off Shadow DOM so that
// neither Feishu's CSS can break our widget nor our CSS can leak into the host
// page. Clicking it asks the service worker to open the extension side panel.
//
// IMPORTANT: chrome.sidePanel.open() must run inside the same call stack as the
// user gesture. The click handler below is therefore a plain (non-async)
// function that calls chrome.runtime.sendMessage() synchronously as its first
// statement -- no await, no promise hop, no setTimeout before the send.
(() => {
  'use strict';

  const HOST_ID = 'linalg-tool-launcher-host';

  // Guard against double injection (SPA navigations, manual re-injection).
  if (document.getElementById(HOST_ID)) return;

  function mount() {
    if (document.getElementById(HOST_ID)) return;

    const host = document.createElement('div');
    host.id = HOST_ID;
    // Only the host positioning lives on the light-DOM node; everything else is
    // scoped inside the shadow root.
    host.style.cssText = [
      'position:fixed',
      'top:48%',
      'right:0',
      'width:0',
      'height:0',
      'z-index:2147483646',
      'pointer-events:none',
    ].join(';');

    const root = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      :host { all: initial; }
      .launcher {
        position: fixed;
        top: 48%;
        right: 4px;
        transform: translateY(-50%);
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        padding: 0;
        border: none;
        border-radius: 12px 4px 4px 12px;
        background: #4f46e5;
        color: #ffffff;
        font-family: "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
        font-size: 20px;
        font-weight: 600;
        line-height: 1;
        cursor: pointer;
        pointer-events: auto;
        opacity: 0.82;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.24);
        transition: transform 160ms ease, box-shadow 160ms ease, opacity 160ms ease, background-color 160ms ease;
        -webkit-font-smoothing: antialiased;
      }
      .launcher:hover {
        opacity: 1;
        background: #4338ca;
        transform: translateY(-50%) scale(1.08);
        box-shadow: 0 6px 18px rgba(79, 70, 229, 0.42);
      }
      .launcher:active {
        transform: translateY(-50%) scale(0.96);
        box-shadow: 0 2px 6px rgba(79, 70, 229, 0.34);
      }
      .launcher:focus-visible {
        outline: 2px solid #c7d2fe;
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: reduce) {
        .launcher { transition: none; }
        .launcher:hover, .launcher:active { transform: translateY(-50%); }
      }
    `;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'launcher';
    button.title = '打开 linalg-tool 公式侧边栏';
    button.setAttribute('aria-label', '打开 linalg-tool 公式侧边栏');
    button.textContent = '∑';

    // Synchronous handler -- the message is sent in the first statement so the
    // user-gesture chain reaches chrome.sidePanel.open() unbroken.
    button.addEventListener('click', function onLauncherClick(event) {
      chrome.runtime.sendMessage({ type: 'OPEN_SIDE_PANEL' });
      event.preventDefault();
      event.stopPropagation();
    });

    root.appendChild(style);
    root.appendChild(button);

    (document.body || document.documentElement).appendChild(host);
  }

  if (document.body) {
    mount();
  } else {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  }
})();
