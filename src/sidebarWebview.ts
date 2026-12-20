import * as path from 'path';
import type * as vscode from 'vscode';
import { getDefaultOpenCodeProviderOptions } from './openCodeAdapter';
import { getSharedWebviewRuntimeScript } from './webviewSharedRuntime';
import { getDatabaseOverviewCardHtml, getDatabaseOverviewScript } from './databaseOverviewSettings';

function joinExtensionUri(extensionUri: vscode.Uri, ...segments: string[]): vscode.Uri {
  const base = extensionUri as any;
  if (typeof base?.with === 'function') {
    return base.with({ path: path.posix.join(base.path, ...segments) });
  }
  const basePath = base?.fsPath || base?.path || String(base);
  const joined = path.join(basePath, ...segments);
  return {
    ...(base || {}),
    fsPath: joined,
    path: joined,
    toString: () => joined
  } as vscode.Uri;
}

function escapeHtmlText(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getSidebarFallbackHtml(message: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SoloMap</title>
  <style>
    body { margin: 0; padding: 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: var(--vscode-foreground); background: var(--vscode-sideBar-background); }
    .title { font-size: 13px; font-weight: 700; margin-bottom: 8px; }
    .message { font-size: 12px; line-height: 1.45; color: var(--vscode-descriptionForeground); }
  </style>
</head>
<body>
  <div class="title">SoloMap</div>
  <div class="message">${escapeHtmlText(message)}</div>
</body>
</html>`;
}

export function getSidebarWebviewHtml(webview: vscode.Webview, extensionUri: vscode.Uri): string {
    const codiconsUri = webview.asWebviewUri(joinExtensionUri(extensionUri, 'node_modules', '@vscode', 'codicons', 'dist', 'codicon.css'));
    const wordmarkUri = webview.asWebviewUri(joinExtensionUri(extensionUri, 'resources', 'logo_with_text.svg'));
    const intelligenceMarkdownUri = webview.asWebviewUri(joinExtensionUri(extensionUri, 'node_modules', 'markdown-it', 'dist', 'browser', 'markdown-it.umd.min.js'));
    const defaultOpenCodeProviders = JSON.stringify(getDefaultOpenCodeProviderOptions());
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SoloMap</title>
  <!-- Load Inter & Outfit Fonts Asynchronously -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&family=Outfit:wght@400;600;800&display=swap" media="print" onload="this.media='all'">
  <link rel="stylesheet" href="${codiconsUri}">
  <noscript>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&family=Outfit:wght@400;600;800&display=swap" rel="stylesheet">
  </noscript>

  <style>
    :root {
      --bg-dark: #0f111a;
      --bg-glass: rgba(22, 28, 45, 0.5);
      --border-glass: rgba(255, 255, 255, 0.08);
      --glow-blue: rgba(0, 229, 255, 0.8);
      --glow-green: rgba(0, 230, 118, 0.8);
      --text-main: #e2e8f0;
      --text-muted: #94a3b8;
    }

    * {
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.28) transparent;
    }

    *::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }

    *::-webkit-scrollbar-track {
      background: transparent;
    }

    *::-webkit-scrollbar-thumb {
      border: 2px solid transparent;
      border-radius: 999px;
      background: rgba(148, 163, 184, 0.26);
      background-clip: content-box;
    }

    *::-webkit-scrollbar-thumb:hover {
      background: rgba(148, 163, 184, 0.42);
      background-clip: content-box;
    }

    body {
      margin: 0;
      padding: 12px 12px 78px;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', 'Source Han Sans SC', Roboto, Helvetica, Arial, sans-serif;
      background: var(--vscode-sidebar-background, var(--bg-dark));
      color: var(--text-main);
      overflow-x: hidden;
    }

    .header-container {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
    }

    h2 {
      font-family: 'Outfit', sans-serif;
      font-size: 15px;
      font-weight: 800;
      margin: 0;
      background: linear-gradient(135deg, #00e5ff 0%, #7c4dff 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      letter-spacing: -0.5px;
    }

    .header-actions {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .btn-gear {
      background: none;
      border: none;
      cursor: pointer;
      color: var(--text-muted);
      padding: 4px;
      display: flex;
      align-items: center;
      transition: color 0.2s;
    }

    .codicon {
      font-size: 15px;
      line-height: 1;
    }

    .brand-title {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .brand-wordmark {
      width: 120px;
      height: auto;
      flex-shrink: 0;
    }

    .btn-gear:hover {
      color: #00e5ff;
    }

    .btn-collaboration {
      width: 28px;
      height: 28px;
      border-radius: 999px;
      justify-content: center;
      position: relative;
    }

    .btn-collaboration.is-active {
      color: #49d6d0;
      background: rgba(73, 214, 208, 0.10);
    }

    .btn-collaboration .collaboration-badge {
      position: absolute;
      top: 1px;
      right: 1px;
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: #49d6d0;
      box-shadow: 0 0 0 2px var(--vscode-sidebar-background, var(--bg-dark));
      display: none;
    }

    .btn-collaboration.has-room .collaboration-badge {
      display: block;
    }

    .btn-focus-timer {
      width: 23px;
      height: 23px;
      border-radius: 999px;
      justify-content: center;
      background:
        radial-gradient(circle at center, rgba(15, 17, 26, 0.95) 0 56%, transparent 58%),
        conic-gradient(#00e5ff var(--focus-progress, 0deg), rgba(255,255,255,0.12) 0deg);
      color: var(--text-muted);
      border: 1px solid rgba(255,255,255,0.08);
      padding: 0;
    }

    .btn-focus-timer.is-active {
      color: #00e5ff;
      border-color: rgba(0, 229, 255, 0.28);
      box-shadow: 0 0 10px rgba(0, 229, 255, 0.16);
    }

    /* Settings Panel Overlay */
    .settings-overlay,
    .focus-timer-overlay,
    .intelligence-overlay,
    .collaboration-overlay {
      position: absolute;
      top: 45px;
      left: 10px;
      right: 10px;
      background: rgba(15, 17, 26, 0.95);
      backdrop-filter: blur(14px);
      border: 1px solid var(--border-glass);
      border-radius: 8px;
      padding: 12px;
      z-index: 50;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6);
      display: none;
      max-height: calc(100vh - 70px);
      overflow-y: auto;
      animation: slide-down 0.2s ease-out;
    }

    .settings-overlay {
      z-index: 101;
    }

    .collaboration-overlay {
      padding: 0;
      overflow: hidden;
    }

    .intelligence-overlay {
      padding: 0;
      overflow: hidden;
      height: min(560px, calc(100vh - 130px));
      max-height: calc(100vh - 130px);
      flex-direction: column;
    }

    .intelligence-overlay .settings-header {
      margin: 0;
      padding: 12px;
      flex: 0 0 auto;
    }

    .intelligence-home,
    .intelligence-thread {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      padding: 16px 14px;
    }

    .intelligence-kicker {
      color: var(--text-muted);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.05em;
    }

    .intelligence-intro {
      margin: 10px 0 7px;
      color: var(--text-main);
      font-size: 19px;
      line-height: 1.3;
      font-weight: 750;
    }

    .intelligence-description {
      margin: 0 0 18px;
      color: var(--text-muted);
      font-size: 11px;
      line-height: 1.6;
    }

    .intelligence-prompt,
    .intelligence-recent-item {
      display: block;
      width: 100%;
      padding: 10px;
      margin-bottom: 7px;
      border: 1px solid var(--border-glass);
      border-radius: 7px;
      background: rgba(255, 255, 255, 0.035);
      color: var(--text-main);
      text-align: left;
      font: inherit;
      font-size: 11px;
      line-height: 1.45;
      cursor: pointer;
    }

    .intelligence-prompt:hover,
    .intelligence-recent-item:hover {
      border-color: rgba(0, 229, 255, 0.45);
      background: rgba(0, 229, 255, 0.06);
    }

    .intelligence-recent-title {
      margin: 17px 0 9px;
      color: var(--text-muted);
      font-size: 10px;
      font-weight: 700;
    }

    .intelligence-recent-item span {
      display: block;
      margin-top: 3px;
      color: var(--text-muted);
      font-size: 9px;
    }

    .intelligence-message {
      padding: 10px 11px;
      margin-bottom: 10px;
      border-radius: 8px;
      color: var(--text-main);
      font-size: 11px;
      line-height: 1.6;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    .intelligence-message.user {
      margin-left: 20px;
      background: rgba(124, 77, 255, 0.16);
    }

    .intelligence-message.assistant {
      margin-right: 12px;
      background: rgba(255, 255, 255, 0.045);
    }

    .intelligence-message.markdown { white-space: normal; }
    .intelligence-message.markdown > :first-child { margin-top: 0; }
    .intelligence-message.markdown > :last-child { margin-bottom: 0; }
    .intelligence-message.markdown p { margin: 0 0 8px; }
    .intelligence-message.markdown h1,
    .intelligence-message.markdown h2,
    .intelligence-message.markdown h3 { margin: 12px 0 7px; line-height: 1.3; }
    .intelligence-message.markdown h1 { font-size: 15px; }
    .intelligence-message.markdown h2 { font-size: 13px; }
    .intelligence-message.markdown h3 { font-size: 12px; }
    .intelligence-message.markdown ul,
    .intelligence-message.markdown ol { margin: 5px 0 9px; padding-left: 19px; }
    .intelligence-message.markdown li { margin: 3px 0; }
    .intelligence-message.markdown a { color: #74eaff; }
    .intelligence-message.markdown code { border-radius: 3px; padding: 1px 3px; background: rgba(255, 255, 255, 0.09); font-family: var(--vscode-editor-font-family, monospace); }
    .intelligence-message.markdown pre { margin: 8px 0; padding: 9px; border-radius: 6px; overflow-x: auto; background: rgba(0, 0, 0, 0.27); }
    .intelligence-message.markdown pre code { padding: 0; background: none; }
    .intelligence-message.markdown blockquote { margin: 8px 0; padding-left: 10px; border-left: 2px solid #00b0ff; color: var(--text-muted); }
    .intelligence-message.markdown table { display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; }
    .intelligence-message.markdown th,
    .intelligence-message.markdown td { padding: 4px 6px; border: 1px solid var(--border-glass); }

    .intelligence-message.pending {
      color: var(--text-muted);
    }

    .intelligence-composer {
      display: flex;
      flex-direction: column;
      gap: 7px;
      flex: 0 0 auto;
      padding: 11px 12px 12px;
      border-top: 1px solid var(--border-glass);
      background: rgba(15, 17, 26, 0.98);
    }

    .intelligence-composer-row {
      display: flex;
      align-items: flex-end;
      gap: 7px;
    }

    .intelligence-composer textarea {
      flex: 1;
      min-width: 0;
      min-height: 54px;
      max-height: 130px;
      resize: vertical;
    }

    .intelligence-send {
      flex: 0 0 32px;
      height: 32px;
      border: 0;
      border-radius: 6px;
      color: #081018;
      background: #00e5ff;
      cursor: pointer;
    }

    .intelligence-send:disabled { opacity: 0.45; cursor: default; }
    .intelligence-error { color: #ff8f98; font-size: 10px; line-height: 1.4; }

    @media (max-height: 340px) {
      .intelligence-overlay {
        height: calc(100vh - 60px);
        max-height: calc(100vh - 60px);
        z-index: 101;
      }
      .intelligence-overlay .settings-header { padding: 7px 8px; }
      .intelligence-composer { padding: 6px 8px; gap: 3px; }
      .intelligence-composer textarea { min-height: 32px; }
    }

    @media (max-height: 220px) {
      .intelligence-composer textarea { box-sizing: border-box; height: 32px; max-height: 32px; resize: none; }
    }

    .collaboration-overlay .settings-header {
      margin: 0;
      padding: 12px;
    }

    .collaboration-content {
      max-height: calc(100vh - 118px);
      display: flex;
      flex-direction: column;
      min-height: 260px;
    }

    .collaboration-start,
    .collaboration-room-list {
      padding: 12px;
    }

    .collaboration-intro {
      color: var(--text-muted);
      font-size: 10.5px;
      line-height: 1.55;
      margin: 0 0 10px;
    }

    .collaboration-lobby-card {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 10px;
      margin: 0 0 12px;
      padding: 11px;
      border: 1px solid rgba(73, 214, 208, 0.28);
      border-radius: 9px;
      background: linear-gradient(135deg, rgba(73, 214, 208, 0.11), rgba(110, 86, 207, 0.08));
    }

    .collaboration-lobby-copy {
      min-width: 0;
    }

    .collaboration-lobby-title {
      display: block;
      color: var(--text-main);
      font-size: 11px;
      font-weight: 800;
      margin-bottom: 3px;
    }

    .collaboration-lobby-detail {
      display: block;
      color: var(--text-muted);
      font-size: 9px;
      line-height: 1.45;
    }

    .collaboration-lobby-card .collaboration-primary {
      min-width: 88px;
      white-space: nowrap;
    }

    .collaboration-create-row {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .collaboration-create-label {
      color: var(--text-muted);
      font-size: 9.5px;
      font-weight: 750;
    }

    .collaboration-create-controls {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 112px;
      gap: 8px;
      align-items: stretch;
    }

    .collaboration-create-controls .settings-input,
    .collaboration-create-controls .collaboration-primary {
      box-sizing: border-box;
      width: 100%;
      min-height: 40px;
      height: 40px;
    }

    .collaboration-create-controls .collaboration-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      white-space: nowrap;
    }

    .collaboration-quota-note {
      color: var(--text-muted);
      font-size: 8.5px;
      line-height: 1.45;
      margin-top: 1px;
    }

    .collaboration-join-row {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--border-glass);
    }

    .collaboration-join-controls {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 72px;
      gap: 8px;
      align-items: stretch;
    }

    .collaboration-join-controls .settings-input,
    .collaboration-join-controls .collaboration-secondary {
      box-sizing: border-box;
      width: 100%;
      min-height: 40px;
      height: 40px;
    }

    .collaboration-primary,
    .collaboration-secondary,
    .collaboration-message-action {
      min-height: 34px;
      border-radius: 7px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      padding: 7px 10px;
      color: var(--text-main);
      background: rgba(255, 255, 255, 0.05);
      cursor: pointer;
      font-size: 10.5px;
      font-weight: 750;
    }

    .collaboration-primary {
      border-color: rgba(73, 214, 208, 0.42);
      background: rgba(73, 214, 208, 0.12);
      color: #8ff5ee;
    }

    .collaboration-primary:hover,
    .collaboration-primary:focus-visible {
      border-color: rgba(73, 214, 208, 0.72);
      background: rgba(73, 214, 208, 0.18);
    }

    .collaboration-primary:disabled,
    .collaboration-secondary:disabled,
    .collaboration-message-action:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }

    .collaboration-room-list {
      border-top: 1px solid var(--border-glass);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .collaboration-room-list-title {
      color: var(--text-muted);
      font-size: 9.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .collaboration-room-item {
      width: 100%;
      min-height: 42px;
      border: 1px solid var(--border-glass);
      border-radius: 7px;
      padding: 7px 9px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      color: var(--text-main);
      background: rgba(255, 255, 255, 0.03);
      cursor: pointer;
      text-align: left;
    }

    .collaboration-room-item:hover,
    .collaboration-room-item:focus-visible {
      border-color: rgba(73, 214, 208, 0.45);
      background: rgba(73, 214, 208, 0.07);
    }

    .collaboration-room-item-main {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .collaboration-room-item-name {
      font-size: 10.5px;
      font-weight: 800;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .collaboration-room-item-time {
      color: var(--text-muted);
      font-size: 9px;
      font-variant-numeric: tabular-nums;
    }

    .collaboration-room {
      display: flex;
      min-height: 0;
      flex: 1;
      flex-direction: column;
    }

    .collaboration-room-top {
      padding: 9px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      border-bottom: 1px solid var(--border-glass);
    }

    .collaboration-room-status {
      min-width: 0;
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--text-muted);
      font-size: 9.5px;
    }

    .collaboration-status-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: #fbbf24;
      flex: none;
    }

    .collaboration-status-dot.online {
      background: #49d6d0;
      box-shadow: 0 0 0 3px rgba(73, 214, 208, 0.10);
    }

    .collaboration-status-dot.error {
      background: #fb7185;
    }

    .collaboration-room-actions {
      display: inline-flex;
      gap: 6px;
    }

    .collaboration-room-actions .collaboration-secondary {
      min-height: 30px;
      padding: 5px 8px;
    }

    .collaboration-messages {
      flex: 1;
      min-height: 180px;
      max-height: min(440px, calc(100vh - 310px));
      overflow-y: auto;
      padding: 11px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .collaboration-empty,
    .collaboration-error {
      margin: auto;
      max-width: 260px;
      color: var(--text-muted);
      font-size: 10.5px;
      line-height: 1.55;
      text-align: center;
    }

    .collaboration-error {
      color: #fda4af;
      margin: 8px 0 0;
      max-width: none;
      text-align: left;
    }

    .collaboration-message {
      max-width: 92%;
      align-self: flex-start;
      padding: 8px 9px;
      border-radius: 9px 9px 9px 3px;
      border: 1px solid rgba(255, 255, 255, 0.10);
      background: rgba(255, 255, 255, 0.045);
    }

    .collaboration-message.mine {
      align-self: flex-end;
      border-radius: 9px 9px 3px 9px;
      border-color: rgba(124, 77, 255, 0.28);
      background: rgba(124, 77, 255, 0.10);
    }

    .collaboration-message-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 9px;
      margin-bottom: 4px;
      color: var(--text-muted);
      font-size: 8.5px;
    }

    .collaboration-message-meta {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex: none;
    }

    .collaboration-message-menu {
      width: 24px;
      height: 24px;
      padding: 0;
      border: 0;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--text-muted);
      background: transparent;
      cursor: pointer;
    }

    .collaboration-message-menu:hover,
    .collaboration-message-menu:focus-visible,
    .collaboration-message-menu[aria-expanded="true"] {
      color: var(--text-main);
      background: rgba(255, 255, 255, 0.08);
      outline: none;
    }

    .collaboration-message-menu .codicon {
      font-size: 12px;
    }

    .collaboration-message-author {
      color: #7be8e1;
      font-weight: 800;
    }

    .collaboration-message-text {
      color: var(--text-main);
      font-size: 10.5px;
      line-height: 1.5;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    .collaboration-message-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin-top: 7px;
    }

    .collaboration-message-actions[hidden] {
      display: none;
    }

    .collaboration-message-action {
      min-height: 28px;
      padding: 4px 7px;
      font-size: 9px;
      font-weight: 700;
    }

    .collaboration-compose {
      padding: 10px 11px 11px;
      border-top: 1px solid var(--border-glass);
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 7px;
      align-items: end;
    }

    .collaboration-compose textarea {
      min-height: 54px;
      max-height: 130px;
      resize: vertical;
    }

    .collaboration-footnote {
      padding: 0 11px 10px;
      color: var(--text-muted);
      font-size: 8.5px;
      line-height: 1.45;
    }

    @media (max-width: 320px) {
      .collaboration-lobby-card {
        grid-template-columns: 1fr;
      }

      .collaboration-lobby-card .collaboration-primary {
        width: 100%;
      }

      .collaboration-create-controls {
        grid-template-columns: 1fr;
      }

      .collaboration-join-controls {
        grid-template-columns: 1fr;
      }

      .collaboration-create-controls .collaboration-primary,
      .collaboration-join-controls .collaboration-secondary {
        width: 100%;
      }
    }

    .focus-timer-card {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .time-section-card {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 11px;
      border: 1px solid rgba(255, 255, 255, 0.11);
      border-radius: 9px;
      background: rgba(255, 255, 255, 0.035);
    }

    .time-section-title {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--text-main);
      font-size: 11px;
      font-weight: 800;
      line-height: 1.3;
    }

    .time-section-title .codicon {
      color: #00e5ff;
    }

    .focus-timer-status {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 9px 10px;
      border: 1px solid rgba(0, 229, 255, 0.18);
      border-radius: 7px;
      background: rgba(0, 229, 255, 0.055);
    }

    .focus-timer-countdown {
      font-size: 18px;
      font-weight: 850;
      color: var(--text-main);
      font-variant-numeric: tabular-nums;
    }

    .focus-timer-state {
      font-size: 10px;
      color: var(--text-muted);
      line-height: 1.35;
      text-align: right;
    }

    .focus-timer-row {
      display: grid;
      grid-template-columns: 1fr auto auto;
      gap: 6px;
      align-items: end;
    }

    .focus-timer-row .settings-input {
      min-width: 0;
    }

    .feedback-type-row {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
      margin-bottom: 8px;
    }

    .feedback-type-btn {
      border: 1px solid var(--border-glass);
      background: rgba(255, 255, 255, 0.04);
      color: var(--text-muted);
      border-radius: 6px;
      padding: 7px 5px;
      font-size: 10px;
      cursor: pointer;
    }

    .feedback-type-btn.active {
      color: #00e5ff;
      border-color: rgba(0, 229, 255, 0.55);
      background: rgba(0, 229, 255, 0.08);
    }

    @keyframes slide-down {
      from { transform: translateY(-8px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    .settings-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      border-bottom: 1px solid var(--border-glass);
      padding-bottom: 4px;
    }

    .settings-header h3 {
      font-family: 'Outfit', sans-serif;
      font-size: 12px;
      margin: 0;
      font-weight: 800;
      color: #00e5ff;
    }

    .btn-close-settings {
      background: none;
      border: none;
      cursor: pointer;
      color: var(--text-muted);
      font-size: 16px;
      font-weight: bold;
      padding: 0 4px;
    }

    .btn-close-settings:hover {
      color: #ff1744;
    }

    .settings-field {
      margin-bottom: 8px;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .settings-card {
      border: 1px solid rgba(255, 255, 255, 0.10);
      background: rgba(255, 255, 255, 0.035);
      border-radius: 7px;
      padding: 9px;
      margin-bottom: 9px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .settings-card-title {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 10.5px;
      font-weight: 800;
      color: var(--text-main);
    }

    .settings-card-title-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .settings-card-title-action {
      flex: 0 0 auto;
      padding: 3px 7px;
      font-size: 9px;
    }

    .automation-select-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 6px;
      align-items: center;
    }

    .automation-summary-line {
      color: var(--text-muted);
      font-size: 9.5px;
      line-height: 1.35;
    }

    .automation-focus-row {
      display: grid;
      grid-template-columns: 90px 1fr;
      gap: 6px;
      align-items: center;
    }

    .scheduled-task-panel {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .agent-time-planner {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .agent-time-planner-label {
      color: var(--text-main);
      font-size: 10.5px;
      font-weight: 800;
    }

    .agent-time-planner-help {
      color: var(--text-muted);
      font-size: 9.5px;
      line-height: 1.35;
    }

    .agent-time-planner-compose {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 7px;
      align-items: center;
    }

    .agent-time-planner-compose .settings-action-btn {
      white-space: nowrap;
    }

    .time-plan-draft {
      display: none;
      flex-direction: column;
      gap: 6px;
      padding: 8px;
      border: 1px solid rgba(124, 77, 255, 0.35);
      border-radius: 7px;
      background: rgba(124, 77, 255, 0.08);
    }

    .time-plan-draft-item {
      display: grid;
      grid-template-columns: 44px minmax(0, 1fr) auto;
      gap: 7px;
      align-items: baseline;
      font-size: 10px;
      line-height: 1.35;
    }

    .time-plan-project {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-top: 7px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }

    .time-plan-project:first-child {
      padding-top: 0;
      border-top: 0;
    }

    .time-plan-project-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .time-plan-confirmed {
      color: var(--vscode-testing-iconPassed, #4caf50);
      font-size: 9.5px;
    }

    .time-plan-draft-time,
    .time-plan-draft-owner {
      color: var(--text-muted);
    }

    .scheduled-task-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11px;
      font-weight: 800;
      color: var(--text-main);
    }

    .scheduled-task-head > span:first-child {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .scheduled-task-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .scheduled-task-target {
      color: var(--text-muted);
      font-size: 10.5px;
      line-height: 1.35;
      margin-top: -2px;
    }

    .scheduled-task-card {
      border: 1px solid rgba(255, 255, 255, 0.10);
      background: rgba(255, 255, 255, 0.035);
      border-radius: 7px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .scheduled-task-top {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 82px 86px auto auto;
      gap: 6px;
      align-items: center;
    }

    .scheduled-task-add {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 82px 86px;
      gap: 6px;
    }

    .scheduled-task-empty {
      color: var(--text-muted);
      font-size: 10px;
      line-height: 1.35;
      padding: 4px 0;
    }

    .scheduled-task-card-target {
      color: var(--text-muted);
      font-size: 10px;
      line-height: 1.35;
      margin-top: -2px;
    }

    .automation-scheduled-entry {
      border: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(255, 255, 255, 0.035);
      border-radius: 7px;
      padding: 6px 7px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: 8px;
    }

    .automation-scheduled-copy {
      color: var(--text-muted);
      font-size: 10.5px;
      line-height: 1.35;
      min-width: 0;
    }

    @media (max-width: 360px) {
      .focus-timer-overlay {
        left: 6px;
        right: 6px;
        padding: 10px;
      }

      .focus-timer-row {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .focus-timer-row label {
        grid-column: 1 / -1;
      }

      .focus-timer-row .settings-action-btn,
      .agent-time-planner-compose .settings-action-btn {
        width: 100%;
        justify-content: center;
      }

      .scheduled-task-add {
        grid-template-columns: minmax(0, 1fr);
      }

      .scheduled-task-top {
        grid-template-columns: minmax(0, 1fr) auto auto;
      }

      .scheduled-task-top [data-scheduled-title] {
        grid-column: 1 / -1;
      }

      .scheduled-task-top [data-scheduled-kind],
      .scheduled-task-top [data-scheduled-time] {
        grid-column: auto;
      }

      .time-plan-draft-item {
        grid-template-columns: 42px minmax(0, 1fr);
      }

      .time-plan-draft-owner {
        grid-column: 2;
      }
    }

    .enhancement-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 8px;
    }

    .enhancement-card {
      border: 1px solid var(--border-glass);
      background: rgba(255, 255, 255, 0.04);
      border-radius: 7px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .enhancement-card-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }

    .enhancement-title {
      color: var(--text-main);
      font-size: 11px;
      font-weight: 800;
    }

    .enhancement-desc {
      color: var(--text-muted);
      font-size: 8.5px;
      line-height: 1.35;
      margin-top: 2px;
    }

    .enhancement-status {
      flex: 0 0 auto;
      border: 1px solid rgba(56, 189, 248, 0.28);
      background: rgba(56, 189, 248, 0.10);
      color: #d7f3ff;
      border-radius: 999px;
      padding: 2px 6px;
      font-size: 8.5px;
      font-weight: 800;
      white-space: nowrap;
    }

    .enhancement-status.failed,
    .enhancement-status.unavailable {
      border-color: rgba(255, 23, 68, 0.32);
      background: rgba(255, 23, 68, 0.10);
      color: #ffd7df;
    }

    .enhancement-meta {
      color: var(--text-muted);
      font-size: 8.5px;
    }

    .enhancement-actions {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
    }

    .settings-lbl-title {
      font-size: 8.5px;
      text-transform: uppercase;
      font-weight: 700;
      color: var(--text-muted);
      letter-spacing: 0.2px;
    }

    .settings-input {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-glass);
      border-radius: 4px;
      padding: 5px 6px;
      color: var(--text-main);
      font-family: inherit;
      font-size: 11px;
      outline: none;
    }

    .settings-input:focus {
      border-color: #00e5ff;
    }

    .settings-textarea {
      min-height: 66px;
      resize: vertical;
      line-height: 1.4;
    }

    .dependency-panel {
      border: 1px solid var(--border-glass);
      border-radius: 6px;
      padding: 8px;
      background: rgba(255, 255, 255, 0.035);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .dependency-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 0;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
    }

    .dependency-row:first-child {
      border-top: 0;
      padding-top: 0;
    }

    .dependency-main {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .dependency-name {
      font-size: 10.5px;
      font-weight: 700;
      color: var(--text-main);
    }

    .dependency-message {
      font-size: 9px;
      color: var(--text-muted);
      overflow-wrap: anywhere;
    }

    .dependency-status {
      flex-shrink: 0;
      border-radius: 999px;
      padding: 3px 7px;
      font-size: 9px;
      font-weight: 800;
      border: 1px solid var(--border-glass);
      color: var(--text-muted);
    }

    .dependency-status.ready {
      border-color: rgba(0, 230, 118, 0.25);
      color: #00e676;
      background: rgba(0, 230, 118, 0.08);
    }

    .dependency-status.needs-action {
      border-color: rgba(255, 183, 77, 0.28);
      color: #ffcc80;
      background: rgba(255, 183, 77, 0.08);
    }

    .dependency-actions {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }

    .dependency-action-btn {
      border: 1px solid rgba(0, 229, 255, 0.24);
      border-radius: 5px;
      background: rgba(0, 229, 255, 0.08);
      color: #d8fbff;
      padding: 5px 7px;
      font-size: 10px;
      font-weight: 700;
      cursor: pointer;
    }

    .agent-readiness-panel {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-top: 6px;
    }

    .agent-readiness-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
      padding: 7px;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.03);
    }

    .agent-readiness-row.selected {
      border-color: rgba(0, 229, 255, 0.32);
      background: rgba(0, 229, 255, 0.07);
    }

    .agent-readiness-main {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .agent-readiness-title {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 10.5px;
      font-weight: 800;
      color: var(--text-main);
    }

    .agent-readiness-meta {
      font-size: 9px;
      color: var(--text-muted);
      overflow-wrap: anywhere;
      line-height: 1.35;
    }

    .agent-readiness-actions {
      display: flex;
      gap: 5px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }

    .agent-readiness-action {
      border: 1px solid rgba(0, 229, 255, 0.22);
      border-radius: 5px;
      background: rgba(0, 229, 255, 0.07);
      color: #d8fbff;
      padding: 4px 6px;
      font-size: 9px;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
    }

    .agent-readiness-action.secondary {
      border-color: rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.045);
      color: var(--text-muted);
    }

    .onboarding-agent-summary {
      margin-top: 10px;
    }

    .impact-panel {
      border: 1px solid var(--border-glass);
      border-radius: 6px;
      padding: 8px;
      background: rgba(255, 255, 255, 0.035);
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .impact-summary {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
    }

    .impact-metric {
      border: 1px solid rgba(255, 255, 255, 0.07);
      border-radius: 5px;
      padding: 6px;
      background: rgba(0, 0, 0, 0.12);
      min-width: 0;
    }

    .impact-metric-value {
      font-size: 15px;
      font-weight: 800;
      color: var(--text-main);
      line-height: 1.1;
    }

    .impact-metric-label {
      margin-top: 2px;
      font-size: 8.5px;
      color: var(--text-muted);
    }

    .agent-impact-list {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .impact-agent-row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      align-items: flex-start;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      padding-top: 6px;
    }

    .impact-agent-row:first-child {
      border-top: 0;
      padding-top: 0;
    }

    .impact-agent-main {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .impact-agent-name {
      font-size: 10.5px;
      font-weight: 800;
      color: var(--text-main);
    }

    .impact-agent-detail {
      font-size: 8.8px;
      color: var(--text-muted);
      overflow-wrap: anywhere;
    }

    .impact-status {
      flex-shrink: 0;
      border-radius: 999px;
      padding: 3px 7px;
      font-size: 8.8px;
      font-weight: 800;
      border: 1px solid var(--border-glass);
      color: var(--text-muted);
    }

    .impact-status.ready {
      border-color: rgba(0, 230, 118, 0.25);
      color: #00e676;
      background: rgba(0, 230, 118, 0.08);
    }

    .impact-status.unknown {
      border-color: rgba(255, 183, 77, 0.28);
      color: #ffcc80;
      background: rgba(255, 183, 77, 0.08);
    }

    .impact-status.missing {
      border-color: rgba(255, 82, 82, 0.24);
      color: #ff8a80;
      background: rgba(255, 82, 82, 0.08);
    }

    .project-switcher {
      display: flex;
      gap: 6px;
      margin-bottom: 12px;
    }

    .project-select {
      flex: 1;
      min-width: 0;
    }

    .solo-select {
      position: relative;
      min-width: 0;
      font-size: 11px;
    }

    .solo-select-trigger {
      width: 100%;
      min-height: 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-glass);
      border-radius: 5px;
      padding: 5px 7px;
      color: var(--text-main);
      font: inherit;
      cursor: pointer;
      text-align: left;
    }

    .solo-select-trigger-label {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .solo-select-caret {
      flex-shrink: 0;
      color: var(--text-muted);
      transition: transform 0.18s ease;
    }

    .solo-select.open .solo-select-caret {
      transform: rotate(180deg);
    }

    .solo-select.open .solo-select-trigger,
    .solo-select-trigger:focus {
      border-color: rgba(0, 229, 255, 0.7);
      box-shadow: 0 0 0 1px rgba(0, 229, 255, 0.18);
      outline: none;
    }

    .solo-select-menu {
      display: none;
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      right: 0;
      z-index: 80;
      padding: 4px;
      border: 1px solid rgba(0, 229, 255, 0.22);
      border-radius: 7px;
      background: #151a29;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.42);
      max-height: 190px;
      overflow-y: auto;
    }

    .solo-select.open .solo-select-menu {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .project-search-wrap {
      position: sticky;
      top: -4px;
      z-index: 1;
      padding: 4px 3px 6px;
      background: #151a29;
    }

    .project-search-input {
      width: 100%;
      box-sizing: border-box;
      border: 1px solid var(--border-glass);
      border-radius: 5px;
      padding: 6px 7px;
      background: rgba(255, 255, 255, 0.06);
      color: var(--text-main);
      font: inherit;
      outline: none;
    }

    .project-search-input:focus {
      border-color: rgba(0, 229, 255, 0.7);
      box-shadow: 0 0 0 1px rgba(0, 229, 255, 0.18);
    }

    .project-search-empty {
      display: none;
      padding: 8px 7px;
      color: var(--text-muted);
      text-align: center;
    }

    .solo-select-group-header {
      padding: 6px 7px;
      font-size: 10px;
      font-weight: 700;
      color: var(--text-muted);
      background: rgba(255, 255, 255, 0.03);
      border-bottom: 1px solid var(--border-glass);
      margin: 4px 0 2px;
      pointer-events: none;
    }

    .solo-select-option {
      border: none;
      border-radius: 5px;
      padding: 6px 7px;
      background: transparent;
      color: var(--text-main);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }

    .solo-select-option:hover,
    .solo-select-option[aria-selected="true"] {
      background: rgba(0, 229, 255, 0.12);
      color: #d8fbff;
    }

    .solo-select.is-disabled {
      opacity: 0.52;
    }

    .solo-select.is-disabled .solo-select-trigger {
      cursor: not-allowed;
    }

    .btn-project-add {
      width: 28px;
      border: 1px solid var(--border-glass);
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.06);
      color: var(--text-main);
      cursor: pointer;
      font-weight: 800;
    }

    .portfolio-panel {
      position: relative;
      z-index: 1;
      background: var(--bg-glass);
      backdrop-filter: blur(8px);
      border: 1px solid var(--border-glass);
      border-radius: 8px;
      padding: 10px;
      margin-bottom: 14px;
    }

    .global-focus-panel {
      position: relative;
      z-index: 1;
      border: 1px solid rgba(0, 229, 255, 0.18);
      border-radius: 8px;
      padding: 10px;
      margin-bottom: 10px;
      background: linear-gradient(145deg, rgba(0, 229, 255, 0.08), rgba(124, 77, 255, 0.07));
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.16);
    }

    .global-focus-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }

    .global-focus-title {
      font-size: 11px;
      font-weight: 800;
      color: #d8fbff;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .global-focus-path {
      font-size: 8.5px;
      color: var(--text-muted);
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .global-review-btn {
      flex-shrink: 0;
      border: 1px solid rgba(0, 229, 255, 0.22);
      border-radius: 6px;
      background: rgba(0, 229, 255, 0.08);
      color: #d8fbff;
      padding: 4px 7px;
      font-size: 9px;
      font-weight: 800;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .global-review-btn:hover {
      border-color: rgba(0, 229, 255, 0.42);
      background: rgba(0, 229, 255, 0.14);
    }

    .global-review-btn[disabled] {
      cursor: wait;
      opacity: 0.72;
    }

    .global-focus-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .global-focus-item {
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 6px;
      background: rgba(0, 0, 0, 0.13);
      padding: 7px;
      cursor: pointer;
    }

    .global-focus-item:hover {
      border-color: rgba(0, 229, 255, 0.28);
    }

    .global-focus-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      min-width: 0;
    }

    .global-focus-main {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .global-focus-name {
      font-size: 11px;
      font-weight: 800;
      color: var(--text-main);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .global-focus-action {
      font-size: 9.5px;
      color: var(--text-muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .global-focus-slot {
      flex-shrink: 0;
      min-width: 46px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(255, 255, 255, 0.045);
      color: #d8fbff;
      padding: 3px 7px;
      font-size: 9px;
      font-weight: 800;
      text-align: center;
    }

    .global-priority {
      flex-shrink: 0;
      border-radius: 999px;
      border: 1px solid rgba(255,255,255,0.1);
      padding: 3px 7px;
      font-size: 9px;
      font-weight: 900;
    }

    .global-priority.P0 {
      color: #ff8a9c;
      background: rgba(255, 23, 68, 0.12);
      border-color: rgba(255, 23, 68, 0.25);
    }

    .global-priority.P1 {
      color: #ffddad;
      background: rgba(255, 183, 77, 0.11);
      border-color: rgba(255, 183, 77, 0.24);
    }

    .global-priority.P2,
    .global-priority.P3 {
      color: #7dd3fc;
      background: rgba(56, 189, 248, 0.1);
      border-color: rgba(56, 189, 248, 0.22);
    }

    .global-priority.P99 {
      color: var(--text-muted);
      background: rgba(148, 163, 184, 0.08);
      border-color: rgba(148, 163, 184, 0.18);
    }

    .global-focus-foot {
      margin-top: 7px;
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }

    .global-focus-item.is-selected {
      border-color: rgba(0, 229, 255, 0.45);
      background: rgba(0, 229, 255, 0.05);
    }

    .global-focus-action-btn-wrap {
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
    }

    .global-focus-action-btn {
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 4px;
      padding: 3px 6px;
      font-size: 8.5px;
      font-weight: 800;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 3px;
      line-height: 1;
    }

    .global-focus-action-btn:hover {
      opacity: 0.9;
      transform: scale(1.02);
    }

    .global-focus-action-btn.urgent {
      background: #ff5252;
      border-color: #ff5252;
      color: #fff;
    }

    .global-focus-action-btn.running {
      background: #2979ff;
      border-color: #2979ff;
      color: #fff;
    }

    .global-focus-action-btn.primary {
      background: #7c4dff;
      border-color: #7c4dff;
      color: #fff;
    }

    .global-focus-action-btn.review {
      background: #00e5ff;
      border-color: #00e5ff;
      color: #000;
    }

    .global-focus-action-btn.focus {
      background: rgba(255, 255, 255, 0.12);
      border-color: rgba(255, 255, 255, 0.18);
      color: var(--text-main);
    }

    .global-focus-sub-todos {
      margin-top: 6px;
      border-top: 1px dashed rgba(255, 255, 255, 0.08);
      padding-top: 5px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .global-focus-sub-todo {
      padding: 4px 6px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.03);
      font-size: 9px;
      display: flex;
      flex-direction: column;
      gap: 1px;
      cursor: pointer;
    }

    .global-focus-sub-todo:hover {
      background: rgba(255, 255, 255, 0.07);
    }

    .global-focus-sub-todo .todo-title {
      font-weight: 800;
      color: #d8fbff;
    }

    .global-focus-sub-todo .todo-reason {
      color: var(--text-muted);
      font-size: 8.5px;
    }

    .global-focus-sub-todo.confirm {
      border-left: 2px solid #ffab40;
    }

    .daily-review-panel {
      margin-top: 8px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      padding-top: 8px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .daily-review-summary {
      font-size: 9.5px;
      line-height: 1.45;
      color: var(--text-muted);
    }

    .daily-review-list {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .daily-review-item {
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.035);
      padding: 6px;
      cursor: pointer;
    }

    .daily-review-item:hover {
      border-color: rgba(0, 229, 255, 0.25);
    }

    .daily-review-title {
      font-size: 10px;
      font-weight: 800;
      color: var(--text-main);
      overflow-wrap: anywhere;
    }

    .daily-review-reason {
      margin-top: 2px;
      font-size: 9px;
      line-height: 1.35;
      color: var(--text-muted);
      overflow-wrap: anywhere;
    }

    .global-chip {
      border-radius: 999px;
      border: 1px solid rgba(255,255,255,0.08);
      background: rgba(255,255,255,0.045);
      color: var(--text-muted);
      padding: 3px 7px;
      font-size: 9px;
      font-weight: 700;
    }

    .portfolio-compose-tool {
      min-height: 44px;
      width: 36px;
      flex-shrink: 0;
      border: 1px solid var(--border-glass);
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.05);
      color: var(--text-muted);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .portfolio-compose-tool:hover {
      border-color: rgba(124, 77, 255, 0.48);
      color: #d9ccff;
    }

    .sidebar-solo-attachments {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin: 8px 0 2px;
    }

    .sidebar-solo-file {
      max-width: 100%;
      display: inline-flex;
      gap: 5px;
      align-items: center;
      border: 1px solid rgba(124, 77, 255, 0.28);
      border-radius: 999px;
      background: rgba(124, 77, 255, 0.1);
      color: #dfd5ff;
      padding: 3px 7px;
      font-size: 10px;
    }

    .sidebar-solo-file-name {
      max-width: 150px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .sidebar-solo-file-remove {
      border: 0;
      background: none;
      color: var(--text-muted);
      cursor: pointer;
      padding: 0;
    }

    .portfolio-compose-input {
      flex: 1;
      min-height: 44px;
      max-height: 96px;
      resize: vertical;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid var(--border-glass);
      border-radius: 5px;
      padding: 7px;
      color: var(--text-main);
      font-family: inherit;
      font-size: 11px;
      line-height: 1.35;
      outline: none;
    }

    .portfolio-compose-input:focus {
      border-color: rgba(124, 77, 255, 0.65);
    }

    .portfolio-compose-send {
      border: none;
      border-radius: 5px;
      min-height: 44px;
      padding: 0 10px;
      background: linear-gradient(135deg, #7c4dff 0%, #00b0ff 100%);
      color: #fff;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      align-self: stretch;
    }

    .portfolio-mode-toggle {
      display: flex;
      gap: 4px;
      margin-bottom: 7px;
    }

    .portfolio-mode-btn {
      flex: 1;
      border: 1px solid var(--border-glass);
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.04);
      color: var(--text-muted);
      padding: 5px 7px;
      font-size: 10px;
      font-weight: 700;
      cursor: pointer;
    }

    .portfolio-mode-btn.active {
      background: rgba(0, 229, 255, 0.14);
      border-color: rgba(0, 229, 255, 0.35);
      color: #d8fbff;
    }

    .portfolio-mode-btn[data-project-conversation-mode="solo"].active {
      background: rgba(124, 77, 255, 0.2);
      border-color: rgba(124, 77, 255, 0.55);
      color: #dfd5ff;
    }

    .portfolio-mode-btn[data-project-conversation-mode="flow"].active {
      background: rgba(245, 158, 11, 0.2);
      border-color: rgba(245, 158, 11, 0.52);
      color: #fff2c2;
    }

    .sidebar-solo-history {
      margin-top: 10px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      padding-top: 8px;
    }

    .sidebar-solo-history-title {
      font-size: 10px;
      font-weight: 700;
      color: var(--text-muted);
      margin-bottom: 6px;
    }

    .sidebar-solo-empty {
      font-size: 10px;
      color: var(--text-muted);
    }

    .sidebar-conversation-latest-container {
      margin-top: 8px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
      max-width: 100%;
    }

    .sidebar-conversation-node-wrap {
      display: flex;
      flex-direction: column;
      position: relative;
      min-width: 0;
      max-width: 100%;
    }

    .sidebar-conversation-card {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      padding: 8px 10px;
      border: 1px solid var(--border-glass, rgba(255, 255, 255, 0.08));
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.02);
      cursor: pointer;
      transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
      user-select: none;
      gap: 8px;
      min-width: 0;
      max-width: 100%;
      box-sizing: border-box;
    }

    .sidebar-conversation-card:hover {
      background: rgba(255, 255, 255, 0.05);
      border-color: rgba(255, 255, 255, 0.18);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
      transform: translateY(-1px);
    }

    .sidebar-conversation-card.expanded {
      background: rgba(255, 255, 255, 0.04);
      border-color: rgba(255, 255, 255, 0.15);
      border-bottom-left-radius: 0;
      border-bottom-right-radius: 0;
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
    }

    /* 树圆点指示器 */
    .sidebar-conversation-bullet-col {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .tree-bullet {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      display: inline-block;
      border: 1.5px solid transparent;
      box-sizing: border-box;
    }

    .status-dot-completed {
      background: #10b981; /* 翡翠绿 */
      box-shadow: 0 0 6px rgba(16, 185, 129, 0.4);
    }

    .status-dot-failed {
      background: #f43f5e; /* 玫瑰红 */
      box-shadow: 0 0 6px rgba(244, 63, 94, 0.4);
    }

    .status-dot-running {
      background: #3b82f6; /* 皇家蓝 */
    }

    /* 运行中呼吸灯 */
    .status-dot-running-glow {
      animation: status-pulse 2s infinite ease-in-out;
    }

    @keyframes status-pulse {
      0% {
        transform: scale(0.9);
        box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.7);
      }
      50% {
        transform: scale(1.15);
        box-shadow: 0 0 8px 3px rgba(59, 130, 246, 0.3);
      }
      100% {
        transform: scale(0.9);
        box-shadow: 0 0 0 0 rgba(59, 130, 246, 0);
      }
    }

    /* 卡片主体 */
    .sidebar-conversation-body {
      flex: 1 1 130px;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .sidebar-conversation-header-row {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 9px;
      color: var(--text-muted, #94a3b8);
      min-width: 0;
      flex-wrap: wrap;
    }

    .sidebar-conversation-agent-tag {
      max-width: 100%;
      font-weight: 700;
      color: #38bdf8;
      background: rgba(56, 189, 248, 0.1);
      padding: 1px 4px;
      border-radius: 4px;
      text-transform: uppercase;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .sidebar-conversation-time-meta {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .sidebar-conversation-duration-meta {
      display: flex;
      align-items: center;
      gap: 2px;
      color: var(--text-muted);
    }

    .sidebar-conversation-duration-meta .codicon {
      font-size: 9px;
    }

    .sidebar-conversation-summary-row {
      font-size: 10px;
      font-weight: 500;
      color: var(--text-main, #f8fafc);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* 右侧列 */
    .sidebar-conversation-right-col {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: 0 1 auto;
      min-width: 0;
      margin-left: auto;
      flex-wrap: wrap;
      justify-content: flex-end;
    }

    /* 新状态徽章 */
    .status-badge-new {
      flex-shrink: 0;
      font-size: 9px;
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    .status-badge-new.completed {
      background: rgba(16, 185, 129, 0.12);
      color: #34d399;
    }

    .status-badge-new.failed {
      background: rgba(244, 63, 94, 0.12);
      color: #fb7185;
    }

    .status-badge-new.running {
      background: rgba(59, 130, 246, 0.12);
      color: #60a5fa;
    }

    /* 迷你快速动作按钮 */
    .sidebar-conversation-mini-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }

    .sidebar-conversation-mini-actions > span {
      display: inline-grid;
      place-items: center;
      width: 18px;
      height: 18px;
      line-height: 1;
      padding: 0;
      border-radius: 4px;
      cursor: pointer;
      color: var(--text-muted);
      transition: all 0.2s ease;
      background: rgba(255, 255, 255, 0.05);
    }

    .sidebar-conversation-mini-actions > span:hover {
      color: #ffffff;
      transform: scale(1.08);
    }

    .sidebar-conversation-mini-actions .mini-btn-continue:hover {
      background: rgba(16, 185, 129, 0.25);
      color: #34d399;
    }

    .sidebar-conversation-mini-actions .mini-btn-rollback:hover {
      background: rgba(245, 158, 11, 0.25);
      color: #fbbf24;
    }

    .sidebar-conversation-mini-actions .mini-btn-stop:hover {
      background: rgba(239, 68, 68, 0.25);
      color: #f87171;
    }

    .sidebar-conversation-mini-actions > span .codicon {
      width: 1em;
      height: 1em;
      font-size: 11px;
      display: inline-grid;
      place-items: center;
      line-height: 1;
      background: transparent;
      color: inherit;
      cursor: inherit;
    }

    .expand-arrow-icon {
      flex-shrink: 0;
      font-size: 11px;
      color: inherit;
      transition: transform 0.2s ease;
    }

    @media (max-width: 330px) {
      .sidebar-conversation-card {
        align-items: flex-start;
        gap: 7px;
      }

      .sidebar-conversation-body {
        flex-basis: calc(100% - 24px);
      }

      .sidebar-conversation-right-col {
        width: 100%;
        margin-left: 16px;
      }
    }

    /* 详情展开面板 */
    .sidebar-conversation-detail-panel {
      border: 1px solid var(--border-glass, rgba(255, 255, 255, 0.08));
      border-top: none;
      border-bottom-left-radius: 8px;
      border-bottom-right-radius: 8px;
      background: rgba(255, 255, 255, 0.015);
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
      max-width: 100%;
      box-sizing: border-box;
      overflow: hidden;
    }

    .detail-item-outcome {
      font-size: 10px;
      padding: 6px 8px;
      border-radius: 6px;
      line-height: 1.4;
    }

    .detail-item-outcome.completed {
      background: rgba(16, 185, 129, 0.06);
      border-left: 3px solid #10b981;
      color: #a7f3d0;
    }

    .detail-item-outcome.failed {
      background: rgba(244, 63, 94, 0.06);
      border-left: 3px solid #f43f5e;
      color: #fecdd3;
    }

    .detail-item-outcome.running {
      background: rgba(59, 130, 246, 0.06);
      border-left: 3px solid #3b82f6;
      color: #bfdbfe;
    }

    .detail-item-outcome strong {
      color: #ffffff;
      margin-right: 4px;
    }

    /* 代理结论引用块 */
    .detail-item-conclusion {
      display: flex;
      gap: 6px;
      background: rgba(255, 255, 255, 0.02);
      border-left: 2px solid rgba(255, 255, 255, 0.15);
      padding: 6px 8px;
      border-radius: 4px;
      min-width: 0;
      max-width: 100%;
      box-sizing: border-box;
    }

    .detail-item-conclusion .codicon-quote {
      font-size: 10px;
      color: #38bdf8;
      margin-top: 2px;
      flex-shrink: 0;
    }

    .conclusion-content {
      min-width: 0;
      max-width: 100%;
      font-size: 10px;
      line-height: 1.4;
      color: var(--text-muted);
    }

    .conclusion-content strong {
      color: #ffffff;
    }

    .conclusion-content p {
      margin: 2px 0 0 0;
      max-height: min(36vh, 260px);
      padding-right: 4px;
      overflow-x: hidden;
      overflow-y: auto;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      word-break: break-word;
      scrollbar-gutter: stable;
    }

    /* 详情中的大按钮 */
    .sidebar-conversation-large-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 4px;
    }

    .sidebar-conv-action-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 10px;
      padding: 4px 10px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 500;
      transition: all 0.2s ease;
      border: 1px solid transparent;
    }

    .sidebar-conv-action-btn.continue {
      background: rgba(16, 185, 129, 0.15);
      border-color: rgba(16, 185, 129, 0.4);
      color: #34d399;
    }

    .sidebar-conv-action-btn.continue:hover {
      background: rgba(16, 185, 129, 0.25);
      border-color: rgba(16, 185, 129, 0.6);
      box-shadow: 0 2px 8px rgba(16, 185, 129, 0.2);
    }

    .sidebar-conv-action-btn.rollback {
      background: rgba(245, 158, 11, 0.15);
      border-color: rgba(245, 158, 11, 0.4);
      color: #fbbf24;
    }

    .sidebar-conv-action-btn.rollback:hover {
      background: rgba(245, 158, 11, 0.25);
      border-color: rgba(245, 158, 11, 0.6);
      box-shadow: 0 2px 8px rgba(245, 158, 11, 0.2);
    }

    .sidebar-conv-action-btn.stop {
      background: rgba(239, 68, 68, 0.15);
      border-color: rgba(239, 68, 68, 0.4);
      color: #f87171;
    }

    .sidebar-conv-action-btn.stop:hover {
      background: rgba(239, 68, 68, 0.25);
      border-color: rgba(239, 68, 68, 0.6);
      box-shadow: 0 2px 8px rgba(239, 68, 68, 0.2);
    }

    /* 日志控制行 */
    .sidebar-conversation-logs-toggle-row {
      margin-top: 4px;
      display: flex;
    }

    .logs-toggle-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 9px;
      color: var(--text-muted);
      background: transparent;
      border: none;
      cursor: pointer;
      padding: 2px 0;
      transition: color 0.2s ease;
    }

    .logs-toggle-btn:hover {
      color: #ffffff;
    }

    .logs-toggle-btn .codicon {
      font-size: 11px;
    }

    /* 日志展示区域 */
    .sidebar-conversation-logs-container {
      margin-top: 6px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      max-width: 100%;
      box-sizing: border-box;
    }

    .log-block-title {
      font-size: 8px;
      font-weight: 700;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 2px;
    }

    .log-pre {
      margin: 0 0 6px 0;
      padding: 6px;
      border-radius: 6px;
      background: rgba(0, 0, 0, 0.25);
      border: 1px solid rgba(255, 255, 255, 0.05);
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      word-break: break-word;
      color: rgba(255, 255, 255, 0.75);
      font-size: 8.5px;
      font-family: var(--vscode-editor-font-family, monospace);
      box-sizing: border-box;
      max-width: 100%;
      max-height: 180px;
      overflow: auto;
    }

    /* 简单的渐入渐出动画 */
    .animate-fade-in {
      animation: fadeIn 0.22s cubic-bezier(0.4, 0, 0.2, 1) forwards;
    }

    .animate-slide-down {
      animation: slideDown 0.22s cubic-bezier(0.4, 0, 0.2, 1) forwards;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(-2px); }
      to { opacity: 1; transform: translateY(0); }
    }

    @keyframes slideDown {
      from { height: 0; opacity: 0; overflow: hidden; }
      to { height: auto; opacity: 1; }
    }

    /* Regression compatibility styles */
    .sidebar-conversation-footer {
      justify-content: flex-end;
    }
    .sidebar-conversation-detail {
      overflow-wrap: anywhere;
    }
    .sidebar-conversation-detail pre {
      max-width: 100%;
    }

    .portfolio-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }

    .portfolio-title {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-main);
    }

    .portfolio-filters {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 10px;
    }

    .portfolio-filter-btn {
      border: 1px solid var(--border-glass);
      border-radius: 999px;
      background: rgba(255,255,255,0.04);
      color: var(--text-muted);
      padding: 3px 8px;
      font-size: 10px;
      cursor: pointer;
    }

    .portfolio-filter-btn.active {
      background: rgba(0, 229, 255, 0.14);
      color: #d8fbff;
      border-color: rgba(0, 229, 255, 0.25);
    }

    .portfolio-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-bottom: 8px;
    }

    .empty-portfolio {
      color: var(--text-muted);
      font-size: 11px;
      text-align: center;
      padding: 10px 4px;
    }

    .onboarding-panel {
      border: 1px solid rgba(0, 229, 255, 0.18);
      border-radius: 8px;
      background: linear-gradient(135deg, rgba(0, 229, 255, 0.08), rgba(124, 77, 255, 0.08));
      padding: 12px;
      box-sizing: border-box;
    }

    .onboarding-kicker {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      color: #7dd3fc;
      font-size: 10px;
      font-weight: 800;
      margin-bottom: 7px;
    }

    .onboarding-title {
      color: var(--text-main);
      font-size: 14px;
      font-weight: 800;
      line-height: 1.25;
      margin-bottom: 6px;
    }

    .onboarding-copy {
      color: var(--text-muted);
      font-size: 11px;
      line-height: 1.45;
      margin-bottom: 10px;
    }

    .onboarding-steps {
      display: flex;
      flex-direction: column;
      gap: 7px;
      margin-bottom: 11px;
    }

    .onboarding-step {
      display: grid;
      grid-template-columns: 18px minmax(0, 1fr);
      gap: 7px;
      align-items: start;
      color: var(--text-main);
      font-size: 10.5px;
      line-height: 1.35;
    }

    .onboarding-step-index {
      width: 18px;
      height: 18px;
      border-radius: 999px;
      background: rgba(0, 229, 255, 0.12);
      border: 1px solid rgba(0, 229, 255, 0.24);
      color: #a5f3fc;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 800;
    }

    .onboarding-action {
      width: 100%;
      border: none;
      border-radius: 6px;
      padding: 8px 10px;
      background: linear-gradient(135deg, #7c4dff 0%, #00b0ff 100%);
      color: #fff;
      font-size: 11px;
      font-weight: 800;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }

    .portfolio-card {
      border: 1px solid var(--border-glass);
      border-radius: 6px;
      padding: 9px;
      background: rgba(255,255,255,0.03);
      cursor: pointer;
      content-visibility: auto;
      contain: layout paint style;
      contain-intrinsic-block-size: 180px;
    }

    .portfolio-card.is-selected {
      border-color: rgba(0, 229, 255, 0.28);
      background: rgba(0, 229, 255, 0.07);
    }

    .source-panel-header,
    .source-toolbar,
    .source-create-row,
    .source-branch-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .source-panel-header {
      gap: 10px;
    }

    .source-panel-header button:focus-visible,
    .source-toolbar button:focus-visible,
    .source-create-row button:focus-visible,
    .source-branch-row button:focus-visible,
    .source-toolbar input:focus-visible,
    .source-create-row input:focus-visible {
      outline: 2px solid var(--accent-cyan);
      outline-offset: 1px;
    }

    .source-panel-summary {
      min-width: 0;
      background: rgba(0, 176, 255, 0.15);
      color: #90caf9;
      border-color: rgba(0, 176, 255, 0.25);
    }

    .source-panel-body {
      margin-top: 8px;
      border-top: 1px solid rgba(255,255,255,0.07);
    }

    .source-panel-body[hidden],
    .source-create-row[hidden] {
      display: none;
    }

    .source-toolbar {
      padding-top: 8px;
    }

    .source-toolbar input,
    .source-create-row input {
      min-width: 0;
      flex: 1;
    }

    .source-toolbar button:disabled,
    .source-create-row button:disabled,
    .source-branch-row button:disabled {
      opacity: 0.55;
      cursor: default;
    }

    .source-status-line {
      min-height: 17px;
      padding: 6px 0 3px;
      color: var(--text-muted);
      font-size: 10px;
      line-height: 1.4;
    }

    .source-status-line.is-error {
      color: var(--danger);
    }

    .source-branch-list {
      display: grid;
      gap: 4px;
      max-height: 180px;
      overflow: auto;
    }

    .source-branch-row {
      justify-content: space-between;
      min-width: 0;
      padding: 5px 6px;
      border-radius: 5px;
      background: rgba(255,255,255,0.025);
    }

    .source-branch-name {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-family: var(--vscode-editor-font-family, monospace);
      font-size: 10.5px;
    }

    .source-branch-row.is-current .source-branch-name {
      color: var(--accent-cyan);
      font-weight: 700;
    }

    .source-create-row {
      margin-top: 6px;
    }

    .portfolio-card-head,
    .portfolio-card-meta,
    .portfolio-card-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .portfolio-card-controls {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .portfolio-refresh-btn {
      width: 22px;
      height: 22px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 5px;
      background: rgba(255,255,255,0.045);
      color: var(--text-muted);
      cursor: pointer;
      padding: 0;
    }

    .portfolio-refresh-btn:hover {
      color: var(--text-main);
      border-color: rgba(0, 229, 255, 0.3);
    }

    .portfolio-refresh-btn.is-pinned {
      color: #ffd166;
      border-color: rgba(255, 209, 102, 0.32);
      background: rgba(255, 209, 102, 0.08);
    }

    .portfolio-refresh-btn.is-refreshing .codicon {
      animation: solomap-spin 0.9s linear infinite;
    }

    @keyframes solomap-spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    .portfolio-card-meta {
      margin-top: 6px;
      font-size: 10px;
      color: var(--text-muted);
      flex-wrap: wrap;
    }

    .portfolio-project-name {
      font-size: 12px;
      font-weight: 700;
      color: var(--text-main);
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .portfolio-stage,
    .portfolio-updated,
    .portfolio-recommendation {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .portfolio-status {
      font-size: 10px;
      font-weight: 700;
    }

    .portfolio-global-row {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin-top: 7px;
    }

    .portfolio-progress {
      margin-top: 8px;
    }

    .portfolio-progress-track {
      height: 5px;
      border-radius: 999px;
      background: rgba(255,255,255,0.08);
      overflow: hidden;
    }

    .portfolio-progress-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #00e5ff, #7c4dff);
    }

    .portfolio-card-actions {
      margin-top: 8px;
    }

    .project-next-action-row {
      margin-top: 7px;
      cursor: default;
    }

    .project-next-action-main,
    .project-roadmap-revision-compose {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .project-next-action-main {
      min-width: 0;
    }

    .project-next-action-label {
      flex: 0 0 auto;
      color: var(--text-muted);
      font-size: 10px;
      font-weight: 700;
    }

    .project-next-action-copy {
      min-width: 0;
      flex: 1 1 auto;
      color: var(--text-main);
      font-size: 10px;
      line-height: 1.4;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .project-next-action-status {
      margin-top: 4px;
      color: var(--text-muted);
      font-size: 9px;
      line-height: 1.4;
    }

    .project-next-action-btn {
      min-height: 24px;
      border: 1px solid var(--border-glass);
      border-radius: 4px;
      padding: 4px 8px;
      background: rgba(255,255,255,0.04);
      color: var(--text-main);
      font: inherit;
      font-size: 10px;
      font-weight: 700;
      white-space: nowrap;
      cursor: pointer;
    }

    .project-next-action-btn:hover:not(:disabled) {
      color: var(--text-main);
      border-color: rgba(0, 229, 255, 0.42);
    }

    .project-next-action-btn:focus-visible {
      outline: 2px solid var(--vscode-focusBorder, #007fd4);
      outline-offset: 2px;
    }

    .project-next-action-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .project-roadmap-revision-compose {
      align-items: stretch;
      margin-top: 8px;
    }

    .project-roadmap-revision-input {
      min-width: 0;
      min-height: 44px;
      flex: 1 1 auto;
      resize: vertical;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 5px;
      padding: 7px 8px;
      background: rgba(0, 0, 0, 0.16);
      color: var(--text-main);
      font: inherit;
      font-size: 10px;
      line-height: 1.4;
    }

    .project-roadmap-revision-send {
      flex: 0 0 auto;
      min-width: 58px;
      border-color: rgba(0, 229, 255, 0.28);
      background: rgba(0, 176, 255, 0.1);
      color: #80d8ff;
    }

    .portfolio-action-btn {
      flex: 1;
      border: 1px solid var(--border-glass);
      border-radius: 5px;
      background: rgba(255,255,255,0.05);
      color: var(--text-main);
      font-size: 10px;
      font-weight: 700;
      padding: 5px 8px;
      cursor: pointer;
    }

    .portfolio-action-btn.primary {
      background: linear-gradient(135deg, #00e5ff 0%, #00b0ff 100%);
      color: #000;
      border-color: transparent;
    }

    .portfolio-compose {
      border: 1px solid rgba(124, 77, 255, 0.22);
      border-radius: 8px;
      padding: 9px;
      margin-top: 10px;
      background: linear-gradient(135deg, rgba(124, 77, 255, 0.07), rgba(0, 176, 255, 0.045));
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.035);
      cursor: default;
    }

    .portfolio-compose-row {
      display: flex;
      gap: 6px;
      align-items: stretch;
    }

    .portfolio-compose-input {
      flex: 1;
      min-width: 0;
      min-height: 44px;
      max-height: 96px;
      resize: vertical;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid var(--border-glass);
      border-radius: 5px;
      padding: 7px;
      color: var(--text-main);
      font-family: inherit;
      font-size: 11px;
      line-height: 1.35;
      outline: none;
    }

    .portfolio-compose-agent {
      min-width: 0;
    }

    .portfolio-compose-agent-row {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
      margin-bottom: 7px;
    }

    .portfolio-compose-step-row {
      display: grid;
      gap: 5px;
      margin-bottom: 8px;
      min-width: 0;
      font-size: 11px;
    }

    .portfolio-compose-step .solo-select-option {
      white-space: normal;
      overflow-wrap: anywhere;
      flex-shrink: 0;
    }

    .portfolio-compose-step.open-above .solo-select-menu {
      top: auto;
      bottom: calc(100% + 4px);
    }

    .portfolio-compose-model {
      min-width: 0;
    }

    .portfolio-compose-send {
      border: none;
      border-radius: 5px;
      min-height: 44px;
      background: linear-gradient(135deg, #7c4dff 0%, #00b0ff 100%);
      color: #fff;
      font-size: 11px;
      font-weight: 800;
      padding: 0 10px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
    }

    .portfolio-compose-send:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }

    .project-synced-tag {
      font-size: 8px;
      padding: 1px 4px;
      border-radius: 2.5px;
      background: rgba(102, 187, 106, 0.07);
      color: #a5d6a7;
      border: 1px solid rgba(102, 187, 106, 0.14);
      margin-left: 5px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 2px;
      vertical-align: middle;
      cursor: help;
      opacity: 0.82;
    }

    .project-synced-tag .codicon {
      font-size: 8px !important;
    }

    .feedback-rating-card {
      margin-top: 10px;
      padding: 10px;
      border: 1px solid rgba(255, 215, 0, 0.16);
      border-radius: 6px;
      background: linear-gradient(135deg, rgba(255, 215, 0, 0.03) 0%, rgba(255, 215, 0, 0.06) 100%);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .rating-card-title {
      font-size: 10.5px;
      font-weight: 800;
      color: #ffd54f;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .rating-star-icon {
      font-size: 11px;
      color: #ffd54f;
    }

    .rating-card-desc {
      font-size: 9px;
      color: var(--text-muted);
      line-height: 1.35;
    }

    .settings-action-btn.rating-btn {
      background: linear-gradient(135deg, #ffd54f 0%, #ffb300 100%);
      color: #000000;
      margin-top: 2px;
      font-weight: 800;
      font-size: 10px;
    }

    .settings-action-btn.rating-btn:hover {
      box-shadow: 0 0 8px rgba(255, 213, 79, 0.35);
    }

    .portfolio-issue-panel {
      margin-top: 9px;
      padding: 9px;
      border: 1px solid rgba(255, 183, 77, 0.2);
      border-radius: 6px;
      background: rgba(255, 183, 77, 0.055);
      cursor: default;
    }

    .portfolio-delivery-panel {
      margin-top: 10px;
      padding: 10px 12px;
      border: 1px solid rgba(0, 176, 255, 0.18);
      border-radius: 8px;
      background: linear-gradient(135deg, rgba(0, 176, 255, 0.04) 0%, rgba(0, 176, 255, 0.08) 100%);
      backdrop-filter: blur(10px);
      transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
      cursor: default;
      position: relative;
      overflow: hidden;
    }

    .portfolio-delivery-panel.is-failed {
      border-color: rgba(239, 83, 80, 0.25);
      background: linear-gradient(135deg, rgba(239, 83, 80, 0.05) 0%, rgba(239, 83, 80, 0.09) 100%);
    }

    .portfolio-delivery-panel.is-healthy {
      border-color: rgba(102, 187, 106, 0.25);
      background: linear-gradient(135deg, rgba(102, 187, 106, 0.05) 0%, rgba(102, 187, 106, 0.09) 100%);
    }

    .portfolio-delivery-panel:hover {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      transform: translateY(-1px);
    }

    .delivery-collapsed-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      width: 100%;
    }

    .delivery-header-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }

    .delivery-title-wrapper {
      display: flex;
      align-items: center;
      gap: 6px;
      font-weight: 700;
      color: var(--vscode-foreground, #cccccc);
    }

    .delivery-rocket-icon {
      font-size: 14px;
      color: #64b5f6;
    }

    .is-failed .delivery-rocket-icon {
      color: #ef5350;
    }

    .is-healthy .delivery-rocket-icon {
      color: #66bb6a;
    }

    .delivery-panel-title {
      font-size: 11px;
      letter-spacing: 0.5px;
      font-weight: 800;
    }

    .delivery-status-badge {
      font-size: 9.5px;
      padding: 2.5px 8px;
      border-radius: 999px;
      font-weight: 700;
      white-space: nowrap;
      max-width: 160px;
      overflow: hidden;
      margin-left: auto;
      text-overflow: ellipsis;
      border: 1px solid transparent;
    }

    .delivery-status-badge.status-failed {
      background: rgba(239, 83, 80, 0.15);
      color: #ff8a80;
      border-color: rgba(239, 83, 80, 0.25);
    }

    .delivery-status-badge.status-healthy {
      background: rgba(102, 187, 106, 0.15);
      color: #b9f6ca;
      border-color: rgba(102, 187, 106, 0.25);
    }

    .delivery-toggle-btn {
      background: transparent;
      border: none;
      color: var(--text-muted, #888888);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 20px;
      border-radius: 4px;
      transition: all 0.2s ease;
      padding: 0;
    }

    .delivery-toggle-btn:hover {
      background: rgba(255, 255, 255, 0.08);
      color: var(--text-main, #ffffff);
      transform: scale(1.05);
    }

    .delivery-toggle-btn:active {
      transform: scale(0.95);
    }

    .delivery-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 10px;
    }

    .delivery-card {
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 6px;
      padding: 8px 10px;
      background: rgba(0, 0, 0, 0.15);
      display: flex;
      flex-direction: column;
      gap: 4px;
      transition: border-color 0.2s ease;
    }

    .delivery-card:hover {
      border-color: rgba(255, 255, 255, 0.12);
    }

    .delivery-card-title {
      font-size: 8.5px;
      color: var(--text-muted, #888888);
      text-transform: uppercase;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .delivery-card-title .codicon {
      font-size: 10px;
    }

    .delivery-card-value {
      font-size: 11px;
      font-weight: 800;
      color: var(--text-main, #ffffff);
    }

    .failed-count-highlight {
      color: #ff8a80;
    }

    .healthy-highlight {
      color: #b9f6ca;
    }

    .release-version-highlight {
      color: #80d8ff;
    }

    .no-release-highlight {
      color: var(--text-muted, #888888);
    }

    .delivery-meta-info {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 8.5px;
      color: var(--text-muted, #888888);
      margin-bottom: 10px;
      padding: 0 2px;
    }

    .delivery-repo-text {
      max-width: 60%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      gap: 3px;
    }

    .delivery-repo-text .codicon {
      font-size: 9.5px;
    }

    .delivery-runs-section {
      border-top: 1px solid rgba(255, 255, 255, 0.05);
      padding-top: 8px;
      margin-bottom: 10px;
    }

    .delivery-section-title {
      font-size: 9px;
      font-weight: 700;
      color: var(--text-muted, #888888);
      margin-bottom: 6px;
    }

    .delivery-section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 6px;
    }

    .delivery-section-head .delivery-section-title {
      margin-bottom: 0;
    }

    .security-audit-link {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.06);
      color: var(--text-main);
      padding: 4px 7px;
      font-size: 9px;
      font-weight: 700;
      cursor: pointer;
    }

    .security-audit-link:hover {
      border-color: rgba(124, 77, 255, 0.5);
      background: rgba(124, 77, 255, 0.14);
    }

    .delivery-toast-message {
      font-size: 9.5px;
      background: rgba(0, 176, 255, 0.1);
      border: 1px solid rgba(0, 176, 255, 0.2);
      border-radius: 4px;
      color: #80d8ff;
      padding: 6px 8px;
      margin-bottom: 10px;
      animation: fadeIn 0.3s ease;
    }

    .delivery-footer-actions {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-top: 8px;
    }

    .delivery-action-btn {
      flex: 1;
      min-width: fit-content;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      font-size: 9.5px;
      font-weight: 700;
      padding: 5px 8px;
      border-radius: 4px;
      cursor: pointer;
      transition: all 0.2s ease;
      font-family: inherit;
    }

    .delivery-action-btn .codicon {
      font-size: 11px;
    }

    .delivery-action-btn.secondary-btn {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: var(--text-main, #ffffff);
    }

    .delivery-action-btn.secondary-btn:hover:not(:disabled) {
      background: rgba(255, 255, 255, 0.08);
      border-color: rgba(255, 255, 255, 0.2);
    }

    .delivery-action-btn.secondary-btn:active:not(:disabled) {
      transform: scale(0.97);
    }

    .delivery-action-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .delivery-action-btn.primary-btn {
      background: linear-gradient(135deg, #e53935 0%, #d32f2f 100%);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #ffffff;
      font-weight: 800;
      box-shadow: 0 2px 6px rgba(229, 57, 53, 0.2);
    }

    .delivery-action-btn.primary-btn:hover {
      background: linear-gradient(135deg, #ef5350 0%, #e53935 100%);
      box-shadow: 0 4px 10px rgba(229, 57, 53, 0.4);
      transform: translateY(-0.5px);
    }

    .delivery-action-btn.primary-btn:active {
      transform: translateY(0.5px) scale(0.97);
    }

    .pulse-glow {
      animation: pulseGlow 2s infinite;
    }

    @keyframes pulseGlow {
      0% {
        box-shadow: 0 0 0 0 rgba(229, 57, 53, 0.4);
      }
      70% {
        box-shadow: 0 0 0 4px rgba(229, 57, 53, 0);
      }
      100% {
        box-shadow: 0 0 0 0 rgba(229, 57, 53, 0);
      }
    }

    @keyframes spin {
      100% {
        transform: rotate(360deg);
      }
    }

    .loading-spin {
      animation: spin 1s linear infinite;
    }

    .portfolio-issue-head,
    .portfolio-issue-metrics,
    .portfolio-issue-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .portfolio-issue-actions {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }

    .portfolio-issue-create {
      border: 1px solid rgba(255, 183, 77, 0.32);
      border-radius: 5px;
      background: rgba(255, 183, 77, 0.1);
      color: #ffddad;
      padding: 4px 7px;
      font-size: 10px;
      font-weight: 800;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .portfolio-issue-title {
      font-size: 10.5px;
      font-weight: 800;
      color: #ffcc80;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .portfolio-issue-repo {
      font-size: 9px;
      color: var(--text-muted);
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .portfolio-issue-metrics {
      justify-content: flex-start;
      flex-wrap: wrap;
      margin-top: 7px;
    }

    .portfolio-issue-pill {
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.045);
      color: var(--text-main);
      padding: 3px 7px;
      font-size: 9.5px;
      font-weight: 700;
      white-space: nowrap;
    }

    .portfolio-issue-tag-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 5px;
      margin-top: 8px;
    }

    .portfolio-issue-tag {
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 5px;
      padding: 6px;
      background: rgba(0, 0, 0, 0.12);
      color: var(--text-main);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 10px;
      font-weight: 700;
    }

    .portfolio-issue-list {
      display: flex;
      flex-direction: column;
      gap: 5px;
      margin-top: 8px;
    }

    .portfolio-delivery-list {
      display: flex;
      flex-direction: column;
      gap: 5px;
      margin-top: 8px;
    }

    .portfolio-delivery-list.security-risk-list {
      max-height: 220px;
      overflow-y: auto;
      padding-right: 3px;
      scrollbar-gutter: stable;
    }

    .portfolio-issue-row {
      width: 100%;
      border: 1px solid rgba(255, 255, 255, 0.07);
      border-radius: 5px;
      background: rgba(0, 0, 0, 0.14);
      color: var(--text-main);
      padding: 6px;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }

    .portfolio-issue-row:hover {
      border-color: rgba(255, 183, 77, 0.32);
    }

    .portfolio-delivery-row {
      width: 100%;
      border: 1px solid rgba(255, 255, 255, 0.07);
      border-radius: 5px;
      background: rgba(0, 0, 0, 0.14);
      color: var(--text-main);
      padding: 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .portfolio-delivery-summary {
      flex: 1;
      min-width: 0;
      font-size: 10px;
      color: var(--text-main);
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .portfolio-issue-main {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .portfolio-issue-name {
      font-size: 10px;
      font-weight: 700;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .portfolio-issue-sub {
      font-size: 9px;
      color: var(--text-muted);
    }

    .portfolio-issue-empty {
      margin-top: 7px;
      font-size: 10px;
      color: var(--text-muted);
    }

    .portfolio-issue-form,
    .portfolio-issue-detail {
      margin-top: 8px;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 6px;
      background: rgba(0, 0, 0, 0.12);
      padding: 8px;
    }

    .portfolio-quick-issue-input {
      border: 1px solid var(--border-glass);
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.055);
      color: var(--text-main);
      font: inherit;
      font-size: 10px;
      padding: 4px 6px;
      width: 120px;
      outline: none;
      transition: border-color 0.2s, background 0.2s;
    }
    .portfolio-quick-issue-input:focus {
      border-color: rgba(255, 183, 77, 0.5);
      background: rgba(255, 255, 255, 0.08);
    }

    .portfolio-issue-input,
    .portfolio-issue-textarea {
      width: 100%;
      box-sizing: border-box;
      border: 1px solid var(--border-glass);
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.055);
      color: var(--text-main);
      font: inherit;
      font-size: 10.5px;
      padding: 6px;
      outline: none;
    }

    .portfolio-issue-textarea {
      min-height: 58px;
      margin-top: 6px;
      resize: vertical;
    }

    .portfolio-issue-form-row,
    .portfolio-issue-detail-actions {
      display: flex;
      gap: 6px;
      margin-top: 6px;
    }

    .portfolio-issue-form-row .solo-select {
      flex: 1;
    }

    .portfolio-issue-action {
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.06);
      color: var(--text-main);
      padding: 5px 7px;
      font-size: 10px;
      font-weight: 700;
      cursor: pointer;
    }

    .portfolio-issue-action.primary {
      background: rgba(255, 183, 77, 0.16);
      border-color: rgba(255, 183, 77, 0.35);
      color: #ffddad;
    }

    .portfolio-issue-action.danger {
      background: rgba(255, 23, 68, 0.1);
      border-color: rgba(255, 23, 68, 0.26);
      color: #ff8a9c;
    }

    .portfolio-issue-comment {
      margin-top: 6px;
      padding-top: 6px;
      border-top: 1px solid rgba(255, 255, 255, 0.07);
      font-size: 10px;
      color: var(--text-muted);
      line-height: 1.4;
      overflow-wrap: anywhere;
    }

    .portfolio-issue-comment strong {
      color: var(--text-main);
    }

    .portfolio-action-zone {
      margin-top: 4px;
      padding-top: 0;
    }

    .settings-actions {
      display: flex;
      gap: 6px;
      margin-top: 10px;
    }

    .settings-action-btn {
      flex: 1;
      padding: 6px;
      font-size: 10.5px;
      font-weight: 700;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      transition: all 0.2s;
    }

    .settings-action-btn.test-btn {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid var(--border-glass);
      color: var(--text-main);
    }

    .settings-action-btn.test-btn:hover {
      background: rgba(255, 255, 255, 0.12);
    }

    .settings-action-btn.save-btn {
      background: linear-gradient(135deg, #00e5ff 0%, #00b0ff 100%);
      color: #000;
    }

    .settings-action-btn.save-btn:hover {
      box-shadow: 0 0 8px rgba(0, 229, 255, 0.3);
    }

    .cli-badge {
      margin-top: 8px;
      font-size: 9.5px;
      padding: 4px 6px;
      border-radius: 4px;
      font-weight: 600;
      text-align: center;
      line-height: 1.2;
    }

    .cli-badge.success {
      background: rgba(0, 230, 118, 0.1);
      color: #00e676;
      border: 1px solid rgba(0, 230, 118, 0.15);
    }

    .cli-badge.error {
      background: rgba(255, 23, 68, 0.1);
      color: #ff1744;
      border: 1px solid rgba(255, 23, 68, 0.15);
    }

    /* Progress Widget */
    .progress-widget {
      background: var(--bg-glass);
      backdrop-filter: blur(8px);
      border: 1px solid var(--border-glass);
      border-radius: 8px;
      padding: 10px;
      margin-bottom: 14px;
    }

    .progress-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: var(--text-muted);
      font-weight: 600;
    }

    .progress-bar-bg {
      background: rgba(255, 255, 255, 0.08);
      height: 6px;
      border-radius: 3px;
      overflow: hidden;
      margin-top: 6px;
    }

    .progress-bar-fill {
      background: linear-gradient(90deg, #00e5ff, #7c4dff);
      height: 100%;
      width: 0%;
      border-radius: 3px;
      transition: width 0.6s cubic-bezier(0.16, 1, 0.3, 1);
    }

    /* AI Input Box */
    .ai-generator {
      margin-bottom: 16px;
    }

    .ai-input-group {
      display: flex;
      gap: 6px;
    }

    .ai-input {
      flex: 1;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-glass);
      border-radius: 4px;
      padding: 6px 8px;
      color: var(--text-main);
      font-family: inherit;
      font-size: 11px;
      outline: none;
      transition: all 0.3s ease;
    }

    .ai-input:focus {
      border-color: #00e5ff;
      box-shadow: 0 0 8px rgba(0, 229, 255, 0.2);
    }

    .ai-btn {
      background: linear-gradient(135deg, #00e5ff 0%, #00b0ff 100%);
      color: #000;
      font-weight: 600;
      border: none;
      border-radius: 4px;
      padding: 6px 10px;
      cursor: pointer;
      font-family: inherit;
      font-size: 11px;
      transition: all 0.2s ease;
    }

    .ai-btn:hover {
      box-shadow: 0 0 10px rgba(0, 229, 255, 0.4);
      transform: translateY(-0.5px);
    }

    /* Compact Node List */
    .node-list-container {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 60px;
    }

    .node-card {
      background: var(--bg-glass);
      border: 1px solid var(--border-glass);
      border-radius: 6px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      transition: all 0.3s ease;
      cursor: pointer;
    }

    .node-card:hover {
      border-color: rgba(255, 255, 255, 0.15);
      background: rgba(22, 28, 45, 0.7);
    }

    /* Status Indicators */
    .node-card.status-Pending { border-left: 3px solid #64748b; }
    .node-card.status-Running { border-left: 3px solid #00e5ff; animation: pulse-border 1.5s infinite; }
    .node-card.status-In-Progress { border-left: 3px solid #facc15; }
    .node-card.status-Completed { border-left: 3px solid #00e676; }
    .node-card.status-Failed { border-left: 3px solid #ff1744; }

    @keyframes pulse-border {
      0% { box-shadow: 0 0 0 0 rgba(0, 229, 255, 0.25); }
      70% { box-shadow: 0 0 0 6px rgba(0, 229, 255, 0); }
      100% { box-shadow: 0 0 0 0 rgba(0, 229, 255, 0); }
    }

    .node-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .node-title {
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
      text-overflow: ellipsis;
      overflow: hidden;
    }

    .node-badge {
      font-size: 9px;
      font-weight: 700;
      padding: 2px 5px;
      border-radius: 3px;
      background: rgba(255,255,255,0.04);
      border: 1px solid var(--border-glass);
    }

    .stage-Business-Planning { color: #818cf8; }
    .stage-Brand---Setup { color: #f472b6; }
    .stage-Product---MVP { color: #38bdf8; }
    .stage-Marketing---Growth { color: #34d399; }

    .node-action-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 2px;
    }

    .status-lbl {
      font-size: 10px;
      font-weight: 600;
    }

    .status-lbl.Pending { color: #94a3b8; }
    .status-lbl.Running { color: #00e5ff; }
    .status-lbl.In-Progress { color: #facc15; }
    .status-lbl.Completed { color: #00e676; }
    .status-lbl.Failed { color: #ff1744; }

    .btn-run-small {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-glass);
      color: var(--text-main);
      padding: 3px 6px;
      font-size: 10px;
      font-weight: 600;
      border-radius: 4px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 3px;
      transition: all 0.2s ease;
    }

    .btn-run-small:hover {
      background: #00e5ff;
      color: #000;
      border-color: #00e5ff;
    }

    .node-card.status-Running .btn-run-small {
      pointer-events: none;
      opacity: 0.4;
    }

    /* Fixed Premium Footer Button */
    .sidebar-footer {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 10px 12px;
      background: linear-gradient(to top, rgba(15,17,26,0.95), rgba(15,17,26,0.8));
      backdrop-filter: blur(8px);
      border-top: 1px solid var(--border-glass);
      z-index: 100;
    }

    .btn-large {
      background: linear-gradient(135deg, #7c4dff 0%, #00b0ff 100%);
      color: #fff;
      font-weight: 700;
      border: none;
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 11px;
      cursor: pointer;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      box-shadow: 0 4px 12px rgba(124, 77, 255, 0.35);
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .btn-large:hover {
      box-shadow: 0 6px 16px rgba(0, 229, 255, 0.5);
      transform: translateY(-0.5px);
    }
  </style>
</head>
<body>
  <div class="header-container">
    <h2 class="brand-title"><img class="brand-wordmark" src="${wordmarkUri}" width="120" height="31" alt="SoloMap"></h2>
    <div class="header-actions">
      <button class="btn-gear btn-focus-timer" id="btn-toggle-focus-timer" title="Focus Timer"><span class="codicon codicon-clock"></span></button>
      <button class="btn-gear btn-collaboration" id="btn-toggle-collaboration" title="Quick co-create" aria-label="Quick co-create"><span class="codicon codicon-live-share"></span><span class="collaboration-badge" aria-hidden="true"></span></button>
      <button class="btn-gear" id="btn-toggle-intelligence" title="智能内核" aria-label="智能内核"><span class="codicon codicon-sparkle"></span></button>
      <button class="btn-gear" id="btn-toggle-settings" title="SoloMap Settings"><span class="codicon codicon-settings-gear"></span></button>
    </div>
  </div>

  <div class="project-switcher">
    <div class="solo-select project-select" id="project-select" data-solo-select data-value="">
      <button type="button" class="solo-select-trigger" data-solo-trigger aria-haspopup="listbox" aria-expanded="false">
        <span class="solo-select-trigger-label" data-solo-label></span>
        <span class="codicon codicon-chevron-down solo-select-caret"></span>
      </button>
      <div class="solo-select-menu" data-solo-menu role="listbox"></div>
    </div>
    <button class="btn-project-add" id="btn-add-project" title="Add project folder"><span class="codicon codicon-add"></span></button>
  </div>

  <div class="global-focus-panel" id="global-focus-panel"></div>

  <div class="collaboration-overlay" id="collaboration-panel">
    <div class="settings-header">
      <h3><span class="codicon codicon-live-share"></span> <span id="collaboration-title">Quick co-create</span></h3>
      <button class="btn-close-settings" id="btn-close-collaboration" aria-label="Close quick co-create"><span class="codicon codicon-close"></span></button>
    </div>
    <div class="collaboration-content" id="collaboration-content"></div>
  </div>

  <div class="focus-timer-overlay" id="focus-timer-panel">
    <div class="settings-header">
      <h3><span class="codicon codicon-clock"></span> <span id="focus-timer-title">Focus Timer</span></h3>
      <button class="btn-close-settings" id="btn-close-focus-timer" aria-label="Close time plan"><span class="codicon codicon-close"></span></button>
    </div>
    <div class="focus-timer-card">
      <section class="time-section-card" aria-labelledby="focus-section-title">
        <div class="time-section-title"><span class="codicon codicon-target"></span><span id="focus-section-title">Focus</span></div>
        <div class="focus-timer-status">
          <span class="focus-timer-countdown" id="focus-timer-countdown">--:--</span>
          <span class="focus-timer-state" id="focus-timer-state">Not started</span>
        </div>
        <div class="focus-timer-row">
          <label class="settings-lbl-title">
            <span id="label-focus-timer-minutes">Focus minutes</span>
            <input type="number" class="settings-input" id="focus-timer-minutes" min="1" max="240" value="25">
          </label>
          <button class="settings-action-btn save-btn" id="btn-start-focus-timer"><span class="codicon codicon-play"></span><span id="text-start-focus-timer">Start</span></button>
          <button class="settings-action-btn test-btn" id="btn-stop-focus-timer"><span class="codicon codicon-debug-stop"></span><span id="text-stop-focus-timer">Stop</span></button>
        </div>
      </section>
      <section class="time-section-card scheduled-task-panel" aria-labelledby="scheduled-tasks-title">
        <div class="scheduled-task-head">
          <span><span class="codicon codicon-calendar"></span><span id="scheduled-tasks-title">Scheduled tasks</span></span>
          <span class="automation-summary-line" id="scheduled-tasks-next"></span>
        </div>
        <div class="scheduled-task-target" id="scheduled-tasks-target"></div>
        <div class="scheduled-task-list" id="scheduled-tasks-list"></div>
        <div class="scheduled-task-add">
          <input type="text" class="settings-input" id="scheduled-task-title-input" placeholder="Name">
          <button type="button" class="settings-action-btn test-btn" id="scheduled-task-kind-input" data-value="daily" aria-label="Repeat">Daily</button>
          <input type="time" class="settings-input" id="scheduled-task-time-input" value="09:00">
        </div>
        <input type="date" class="settings-input" id="scheduled-task-date-input" style="display:none">
        <textarea class="settings-input settings-textarea" id="scheduled-task-prompt-input" rows="2" placeholder="Prompt to send at this time..."></textarea>
        <button class="settings-action-btn save-btn" id="btn-add-scheduled-task"><span class="codicon codicon-add"></span><span id="text-add-scheduled-task">Add scheduled task</span></button>
      </section>
      <section class="time-section-card agent-time-planner" aria-labelledby="agent-time-planner-title">
        <div class="time-section-title"><span class="codicon codicon-sparkle"></span><span id="agent-time-planner-title">Let Agent arrange it</span></div>
        <div class="time-plan-draft" id="time-plan-draft"></div>
        <div class="agent-time-planner-compose">
          <input type="text" class="settings-input" id="agent-time-planner-input" aria-labelledby="agent-time-planner-title" placeholder="For example: finish the login fix before 5 PM">
          <button class="settings-action-btn save-btn" id="btn-agent-time-planner"><span class="codicon codicon-sparkle"></span><span id="text-agent-time-planner">Let Agent arrange it</span></button>
        </div>
        <div class="agent-time-planner-help" id="agent-time-planner-help">Agent will propose a plan for your confirmation first.</div>
      </section>
    </div>
  </div>

  <div class="intelligence-overlay" id="intelligence-panel">
    <div class="settings-header">
      <h3><span class="codicon codicon-sparkle"></span> <span id="intelligence-title">智能内核</span></h3>
      <div class="header-actions">
        <button class="btn-gear" id="btn-intelligence-back" type="button" aria-label="最近对话" style="display:none;"><span class="codicon codicon-arrow-left"></span></button>
        <button class="btn-gear" id="btn-intelligence-new" type="button" aria-label="新对话"><span class="codicon codicon-add"></span></button>
        <button class="btn-close-settings" id="btn-close-intelligence" type="button" aria-label="关闭智能内核"><span class="codicon codicon-close"></span></button>
      </div>
    </div>
    <div class="intelligence-home" id="intelligence-home">
      <div class="intelligence-kicker" id="intelligence-kicker">和 SoloMap 聊聊</div>
      <div class="intelligence-intro" id="intelligence-intro">下一步，想好了吗？</div>
      <p class="intelligence-description" id="intelligence-description">说出你正在犹豫的事，先一起想清楚，再回到项目里动手。</p>
      <button class="intelligence-prompt" type="button" data-intelligence-prompt="priority" id="intelligence-prompt-priority">帮我判断现在最该推进哪件事</button>
      <button class="intelligence-prompt" type="button" data-intelligence-prompt="idea" id="intelligence-prompt-idea">这个想法值得现在做吗？</button>
      <button class="intelligence-prompt" type="button" data-intelligence-prompt="blocker" id="intelligence-prompt-blocker">帮我梳理一下当前的阻碍</button>
      <div class="intelligence-recent-title" id="intelligence-recent-title">最近对话</div>
      <div id="intelligence-recent"></div>
    </div>
    <div class="intelligence-thread" id="intelligence-thread" style="display:none;"></div>
    <div class="intelligence-composer">
      <div class="intelligence-composer-row">
        <textarea class="settings-input settings-textarea" id="intelligence-input" rows="2" aria-label="向智能内核提问" placeholder="说说你现在想解决什么…"></textarea>
        <button class="intelligence-send" id="intelligence-send" type="button" aria-label="发送" disabled><span class="codicon codicon-arrow-up"></span></button>
      </div>
      <div class="intelligence-error" id="intelligence-error" role="alert" style="display:none;"></div>
    </div>
  </div>

  <div class="portfolio-panel">
    <div class="portfolio-header">
      <div class="portfolio-title" id="portfolio-title">项目总览</div>
    </div>
    <div class="portfolio-filters" id="portfolio-filters"></div>
    <div class="portfolio-list" id="portfolio-list"></div>
  </div>

  <!-- Settings Panel Overlay -->
  <div class="settings-overlay" id="settings-panel">
    <div class="settings-header">
      <h3><span class="codicon codicon-settings-gear"></span> <span id="settings-title">SoloMap Settings</span></h3>
      <button class="btn-close-settings" id="btn-close-settings"><span class="codicon codicon-close"></span></button>
    </div>

    <div class="settings-card">
      <div class="settings-card-title"><span class="codicon codicon-globe"></span><span id="settings-section-basic">Basics</span></div>
    <div class="settings-field">
      <label class="settings-lbl-title" id="label-language">Language</label>
      <div class="solo-select settings-select" id="setting-language" data-solo-select data-value="zh">
        <button type="button" class="solo-select-trigger" data-solo-trigger aria-haspopup="listbox" aria-expanded="false">
          <span class="solo-select-trigger-label" data-solo-label>中文</span>
          <span class="codicon codicon-chevron-down solo-select-caret"></span>
        </button>
        <div class="solo-select-menu" data-solo-menu role="listbox">
          <button type="button" class="solo-select-option" data-solo-option-value="zh" aria-selected="true">中文</button>
          <button type="button" class="solo-select-option" data-solo-option-value="en" aria-selected="false">English</button>
        </div>
      </div>
    </div>
    </div>

    <div class="settings-card">
      <div class="settings-card-title"><span class="codicon codicon-account"></span><span id="settings-section-account">SoloMap 账号</span></div>
      <div class="settings-field">
        <div class="dependency-panel" id="pro-account-panel"></div>
        <div style="display:grid; grid-template-columns: 1fr; gap: 6px; margin-top: 8px;">
          <button class="settings-action-btn save-btn" id="btn-open-pro-authorization"><span class="codicon codicon-sign-in"></span><span id="text-open-pro-authorization">登录 SoloMap</span></button>
          <button class="settings-action-btn test-btn" id="btn-account-logout" style="display:none;"><span class="codicon codicon-sign-out"></span><span id="text-account-logout">退出登录</span></button>
        </div>
      </div>
    </div>

    <div class="settings-card">
      <div class="settings-card-title"><span class="codicon codicon-robot"></span><span id="settings-section-agent">Agent Collaboration</span></div>
    <div class="settings-field">
      <label class="settings-lbl-title" id="label-cli-path">CLI Command or Path</label>
      <div class="settings-cli-select-wrap">
        <div class="solo-select settings-select" id="setting-cli-select" data-solo-select data-value="agy">
          <button type="button" class="solo-select-trigger" data-solo-trigger aria-haspopup="listbox" aria-expanded="false">
            <span class="solo-select-trigger-label" data-solo-label>agy</span>
            <span class="codicon codicon-chevron-down solo-select-caret"></span>
          </button>
          <div class="solo-select-menu" data-solo-menu role="listbox">
            <button type="button" class="solo-select-option" data-solo-option-value="agy" aria-selected="true">agy</button>
            <button type="button" class="solo-select-option" data-solo-option-value="codex" aria-selected="false">codex</button>
            <button type="button" class="solo-select-option" data-solo-option-value="cursor" aria-selected="false">cursor</button>
            <button type="button" class="solo-select-option" data-solo-option-value="copilot" aria-selected="false">copilot</button>
            <button type="button" class="solo-select-option" data-solo-option-value="claude" aria-selected="false">claude</button>
            <button type="button" class="solo-select-option" data-solo-option-value="opencode" aria-selected="false">opencode</button>
            <button type="button" class="solo-select-option" data-solo-option-value="grok" aria-selected="false">grok</button>
            <button type="button" class="solo-select-option" data-solo-option-value="custom" aria-selected="false">Custom...</button>
          </div>
        </div>
        <input
          type="text"
          class="settings-input"
          id="setting-clipath-custom"
          placeholder="e.g. /usr/local/bin/cursor-cli or my-copilot"
          style="display:none; margin-top: 6px;"
        >
      </div>
      <div id="help-cli-path" style="font-size: 8.5px; color: var(--text-muted); margin-top: 2px;">
        Name of globally installed CLI (e.g. <code>agy</code>, <code>codex</code>, <code>cursor</code>, <code>claude</code>, <code>copilot</code>, <code>opencode</code>, <code>grok</code>) or the absolute path to its executable.
      </div>
    </div>

    <div class="settings-field" id="setting-opencode-panel" style="display:none;">
      <label class="settings-lbl-title" id="label-opencode-provider">OpenCode Provider</label>
      <div class="solo-select settings-select" id="setting-opencode-provider" data-solo-select data-value="">
        <button type="button" class="solo-select-trigger" data-solo-trigger aria-haspopup="listbox" aria-expanded="false">
          <span class="solo-select-trigger-label" data-solo-label>Select a provider</span>
          <span class="codicon codicon-chevron-down solo-select-caret"></span>
        </button>
        <div class="solo-select-menu" data-solo-menu role="listbox"></div>
      </div>
      <label class="settings-lbl-title" id="label-opencode-api-key" for="setting-opencode-api-key" style="margin-top:6px;">API Key</label>
      <div style="display:grid; grid-template-columns:minmax(0,1fr) auto auto; gap:5px;">
        <input type="password" class="settings-input" id="setting-opencode-api-key" autocomplete="new-password" spellcheck="false" placeholder="Paste a new API key">
        <button type="button" class="settings-action-btn test-btn" id="btn-toggle-opencode-api-key" aria-label="Show API key" title="Show API key"><span class="codicon codicon-eye"></span></button>
        <button type="button" class="settings-action-btn test-btn" id="btn-remove-opencode-api-key">Remove</button>
      </div>
      <div id="opencode-api-key-status" style="font-size:8.5px; color:var(--text-muted); margin-top:3px;" aria-live="polite"></div>
    </div>

    <div class="settings-field">
      <label class="settings-lbl-title" id="label-agent-model">Default Model</label>
      <div class="solo-select settings-select" id="setting-agent-model-select" data-solo-select data-value="auto">
        <button type="button" class="solo-select-trigger" data-solo-trigger aria-haspopup="listbox" aria-expanded="false">
          <span class="solo-select-trigger-label" data-solo-label>Auto</span>
          <span class="codicon codicon-chevron-down solo-select-caret"></span>
        </button>
        <div class="solo-select-menu" data-solo-menu role="listbox">
          <button type="button" class="solo-select-option" data-solo-option-value="auto" aria-selected="true">Auto</button>
        </div>
      </div>
      <div id="help-agent-model" style="font-size: 8.5px; color: var(--text-muted); margin-top: 2px;">
        Uses the selected Agent family default unless you pin a specific model.
      </div>
    </div>

    <div class="settings-field">
      <label class="settings-lbl-title" id="label-cognitive-engine-agent">模型额度来源</label>
      <div class="solo-select settings-select" id="setting-cognitive-engine-agent" data-solo-select data-value="follow_main">
        <button type="button" class="solo-select-trigger" data-solo-trigger aria-haspopup="listbox" aria-expanded="false">
          <span class="solo-select-trigger-label" data-solo-label>跟随主 Agent</span>
          <span class="codicon codicon-chevron-down solo-select-caret"></span>
        </button>
        <div class="solo-select-menu" data-solo-menu role="listbox">
          <button type="button" class="solo-select-option" data-solo-option-value="follow_main" aria-selected="true" id="option-cognitive-follow-main">跟随主 Agent</button>
          <button type="button" class="solo-select-option" data-solo-option-value="agy" aria-selected="false">Antigravity</button>
          <button type="button" class="solo-select-option" data-solo-option-value="codex" aria-selected="false">Codex</button>
          <button type="button" class="solo-select-option" data-solo-option-value="cursor" aria-selected="false">Cursor</button>
          <button type="button" class="solo-select-option" data-solo-option-value="copilot" aria-selected="false">GitHub Copilot</button>
          <button type="button" class="solo-select-option" data-solo-option-value="claude" aria-selected="false">Claude</button>
        </div>
      </div>
      <div id="help-cognitive-engine-agent" style="font-size: 8.5px; color: var(--text-muted); margin-top: 2px; line-height: 1.45;">
        内置 Pi Agent 使用所选 Agent CLI 的登录额度，在后台更新今日安排，不会打开终端窗口。
      </div>
    </div>

    <div class="settings-field">
      <label class="settings-lbl-title" id="label-reviewer-cli-path">Review Agent</label>
      <div class="settings-cli-select-wrap">
        <div class="solo-select settings-select" id="setting-reviewer-cli-select" data-solo-select data-value="">
          <button type="button" class="solo-select-trigger" data-solo-trigger aria-haspopup="listbox" aria-expanded="false">
            <span class="solo-select-trigger-label" data-solo-label>Same as main Agent</span>
            <span class="codicon codicon-chevron-down solo-select-caret"></span>
          </button>
          <div class="solo-select-menu" data-solo-menu role="listbox">
            <button type="button" class="solo-select-option" data-solo-option-value="" aria-selected="true" id="option-reviewer-same">Same as main Agent</button>
            <button type="button" class="solo-select-option" data-solo-option-value="agy" aria-selected="false">agy</button>
            <button type="button" class="solo-select-option" data-solo-option-value="codex" aria-selected="false">codex</button>
            <button type="button" class="solo-select-option" data-solo-option-value="cursor" aria-selected="false">cursor</button>
            <button type="button" class="solo-select-option" data-solo-option-value="copilot" aria-selected="false">copilot</button>
            <button type="button" class="solo-select-option" data-solo-option-value="claude" aria-selected="false">claude</button>
            <button type="button" class="solo-select-option" data-solo-option-value="opencode" aria-selected="false">opencode</button>
            <button type="button" class="solo-select-option" data-solo-option-value="grok" aria-selected="false">grok</button>
            <button type="button" class="solo-select-option" data-solo-option-value="custom" aria-selected="false">Custom...</button>
          </div>
        </div>
        <input
          type="text"
          class="settings-input"
          id="setting-reviewer-clipath-custom"
          placeholder="e.g. /usr/local/bin/codex"
          style="display:none; margin-top: 6px;"
        >
      </div>
      <div id="help-reviewer-cli-path" style="font-size: 8.5px; color: var(--text-muted); margin-top: 2px;">
        Optional secondary CLI for read-only review after task runs.
      </div>
    </div>

    <div class="settings-field">
      <label class="settings-lbl-title" id="label-collaboration-review-mode">Auto Review</label>
      <div class="solo-select settings-select" id="setting-collaboration-review-mode" data-solo-select data-value="high_risk">
        <button type="button" class="solo-select-trigger" data-solo-trigger aria-haspopup="listbox" aria-expanded="false">
          <span class="solo-select-trigger-label" data-solo-label>High-risk tasks</span>
          <span class="codicon codicon-chevron-down solo-select-caret"></span>
        </button>
        <div class="solo-select-menu" data-solo-menu role="listbox">
          <button type="button" class="solo-select-option" data-solo-option-value="high_risk" aria-selected="true" id="option-review-high-risk">High-risk tasks</button>
          <button type="button" class="solo-select-option" data-solo-option-value="all" aria-selected="false" id="option-review-all">Every task</button>
          <button type="button" class="solo-select-option" data-solo-option-value="off" aria-selected="false" id="option-review-off">Off</button>
        </div>
      </div>
      <div id="help-collaboration-review-mode" style="font-size: 8.5px; color: var(--text-muted); margin-top: 2px;">
        Review runs are read-only and appear as a separate conversation in the same step.
      </div>
    </div>
    </div>

    <div class="settings-card">
      <div class="settings-card-title"><span class="codicon codicon-database"></span><span id="settings-section-data">Project Data</span></div>
    <div class="settings-field">
      <label class="settings-lbl-title" id="label-global-data-path">Global Data Directory</label>
      <input
        type="text"
        class="settings-input"
        id="setting-global-data-path"
        placeholder="e.g. /home/ubuntu/project/.solomap-global"
      >
      <div id="help-global-data-path" style="font-size: 8.5px; color: var(--text-muted); margin-top: 2px;">
        Directory used to store cross-project SoloMap data such as portfolio, dependencies, learning candidates, and metrics.
      </div>
    </div>

    <div class="settings-field">
      <label class="settings-lbl-title" id="label-agent-impact">Agent Impact</label>
      <div class="impact-panel" id="agent-impact-panel">
        <div class="impact-summary">
          <div class="impact-metric">
            <div class="impact-metric-value" id="impact-minutes">0</div>
            <div class="impact-metric-label" id="impact-minutes-label">Minutes</div>
          </div>
          <div class="impact-metric">
            <div class="impact-metric-value" id="impact-tokens">0</div>
            <div class="impact-metric-label" id="impact-tokens-label">Tokens</div>
          </div>
          <div class="impact-metric">
            <div class="impact-metric-value" id="impact-files">0</div>
            <div class="impact-metric-label" id="impact-files-label">Files changed</div>
          </div>
          <div class="impact-metric">
            <div class="impact-metric-value" id="impact-progress">0</div>
            <div class="impact-metric-label" id="impact-progress-label">Project progress</div>
          </div>
        </div>
        <div class="agent-impact-list" id="agent-impact-list"></div>
        <button class="dependency-action-btn" id="btn-refresh-agent-impact" style="width: 100%;"><span class="codicon codicon-refresh"></span><span id="text-refresh-agent-impact">Refresh Impact</span></button>
      </div>
    </div>
    </div>

    <div class="settings-card">
      <div class="settings-card-title-row">
        <div class="settings-card-title"><span class="codicon codicon-edit"></span><span id="settings-section-instructions">Instructions</span></div>
        <button type="button" class="dependency-action-btn settings-card-title-action" id="btn-review-global-prompt"><span class="codicon codicon-history"></span><span id="text-review-global-prompt">Review experience</span></button>
      </div>
    <div class="settings-field">
      <label class="settings-lbl-title" id="label-global-prompt">Default Agent Instructions</label>
      <textarea class="settings-input settings-textarea" id="setting-global-prompt" placeholder="e.g. Keep changes minimal and run the narrowest relevant test."></textarea>
      <div id="help-global-prompt" style="font-size: 8.5px; color: var(--text-muted); margin-top: 2px;">
        Injected into every task conversation. Current conversation guidance takes priority.
      </div>
    </div>
    </div>

    <div class="settings-card">
      <div class="settings-card-title"><span class="codicon codicon-extensions"></span><span id="settings-section-abilities">Abilities</span></div>
      <div class="settings-field">
        <label class="settings-lbl-title" id="label-enhancement-toggles">能力扩展</label>
        <div id="help-enhancement-toggles" style="font-size: 8.5px; color: var(--text-muted); margin-top: 2px;">
          在这里管理已安装的技能与 MCP 连接器。
        </div>
        
        <div id="settings-ability-url-input-container" style="display: none; margin-bottom: 6px; margin-top: 6px;">
          <input
            type="text"
            class="settings-input"
            id="setting-ability-url-input"
            placeholder=""
          >
          <div id="help-ability-url-input" style="font-size: 8px; color: var(--text-muted); margin-top: 2px;"></div>
        </div>

        <div class="solo-select settings-select" id="setting-ability-select" data-solo-select data-value="" style="margin-top: 6px;">
          <button type="button" class="solo-select-trigger" data-solo-trigger aria-haspopup="listbox" aria-expanded="false">
            <span class="solo-select-trigger-label" data-solo-label>请选择能力或增强...</span>
            <span class="codicon codicon-chevron-down solo-select-caret"></span>
          </button>
          <div class="solo-select-menu" data-solo-menu role="listbox" style="max-height: 250px; overflow-y: auto;">
          </div>
        </div>

        <div class="enhancement-card" id="ability-detail-card" style="margin-top: 8px; display: none;">
          <div class="enhancement-card-head">
            <div>
              <div class="enhancement-title" id="ability-detail-title"></div>
              <div class="enhancement-desc" id="ability-detail-desc" style="white-space: pre-wrap; font-size: 11px;"></div>
            </div>
            <span class="enhancement-status" id="ability-detail-status"></span>
          </div>
          <div class="enhancement-meta" id="ability-detail-meta"></div>
        </div>

        <div class="enhancement-actions" style="margin-top: 8px;">
          <button class="settings-action-btn test-btn" id="btn-install-ability" disabled><span class="codicon codicon-cloud-download"></span><span id="text-install-ability">安装</span></button>
          <button class="settings-action-btn test-btn" id="btn-toggle-ability" style="display:none"><span class="codicon codicon-circle-outline"></span><span>禁用</span></button>
          <button class="settings-action-btn test-btn" id="btn-uninstall-ability" disabled><span class="codicon codicon-trash"></span><span id="text-uninstall-ability">卸载</span></button>
        </div>
        
        <div class="cli-badge" id="ability-action-badge" style="display:none; margin-top: 6px;"></div>
      </div>
    </div>

    <div class="settings-card">
      <div class="settings-card-title"><span class="codicon codicon-bell"></span><span id="settings-section-automation">Automation Tasks</span></div>
      <div class="settings-field">
        <label class="settings-lbl-title" id="label-automation-task">Automation task</label>
        <div class="automation-select-row">
          <div class="solo-select settings-select" id="automation-trigger-select" data-solo-select data-value="completed">
            <button type="button" class="solo-select-trigger" data-solo-trigger aria-haspopup="listbox" aria-expanded="false">
              <span class="solo-select-trigger-label" data-solo-label>After completion</span>
              <span class="codicon codicon-chevron-down solo-select-caret"></span>
            </button>
            <div class="solo-select-menu" data-solo-menu role="listbox"></div>
          </div>
          <div class="solo-select settings-select" id="automation-action-select" data-solo-select data-value="none">
            <button type="button" class="solo-select-trigger" data-solo-trigger aria-haspopup="listbox" aria-expanded="false">
              <span class="solo-select-trigger-label" data-solo-label>No action</span>
              <span class="codicon codicon-chevron-down solo-select-caret"></span>
            </button>
            <div class="solo-select-menu" data-solo-menu role="listbox"></div>
          </div>
        </div>
        <div class="automation-focus-row" id="automation-focus-row" style="display:none;">
          <label class="settings-lbl-title" id="label-automation-focus-minutes">Focus minutes</label>
          <input type="number" class="settings-input" id="automation-focus-minutes" min="1" max="240" value="25">
        </div>
        <div class="automation-focus-row" id="automation-time-row" style="display:none;">
          <label class="settings-lbl-title" id="label-automation-time">Time</label>
          <input type="time" class="settings-input" id="automation-time-input" value="09:00">
        </div>
        <textarea class="settings-input settings-textarea" id="automation-prompt-input" style="display:none;" rows="2" placeholder="Prompt to auto-send after this trigger..."></textarea>
        <div class="automation-summary-line" id="automation-current-summary"></div>
        <div class="automation-scheduled-entry" id="automation-scheduled-entry">
          <span class="automation-scheduled-copy" id="automation-scheduled-entry-copy">Scheduled tasks · 0</span>
          <button class="settings-action-btn test-btn" type="button" id="btn-open-scheduled-tasks"><span class="codicon codicon-clock"></span><span id="text-open-scheduled-tasks">Manage</span></button>
        </div>
      </div>
    </div>

    <div class="settings-card">
      <div class="settings-card-title"><span class="codicon codicon-comment-discussion"></span><span id="settings-section-telegram">Telegram</span></div>
      <div class="settings-field">
        <label class="settings-lbl-title" id="label-telegram-enabled">在 Telegram 中聊天</label>
        <div class="solo-select settings-select" id="setting-telegram-enabled" data-solo-select data-value="off">
          <button type="button" class="solo-select-trigger" data-solo-trigger aria-haspopup="listbox" aria-expanded="false" aria-labelledby="label-telegram-enabled">
            <span class="solo-select-trigger-label" data-solo-label>关闭</span>
            <span class="codicon codicon-chevron-down solo-select-caret"></span>
          </button>
          <div class="solo-select-menu" data-solo-menu role="listbox">
            <button type="button" class="solo-select-option" data-solo-option-value="on" aria-selected="false" id="option-telegram-on">开启</button>
            <button type="button" class="solo-select-option" data-solo-option-value="off" aria-selected="true" id="option-telegram-off">关闭</button>
          </div>
        </div>
      </div>
      <div class="settings-field">
        <label class="settings-lbl-title" for="setting-telegram-token" id="label-telegram-token">Bot Token</label>
        <input type="password" class="settings-input" id="setting-telegram-token" autocomplete="off" placeholder="粘贴 Bot Token">
      </div>
      <div class="settings-field">
        <div id="telegram-binding-status" role="status"></div>
        <button type="button" class="dependency-action-btn" id="btn-telegram-unbind" style="display:none;"><span id="text-telegram-unbind">解除绑定</span></button>
      </div>
    </div>

    <div class="settings-card">
      <div class="settings-card-title"><span class="codicon codicon-checklist"></span><span id="settings-section-readiness">Readiness</span></div>
    <div class="settings-field">
      <label class="settings-lbl-title" id="label-dependencies">Local readiness</label>
      <button class="dependency-action-btn" id="btn-check-dependencies" type="button" aria-expanded="false" style="width: 100%;"><span class="codicon codicon-search"></span><span id="text-check-dependencies">Diagnose</span></button>
      <div class="dependency-panel" id="dependency-panel" style="display: none; margin-top: 8px;">
        <div class="dependency-row">
          <div class="dependency-main">
            <span class="dependency-name" id="dependency-agent-name">Agent CLI</span>
            <span class="dependency-message" id="dependency-agent-message">Not checked yet.</span>
          </div>
          <span class="dependency-status" id="dependency-agent-status">Check</span>
        </div>
        <div class="dependency-row">
          <div class="dependency-main">
            <span class="dependency-name" id="dependency-automation-name">Task automation</span>
            <span class="dependency-message" id="dependency-automation-message">Not checked yet.</span>
          </div>
          <span class="dependency-status" id="dependency-automation-status">Check</span>
        </div>
        <div class="dependency-row">
          <div class="dependency-main">
            <span class="dependency-name" id="dependency-github-name">GitHub</span>
            <span class="dependency-message" id="dependency-github-message">Not checked yet.</span>
          </div>
          <span class="dependency-status" id="dependency-github-status">Check</span>
        </div>
        <div class="dependency-actions">
          <button class="dependency-action-btn" id="btn-upgrade-agent-clis"><span class="codicon codicon-arrow-circle-up"></span><span id="text-upgrade-agent-clis">Upgrade all</span></button>
          <button class="dependency-action-btn" id="btn-open-agent-install"><span class="codicon codicon-cloud-download"></span><span id="text-open-agent-install">Install</span></button>
          <button class="dependency-action-btn" id="btn-prepare-agent-automation"><span class="codicon codicon-shield"></span><span id="text-prepare-agent-automation">Prepare</span></button>
          <button class="dependency-action-btn" id="btn-open-agent-check"><span class="codicon codicon-terminal"></span><span id="text-open-agent-check">Agent</span></button>
          <button class="dependency-action-btn" id="btn-open-github-auth"><span class="codicon codicon-github"></span><span id="text-open-github-auth">GitHub</span></button>
        </div>
        <div class="agent-readiness-panel" id="agent-readiness-panel" aria-live="polite"></div>
      </div>
    </div>
    </div>

    <div class="settings-card" id="feedback-panel">
      <div class="settings-card-title"><span class="codicon codicon-comment-discussion"></span><span id="feedback-title">Feedback</span></div>
      <div class="feedback-type-row">
        <button class="feedback-type-btn active" type="button" data-feedback-type="not_working" id="feedback-type-not-working">没跑通</button>
        <button class="feedback-type-btn" type="button" data-feedback-type="next_step" id="feedback-type-next-step">不懂下一步</button>
        <button class="feedback-type-btn" type="button" data-feedback-type="feature_request" id="feedback-type-feature">想要能力</button>
      </div>
      <div class="settings-field">
        <input type="text" class="settings-input" id="setting-feedback-title" placeholder="What should be improved?">
        <textarea class="settings-input settings-textarea" id="setting-feedback-body" placeholder="Add what happened and what you expected." style="min-height: 78px; margin-top: 5px;"></textarea>
        <button class="settings-action-btn test-btn" id="btn-open-feedback" style="margin-top: 6px; width: 100%;"><span class="codicon codicon-github"></span><span id="text-open-feedback">Send Feedback</span></button>
      </div>
      <div class="feedback-rating-card">
        <div class="rating-card-title"><span class="codicon codicon-star-full rating-star-icon"></span><span id="text-rating-title">觉得 SoloMap 挺好用？</span></div>
        <div class="rating-card-desc" id="text-rating-desc">给个五星好评，支持我们持续更新！</div>
        <button class="settings-action-btn rating-btn" id="btn-rate-extension" type="button"><span class="codicon codicon-heart-filled"></span><span id="text-rate-btn">去评五星好评</span></button>
      </div>
    </div>

    ${getDatabaseOverviewCardHtml()}

    <div class="settings-actions">
      <button class="settings-action-btn test-btn" id="btn-test-cli"><span class="codicon codicon-debug-start"></span><span id="text-test-cli">Test CLI</span></button>
      <button class="settings-action-btn save-btn" id="btn-save-settings"><span class="codicon codicon-save"></span><span id="text-save-settings">Save</span></button>
    </div>
    <div class="cli-badge" id="cli-test-badge" style="display:none;"></div>
  </div>

  <!-- Footer CTA -->
  <div class="sidebar-footer">
    <button class="btn-large" id="btn-open-strategy-pyramid">
      <span class="codicon codicon-type-hierarchy-sub"></span><span id="text-open-strategy-pyramid">Open Strategy Pyramid</span>
    </button>
  </div>

  <script>
    ${getSharedWebviewRuntimeScript()}
    const vscode = acquireVsCodeApi();
    function conversationActionEnvelope() {
      const interactionAcceptedWallMs = Date.now();
      const random = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID() : Math.random().toString(36).slice(2);
      return { interactionId: 'ui:' + interactionAcceptedWallMs.toString(36) + ':' + random, interactionAcceptedWallMs };
    }
    const automationSoundPageId = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    const intelligenceMarkdownScriptUri = ${JSON.stringify(String(intelligenceMarkdownUri))};
    const {
      escapeHtml,
      statusClass,
      extractNativeSessionId,
      closeSoloSelects,
      setSoloSelectValue,
      getSoloSelectValue,
      setSoloSelectOptions,
      renderSoloSelect,
      bindSoloSelect,
      bindSoloSelects,
      buildAgentOption,
      normalizeAgentOptionLabel
    } = SoloMapWebview;
    const tasksList = document.getElementById('tasks-list');
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-text');
    const btnOpenStrategyPyramid = document.getElementById('btn-open-strategy-pyramid');
    const projectSelect = document.getElementById('project-select');
    const btnAddProject = document.getElementById('btn-add-project');
    const globalFocusPanel = document.getElementById('global-focus-panel');
    const portfolioList = document.getElementById('portfolio-list');
    const portfolioFilters = document.getElementById('portfolio-filters');

    // Settings elements
    const btnToggleFocusTimer = document.getElementById('btn-toggle-focus-timer');
    const btnCloseFocusTimer = document.getElementById('btn-close-focus-timer');
    const focusTimerPanel = document.getElementById('focus-timer-panel');
    const focusTimerCountdown = document.getElementById('focus-timer-countdown');
    const focusTimerState = document.getElementById('focus-timer-state');
    const focusTimerMinutesInput = document.getElementById('focus-timer-minutes');
    const btnStartFocusTimer = document.getElementById('btn-start-focus-timer');
    const btnStopFocusTimer = document.getElementById('btn-stop-focus-timer');
    const scheduledTasksTitle = document.getElementById('scheduled-tasks-title');
    const scheduledTasksNext = document.getElementById('scheduled-tasks-next');
    const scheduledTasksTarget = document.getElementById('scheduled-tasks-target');
    const scheduledTasksList = document.getElementById('scheduled-tasks-list');
    const scheduledTaskTitleInput = document.getElementById('scheduled-task-title-input');
    const scheduledTaskKindInput = document.getElementById('scheduled-task-kind-input');
    const scheduledTaskTimeInput = document.getElementById('scheduled-task-time-input');
    const scheduledTaskDateInput = document.getElementById('scheduled-task-date-input');
    const scheduledTaskPromptInput = document.getElementById('scheduled-task-prompt-input');
    const btnAddScheduledTask = document.getElementById('btn-add-scheduled-task');
    const agentTimePlannerInput = document.getElementById('agent-time-planner-input');
    const btnAgentTimePlanner = document.getElementById('btn-agent-time-planner');
    const timePlanDraft = document.getElementById('time-plan-draft');
    const btnToggleCollaboration = document.getElementById('btn-toggle-collaboration');
    const btnCloseCollaboration = document.getElementById('btn-close-collaboration');
    const collaborationPanel = document.getElementById('collaboration-panel');
    const collaborationContent = document.getElementById('collaboration-content');
    const btnToggleIntelligence = document.getElementById('btn-toggle-intelligence');
    const btnCloseIntelligence = document.getElementById('btn-close-intelligence');
    const btnIntelligenceBack = document.getElementById('btn-intelligence-back');
    const btnIntelligenceNew = document.getElementById('btn-intelligence-new');
    const intelligencePanel = document.getElementById('intelligence-panel');
    const intelligenceHome = document.getElementById('intelligence-home');
    const intelligenceThread = document.getElementById('intelligence-thread');
    const intelligenceRecent = document.getElementById('intelligence-recent');
    const intelligenceInput = document.getElementById('intelligence-input');
    const intelligenceSend = document.getElementById('intelligence-send');
    const intelligenceError = document.getElementById('intelligence-error');
    const btnToggleSettings = document.getElementById('btn-toggle-settings');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    const settingsPanel = document.getElementById('settings-panel');
    const settingCliSelect = document.getElementById('setting-cli-select');
    const settingAgentModelSelect = document.getElementById('setting-agent-model-select');
    const settingCognitiveEngineAgent = document.getElementById('setting-cognitive-engine-agent');
    const settingCliPathCustom = document.getElementById('setting-clipath-custom');
    const settingOpenCodePanel = document.getElementById('setting-opencode-panel');
    const settingOpenCodeProvider = document.getElementById('setting-opencode-provider');
    const settingOpenCodeApiKey = document.getElementById('setting-opencode-api-key');
    const btnToggleOpenCodeApiKey = document.getElementById('btn-toggle-opencode-api-key');
    const btnRemoveOpenCodeApiKey = document.getElementById('btn-remove-opencode-api-key');
    const openCodeApiKeyStatus = document.getElementById('opencode-api-key-status');
    const settingLanguage = document.getElementById('setting-language');
    const settingGlobalPrompt = document.getElementById('setting-global-prompt');
    const settingGlobalDataPath = document.getElementById('setting-global-data-path');
    const settingReviewerCliSelect = document.getElementById('setting-reviewer-cli-select');
    const settingReviewerCliPathCustom = document.getElementById('setting-reviewer-clipath-custom');
    const settingCollaborationReviewMode = document.getElementById('setting-collaboration-review-mode');
    const proAccountPanel = document.getElementById('pro-account-panel');
    const btnOpenProAuthorization = document.getElementById('btn-open-pro-authorization');
    const btnAccountLogout = document.getElementById('btn-account-logout');
    const settingAbilitySelect = document.getElementById('setting-ability-select');
    const settingsAbilityUrlInputContainer = document.getElementById('settings-ability-url-input-container');
    const settingAbilityUrlInput = document.getElementById('setting-ability-url-input');
    const helpAbilityUrlInput = document.getElementById('help-ability-url-input');
    const abilityDetailCard = document.getElementById('ability-detail-card');
    const abilityDetailTitle = document.getElementById('ability-detail-title');
    const abilityDetailDesc = document.getElementById('ability-detail-desc');
    const abilityDetailStatus = document.getElementById('ability-detail-status');
    const abilityDetailMeta = document.getElementById('ability-detail-meta');
    const btnInstallAbility = document.getElementById('btn-install-ability');
    const btnToggleAbility = document.getElementById('btn-toggle-ability');
    const btnUninstallAbility = document.getElementById('btn-uninstall-ability');
    const abilityActionBadge = document.getElementById('ability-action-badge');
    const settingFeedbackTitle = document.getElementById('setting-feedback-title');
    const settingFeedbackBody = document.getElementById('setting-feedback-body');
    const btnOpenFeedback = document.getElementById('btn-open-feedback');
    const btnTestCli = document.getElementById('btn-test-cli');
    const btnSaveSettings = document.getElementById('btn-save-settings');
    const settingTelegramEnabled = document.getElementById('setting-telegram-enabled');
    const settingTelegramToken = document.getElementById('setting-telegram-token');
    const telegramBindingStatus = document.getElementById('telegram-binding-status');
    const btnTelegramUnbind = document.getElementById('btn-telegram-unbind');
    const btnReviewGlobalPrompt = document.getElementById('btn-review-global-prompt');
    const cliTestBadge = document.getElementById('cli-test-badge');
    const btnRefreshAgentImpact = document.getElementById('btn-refresh-agent-impact');
    const agentImpactList = document.getElementById('agent-impact-list');
    const btnCheckDependencies = document.getElementById('btn-check-dependencies');
    const dependencyPanel = document.getElementById('dependency-panel');
    const btnOpenAgentInstall = document.getElementById('btn-open-agent-install');
    const btnUpgradeAgentClis = document.getElementById('btn-upgrade-agent-clis');
    const btnPrepareAgentAutomation = document.getElementById('btn-prepare-agent-automation');
    const btnOpenAgentCheck = document.getElementById('btn-open-agent-check');
    const btnOpenGithubAuth = document.getElementById('btn-open-github-auth');
    const agentReadinessPanel = document.getElementById('agent-readiness-panel');
    const automationTriggerSelect = document.getElementById('automation-trigger-select');
    const automationActionSelect = document.getElementById('automation-action-select');
    const automationPromptInput = document.getElementById('automation-prompt-input');
    const automationFocusRow = document.getElementById('automation-focus-row');
    const automationFocusMinutesInput = document.getElementById('automation-focus-minutes');
    const automationTimeRow = document.getElementById('automation-time-row');
    const automationTimeInput = document.getElementById('automation-time-input');
    const automationCurrentSummary = document.getElementById('automation-current-summary');
    const automationScheduledEntryCopy = document.getElementById('automation-scheduled-entry-copy');
    const btnOpenScheduledTasks = document.getElementById('btn-open-scheduled-tasks');
    let focusTimerTick = null;
    let currentTimePlans = [];
    let collaborationRooms = [];
    let collaborationActiveRoom = null;
    let collaborationSocket = null;
    let collaborationCryptoKey = null;
    let collaborationOnlineCount = 0;
    let collaborationConnectionState = 'idle';
    let collaborationError = '';
    let collaborationErrorCode = '';
    const collaborationLobbyJoinBudgetMs = 5_000;
    let collaborationLobbyJoinAttemptId = '';
    let collaborationLobbyJoinTimer = 0;
    let collaborationNotice = '';
    let collaborationPendingCopyRoomId = '';
    let collaborationPendingRoom = null;
    let collaborationNickname = String((typeof vscode.getState === 'function' && vscode.getState() && vscode.getState().collaborationNickname) || '');
    const collaborationMessages = new Map();
    const collaborationCreatedQuickNoteIds = new Set();
    const collaborationExpandedMessageIds = new Set();
    let currentLanguage = 'zh';
    ${getDatabaseOverviewScript()}
    let currentNodes = [];
    let activeProjectPath = '';
    let projectGeneration = 0;
    let lastNodesMessage = '';
    let pendingProjectSelectionPath = '';
    let pendingProjectSelectionInteractionId = '';
    let projectSelectionRequestSequence = 0;
    const projectSelectionClientId = Math.random().toString(36).slice(2);
    const portfolioFilterLabels = {
      all: 'filterAll', active: 'filterActive', failed: 'filterFailed', completed: 'filterCompleted', frozen: 'filterFrozen'
    };
    let activePortfolioFilter = 'all';
    let sidebarSoloConversations = [];
    const sidebarSoloConversationsByProject = {};
    const sidebarExpandedConversations = {};
    const sidebarLogsExpandedConversations = {};
    const sidebarConversationLogSnapshots = {};
    const sidebarConversationLogRequests = {};
    const sidebarStepConversations = {};
    const sidebarStepConversationProjects = {};
    const sidebarProjectConversations = {};
    const sidebarRoadmapRevisionConversations = {};
    const sidebarFlowConversations = {};
    const sidebarStepConversationRequested = {};
    const sidebarProjectConversationRequested = {};
    const sidebarSoloConversationRequestedAt = {};
    const sidebarProjectConversationRequestedAt = {};
    const sidebarConversationRefreshTtlMs = 30000;
    let expandedIssueNumber = 0;
    let issueDetails = null;
    let issueDetailsRequestId = '';
    let issuePanelExpanded = false;
    let deliveryActionPanelExpanded = false;
    const projectSourceStates = new Map();
    const activeSourceBranchPointers = new Set();
    const activeSourceBranchKeys = new Set();
    const pendingSourceBranchRows = new Set();
    let issueFormOpen = false;
    let issueDraftTitle = '';
    let quickIssueDraftTitle = '';
    let issueDraftBody = '';
    let issueDraftCategory = 'bug';
    let issueDraftPriority = '';
    let issueActionMessage = '';
    let deliveryActionMessage = '';
    let expandedRoadmapRevisionProjectPath = '';
    const roadmapRevisionDrafts = {};
    const startingRoadmapRevisionPaths = new Set();
    const pendingRoadmapRevisionPaths = new Set();
    const roadmapRevisionPendingAfterIds = {};
    const roadmapRevisionResults = {};
    let currentDailyReview = null;
    let initialDataReadyReported = false;
    let coreDiagnosticTraceId = '';
    let coreDiagnosticReadyReported = false;
    let coreNodesProjectPath = '';
    let coreNodesGeneration = -1;
    const coreConversationProjects = new Map();
    const navigationStartedAt = new Map();
    function reportSidebarCoreReady() {
      if (!settingsDataLoaded || !projectDataLoaded || !coreDiagnosticTraceId || coreDiagnosticReadyReported) return;
      const projectPath = currentProjects.selectedProjectPath;
      if (projectPath && (coreNodesProjectPath !== projectPath || coreNodesGeneration !== projectGeneration
        || coreConversationProjects.get(projectPath) !== projectGeneration)) return;
      coreDiagnosticReadyReported = true;
      const report = () => vscode.postMessage({ command: 'sidebarCoreDataReady', traceId: coreDiagnosticTraceId });
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => requestAnimationFrame(report));
      else setTimeout(report, 0);
    }
    const ignoredTodayDecisionIds = new Set();
    let currentFeedbackType = 'not_working';
    let intelligenceConversations = [];
    let intelligenceConversation = null;
    let intelligenceConversationId = '';
    let intelligenceView = 'home';
    let intelligencePendingRequest = '';
    let intelligencePendingText = '';
    let intelligencePendingConversationId = '';
    let intelligenceRequestSeq = 0;
    const intelligenceDrafts = new Map();
    let intelligenceMarkdown = null;
    let intelligenceMarkdownLoading = null;
    let currentCliPath = 'agy';
    let currentSettings = {};
    let agentImpactRequestSeq = 0;
    let latestAgentImpactRequestId = "";
    let agentImpactDataPath = "";
    let settingsDataLoaded = false;
    let openCodeApiKeyRemovalRequested = false;
    let settingsFormDirty = false;
    const settingsDirtyKeys = new Set();
    const automationDirtyKeys = new Set();
    const agentModelDirtyKeys = new Set();
    let settingsSavePending = false;
    let settingsEditRevision = 0;
    let pendingSettingsSave = null;
    let latestSettingsRequestId = '';
    let latestSettingsRequestMode = 'full';
    let globalPromptReviewDraft = null;
    let settingsRequestSeq = 0;
    let lastDependencyStatus = null;
    let selectedEnhancementId = '';
    const projectConversationModes = {};
    const projectContinueNodeSelections = {};
    const agentModelCatalogs = {};
    const agentModelPreferenceMap = {};
    const projectConversationModelSelections = {};
    const projectConversationAgentSelections = {};
    let agentModelRequestSeq = 0;
    const projectContinueFiles = {};
    const projectContinueDrafts = {};
    const projectSoloFiles = {};
    const projectSoloDrafts = {};
    const pendingPastedAttachments = {};
    const queuedPastedAttachmentActions = {};
    const pastedAttachmentEpochs = {};
    const pastedAttachmentErrors = {};
    const projectRefreshPaths = new Set();
    const pendingConversationContinuations = new Set();
    const pendingConversationDraftClears = new Map();
    const conversationContinuationKey = (projectPath, conversationId) => JSON.stringify([String(projectPath || ''), String(conversationId || '')]);
    const pendingSidebarAgentActions = new Map();
    const currentProjects = { projects: [], selectedProjectPath: '', portfolio: [], globalStore: null };
    let projectDataLoaded = false;
    let hoveredConversationCard = null;
    let focusedConversationCard = null;
    const projectCardActionSelector = '[data-card-trigger-id], .sidebar-conversation-detail-panel, [data-agent-fix-delivery-project-path], [data-agent-fix-security-project-path], [data-agent-fix-foundation-project-path], [data-agent-review-pr], [data-agent-fix-issue]';
    let projectComposerComposing = false;
    let projectCardPointerInteractionActive = false;
    let projectCardKeyboardInteractionActive = false;
    let pendingAsyncPortfolioRender = null;
    const uiStateSaveTimers = new Map();
    const uiStateBatchSaveTimers = new Map();
    const pendingSidebarUiStateBatches = new Map();
    const uiStateLoadRevisions = new Map();
    const uiStateLoadRequestIds = new Map();
    const uiStateLeafEditRevisions = new Map();
    let uiStateEditRevision = 0;
    let uiStateLoadSequence = 0;
    let lastSidebarInteractionFlat = new Map();
    const sidebarProjectInteractionStates = new Map();

    function saveSidebarUiState(key, value, scopeKey = currentProjects.selectedProjectPath || 'global') {
      uiStateEditRevision += 1;
      uiStateLeafEditRevisions.set(scopeKey + '\\n' + key, uiStateEditRevision);
      const timerKey = scopeKey + ':' + key;
      clearTimeout(uiStateSaveTimers.get(timerKey));
      uiStateSaveTimers.set(timerKey, setTimeout(() => {
        uiStateSaveTimers.delete(timerKey);
        vscode.postMessage({ command: 'uiState.patch', scopeKey, key, value, requestId: 'sidebar-ui-' + Date.now() + '-' + key });
      }, 120));
    }

    function saveSidebarUiStateBatch(patches, scopeKey = currentProjects.selectedProjectPath || 'global') {
      if (!patches.length) return;
      const pending = pendingSidebarUiStateBatches.get(scopeKey) || new Map();
      patches.forEach(({ key, value }) => {
        uiStateEditRevision += 1;
        uiStateLeafEditRevisions.set(scopeKey + '\\n' + key, uiStateEditRevision);
        pending.set(key, value);
      });
      pendingSidebarUiStateBatches.set(scopeKey, pending);
      clearTimeout(uiStateBatchSaveTimers.get(scopeKey));
      uiStateBatchSaveTimers.set(scopeKey, setTimeout(() => {
        uiStateBatchSaveTimers.delete(scopeKey);
        const current = pendingSidebarUiStateBatches.get(scopeKey);
        if (current !== pending) return;
        pendingSidebarUiStateBatches.delete(scopeKey);
        vscode.postMessage({
          command: 'uiState.patch', scopeKey,
          patches: [...pending].map(([key, value]) => ({ key, value })),
          requestId: 'sidebar-ui-batch-' + conversationActionEnvelope().interactionId
        });
      }, 120));
    }

    function currentSidebarInteractionState() {
      const source = activeProjectPath ? projectSourceState(activeProjectPath) : null;
      return {
        issueDraftTitle, issueDraftBody, issueDraftCategory, issueDraftPriority, quickIssueDraftTitle, expandedIssueNumber,
        issuePanelExpanded, deliveryActionPanelExpanded, issueFormOpen,
        sourcePanelExpanded: Boolean(source && source.expanded),
        sourceSearch: source ? source.search : '',
        sourceCreateOpen: Boolean(source && source.createOpen),
        sourceCreateDraft: source ? source.createDraft : '',
        roadmapRevisionDrafts: { ...roadmapRevisionDrafts },
        projectContinueNodeSelections: { ...projectContinueNodeSelections },
        projectConversationModes: { ...projectConversationModes },
        projectConversationAgentSelections: { ...projectConversationAgentSelections },
        projectConversationModelSelections: { ...projectConversationModelSelections },
        projectContinueFiles: { ...projectContinueFiles }, projectSoloFiles: { ...projectSoloFiles },
        projectSoloDrafts: { ...projectSoloDrafts }, projectContinueDrafts: { ...projectContinueDrafts },
        intelligenceDrafts: Object.fromEntries(intelligenceDrafts), intelligenceView, intelligenceConversationId,
        sidebarExpandedConversations: { ...sidebarExpandedConversations },
        sidebarLogsExpandedConversations: { ...sidebarLogsExpandedConversations },
        collaborationExpandedMessageIds: Object.fromEntries([...collaborationExpandedMessageIds].map(id => [id, true]))
      };
    }

    function flattenSidebarInteraction(value, prefix = '', output = new Map()) {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        Object.keys(value).forEach(key => { const segment = encodeURIComponent(key).replace(/\\./g, '%2E'); flattenSidebarInteraction(value[key], prefix ? prefix + '.' + segment : segment, output); });
      } else if (prefix) output.set(prefix, value);
      return output;
    }

    function sidebarInteractionFromState(state) {
      const result = {};
      Object.entries(state || {}).filter(([key]) => key.startsWith('interaction.')).forEach(([key, value]) => {
        const parts = key.slice('interaction.'.length).split('.').map(decodeURIComponent);
        let target = result;
        parts.forEach((part, index) => {
          if (index === parts.length - 1) { if (value !== null) target[part] = value; }
          else target = target[part] || (target[part] = {});
        });
      });
      return result;
    }

    function saveSidebarInteractionState() {
      const next = flattenSidebarInteraction(currentSidebarInteractionState());
      const keys = new Set([...lastSidebarInteractionFlat.keys(), ...next.keys()]);
      const patches = [];
      keys.forEach(key => {
        const value = next.has(key) ? next.get(key) : null;
        if (JSON.stringify(value) !== JSON.stringify(lastSidebarInteractionFlat.get(key))) patches.push({ key: 'interaction.' + key, value });
      });
      lastSidebarInteractionFlat = next;
      saveSidebarUiStateBatch(patches);
    }

    function loadSidebarUiState(scopeKey) {
      const scope = scopeKey || 'global';
      lastSidebarInteractionFlat = flattenSidebarInteraction(currentSidebarInteractionState());
      uiStateLoadRevisions.set(scope, uiStateEditRevision);
      const loadRequestId = 'sidebar-ui-load:' + (++uiStateLoadSequence);
      uiStateLoadRequestIds.set(scope, loadRequestId);
      vscode.postMessage({ command: 'uiState.load', scopeKey: scope, loadRequestId });
    }

    for (const eventName of ['input', 'change']) document.addEventListener(eventName, event => {
      if (event && event.target && event.target.closest && event.target.closest('#feedback-panel')) return;
      saveSidebarInteractionState();
    });
    document.addEventListener('click', event => {
      if (event && event.target && event.target.closest && event.target.closest('#feedback-panel')) return;
      // Capture every click, including controls that stop propagation. The
      // microtask runs after the target handler mutates state but before any
      // queued extension response can restore an older snapshot.
      Promise.resolve().then(saveSidebarInteractionState);
    }, true);

    function conversationsSignature(conversations) {
      return JSON.stringify(Array.isArray(conversations) ? conversations : []);
    }

    function sameConversations(left, right) {
      return conversationsSignature(left) === conversationsSignature(right);
    }

    function updateContinuationButtons(projectPath, conversationId, pending) {
      portfolioList.querySelectorAll('[data-select-project-path]').forEach(card => {
        if (card.getAttribute('data-select-project-path') !== projectPath) return;
        card.querySelectorAll('[data-continue-id]').forEach(button => {
          if (button.getAttribute('data-continue-id') !== conversationId) return;
          button.disabled = pending;
          button.classList.toggle('is-pending', pending);
          button.title = t(pending ? 'continuingNative' : 'continueNative');
          button.innerHTML = '<span class="codicon ' + (pending ? 'codicon-loading loading-spin' : 'codicon-play') + '"></span>'
            + (button.classList.contains('mini-btn-continue') ? '' : ' ' + escapeHtml(button.title));
        });
      });
    }

    function sidebarAgentActionKey(button) {
      const card = button.closest('[data-select-project-path]');
      const projectPath = card && card.getAttribute('data-select-project-path');
      const attributes = ['data-agent-fix-delivery-project-path', 'data-agent-fix-security-project-path',
        'data-agent-fix-foundation-project-path', 'data-agent-review-pr', 'data-agent-fix-issue'];
      const attribute = attributes.find(name => button.hasAttribute(name));
      return JSON.stringify([projectPath, attribute, button.getAttribute(attribute)]);
    }

    function updateSidebarAgentActionButtons() {
      portfolioList.querySelectorAll('[data-agent-fix-delivery-project-path], [data-agent-fix-security-project-path], [data-agent-fix-foundation-project-path], [data-agent-review-pr], [data-agent-fix-issue]').forEach(button => {
        const pending = pendingSidebarAgentActions.has(sidebarAgentActionKey(button));
        button.disabled = pending;
        if (pending) button.setAttribute('aria-busy', 'true');
        else button.removeAttribute('aria-busy');
      });
    }

    function beginSidebarAgentAction(button, projectPath) {
      const key = sidebarAgentActionKey(button);
      if (pendingSidebarAgentActions.has(key)) return '';
      const id = Date.now() + ':' + Math.random().toString(36).slice(2);
      pendingSidebarAgentActions.set(key, { id, projectPath });
      updateSidebarAgentActionButtons();
      return id;
    }

    function collaborationRandomId(byteLength) {
      const value = new Uint8Array(byteLength);
      crypto.getRandomValues(value);
      return collaborationToBase64Url(value);
    }

    function collaborationToBase64Url(bytes) {
      let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return btoa(binary).replace(/[+]/g, '-').replace(/[/]/g, '_').replace(/=+$/g, '');
    }

    function collaborationFromBase64Url(value) {
      const base64 = String(value || '').replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - String(value || '').length % 4) % 4);
      const binary = atob(base64);
      return Uint8Array.from(binary, character => character.charCodeAt(0));
    }

    function collaborationFormatRemaining(expiresAt) {
      const minutes = Math.max(0, Math.ceil((Number(expiresAt || 0) - Date.now()) / 60000));
      if (minutes >= 60) return Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm';
      return minutes + 'm';
    }

    function collaborationCurrentProject() {
      const projectPath = currentProjects.selectedProjectPath || '';
      return (currentProjects.projects || []).find(project => project.path === projectPath)
        || (currentProjects.portfolio || []).find(project => project.path === projectPath)
        || null;
    }

    function collaborationRoomTitle(project) {
      const projectName = project && (project.name || project.path) ? (project.name || project.path) : '';
      return projectName ? projectName + ' · ' + t('collaborationRoomDefault') : t('collaborationRoomDefault');
    }

    function collaborationExpectedTier() {
      const account = currentSettings && currentSettings.proAccount || {};
      const authenticated = SoloMapWebview.isAccountAuthenticated(currentSettings);
      return authenticated && account.allowed ? 'pro' : (authenticated ? 'account' : 'anonymous');
    }

    function collaborationQuotaLabel(_tier) {
      return t('collaborationQuotaCatalog');
    }

    function collaborationCreateErrorLabel(code) {
      const labels = {
        collaboration_request_timeout: t('collaborationRequestTimeout'),
        collaboration_network_error: t('collaborationNetworkError'),
        active_room_limit: t('collaborationActiveLimit'),
        daily_room_limit: t('collaborationDailyLimit'),
        room_creation_limited: t('collaborationRateLimited'),
        device_registration_limited: t('collaborationDeviceLimited'),
        anonymous_capacity_reached: t('collaborationCapacityReached'),
        protection_unavailable: t('collaborationProtectionUnavailable')
      };
      return labels[String(code || '')] || t('collaborationCreateFailed');
    }

    async function collaborationImportKey(value) {
      return crypto.subtle.importKey('raw', collaborationFromBase64Url(value), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
    }

    async function collaborationEncryptPayload(payload) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(collaborationActiveRoom.roomId) },
        collaborationCryptoKey,
        new TextEncoder().encode(JSON.stringify(payload))
      );
      return { iv: collaborationToBase64Url(iv), ciphertext: collaborationToBase64Url(new Uint8Array(encrypted)) };
    }

    async function collaborationDecryptEnvelope(envelope) {
      const decrypted = await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: collaborationFromBase64Url(envelope.iv),
          additionalData: new TextEncoder().encode(collaborationActiveRoom.roomId)
        },
        collaborationCryptoKey,
        collaborationFromBase64Url(envelope.ciphertext)
      );
      const payload = JSON.parse(new TextDecoder().decode(decrypted));
      if (!payload || typeof payload.text !== 'string' || typeof payload.authorName !== 'string') {
        throw new Error('Invalid collaboration message payload.');
      }
      const text = payload.text.trim().slice(0, 4000);
      const authorName = payload.authorName.trim().slice(0, 40);
      if (!text || !authorName) throw new Error('Invalid collaboration message payload.');
      const authoredAt = Number(payload.createdAt);
      const relayTime = Number(envelope.receivedAt || envelope.createdAt);
      const createdAt = Number.isFinite(authoredAt) && Math.abs(authoredAt - Date.now()) <= 2 * 24 * 60 * 60 * 1000
        ? authoredAt
        : (Number.isFinite(relayTime) && Math.abs(relayTime - Date.now()) <= 2 * 24 * 60 * 60 * 1000 ? relayTime : Date.now());
      return { authorName, text, createdAt };
    }

    async function collaborationAcceptEnvelope(envelope, deferRender) {
      if (!envelope || envelope.type !== 'message' || collaborationMessages.has(envelope.id)) return;
      try {
        const payload = await collaborationDecryptEnvelope(envelope);
        collaborationMessages.set(envelope.id, { ...envelope, ...payload });
        if (!deferRender) renderCollaborationPanel();
      } catch {
        collaborationError = t('collaborationDecryptFailed');
        if (!deferRender) renderCollaborationPanel();
      }
    }

    function collaborationAcceptLobbyMessage(message, deferRender) {
      if (!message || message.type !== 'message' || collaborationMessages.has(message.id)) return;
      const text = String(message.text || '').trim().slice(0, 1000);
      const authorName = String(message.authorName || '').trim().slice(0, 40);
      if (!text || !authorName) return;
      collaborationMessages.set(message.id, { ...message, text, authorName, createdAt: Number(message.createdAt || Date.now()) });
      if (!deferRender) renderCollaborationPanel();
    }

    function clearCollaborationLobbyJoinTimer() {
      if (collaborationLobbyJoinTimer) clearTimeout(collaborationLobbyJoinTimer);
      collaborationLobbyJoinTimer = 0;
    }

    function collaborationDisconnect(preserveLobbyJoinDeadline = false) {
      if (!preserveLobbyJoinDeadline) {
        clearCollaborationLobbyJoinTimer();
        collaborationLobbyJoinAttemptId = '';
      }
      const socket = collaborationSocket;
      collaborationSocket = null;
      collaborationCryptoKey = null;
      collaborationConnectionState = 'idle';
      collaborationOnlineCount = 0;
      if (socket && socket.readyState < WebSocket.CLOSING) socket.close(1000, 'Closed locally');
    }

    async function collaborationConnect(room) {
      collaborationDisconnect();
      collaborationActiveRoom = room;
      collaborationMessages.clear();
      collaborationError = '';
      collaborationNotice = '';
      if (!room || Number(room.expiresAt || 0) <= Date.now()) {
        collaborationConnectionState = 'expired';
        renderCollaborationPanel();
        return;
      }
      collaborationConnectionState = 'connecting';
      renderCollaborationPanel();
      try {
        collaborationCryptoKey = await collaborationImportKey(room.encryptionKey);
        const socketUrl = 'wss://solomap.app/api/collaboration/rooms/' + encodeURIComponent(room.roomId) + '/socket?token=' + encodeURIComponent(room.relayToken);
        const socket = new WebSocket(socketUrl);
        collaborationSocket = socket;
        socket.addEventListener('open', () => {
          if (collaborationSocket !== socket) return;
          collaborationConnectionState = 'connected';
          renderCollaborationPanel();
        });
        socket.addEventListener('message', async event => {
          if (collaborationSocket !== socket) return;
          let message;
          try {
            message = JSON.parse(event.data);
          } catch {
            return;
          }
          if (message.type === 'history') {
            collaborationActiveRoom.expiresAt = Number(message.expiresAt || collaborationActiveRoom.expiresAt);
            for (const envelope of message.messages || []) await collaborationAcceptEnvelope(envelope, true);
            vscode.postMessage({ command: 'collaboration.saveRoom', ...collaborationActiveRoom, lastActiveAt: Date.now() });
            renderCollaborationPanel();
            return;
          }
          if (message.type === 'presence') {
            collaborationOnlineCount = Number(message.count || 0);
            renderCollaborationPanel();
            return;
          }
          await collaborationAcceptEnvelope(message, false);
        });
        socket.addEventListener('close', event => {
          if (collaborationSocket !== socket) return;
          collaborationSocket = null;
          collaborationConnectionState = event.code === 4001 ? 'expired' : 'offline';
          renderCollaborationPanel();
        });
        socket.addEventListener('error', () => {
          if (collaborationSocket !== socket) return;
          collaborationConnectionState = 'offline';
          collaborationError = t('collaborationCreateFailed');
          renderCollaborationPanel();
        });
      } catch {
        collaborationConnectionState = 'offline';
        collaborationError = t('collaborationCreateFailed');
        renderCollaborationPanel();
      }
    }

    function collaborationConnectLobby(session) {
      collaborationDisconnect(true);
      collaborationActiveRoom = {
        isLobby: true,
        roomId: 'public-lobby-' + String(session.sessionStartedAt || ''),
        title: t('collaborationLobbyTitle'),
        authorId: String(session.memberId || ''),
        nickname: String(session.nickname || collaborationNickname),
        projectPath: String(session.projectPath || currentProjects.selectedProjectPath || ''),
        createdAt: Number(session.sessionStartedAt || Date.now()),
        expiresAt: Number(session.sessionEndsAt || 0),
        ticket: String(session.ticket || '')
      };
      collaborationMessages.clear();
      collaborationError = '';
      collaborationNotice = '';
      collaborationConnectionState = 'connecting';
      renderCollaborationPanel();
      const socket = new WebSocket('wss://solomap.app/api/collaboration/lobby/socket?ticket=' + encodeURIComponent(collaborationActiveRoom.ticket));
      collaborationSocket = socket;
      socket.addEventListener('open', () => {
        if (collaborationSocket !== socket) return;
        clearCollaborationLobbyJoinTimer();
        collaborationLobbyJoinAttemptId = '';
        collaborationConnectionState = 'connected';
        renderCollaborationPanel();
      });
      socket.addEventListener('message', event => {
        if (collaborationSocket !== socket) return;
        let message;
        try { message = JSON.parse(event.data); } catch { return; }
        if (message.type === 'history') {
          collaborationActiveRoom.expiresAt = Number(message.expiresAt || collaborationActiveRoom.expiresAt);
          for (const item of message.messages || []) collaborationAcceptLobbyMessage(item, true);
          renderCollaborationPanel();
          return;
        }
        if (message.type === 'presence') {
          collaborationOnlineCount = Number(message.count || 0);
          renderCollaborationPanel();
          return;
        }
        if (message.type === 'error') {
          collaborationError = message.error === 'message_rate_limited' ? t('collaborationLobbyRateLimited') : t('collaborationLobbyJoinFailed');
          renderCollaborationPanel();
          return;
        }
        collaborationAcceptLobbyMessage(message, false);
      });
      socket.addEventListener('close', event => {
        if (collaborationSocket !== socket) return;
        clearCollaborationLobbyJoinTimer();
        collaborationLobbyJoinAttemptId = '';
        collaborationSocket = null;
        collaborationConnectionState = event.code === 4001 ? 'expired' : 'offline';
        renderCollaborationPanel();
      });
      socket.addEventListener('error', () => {
        if (collaborationSocket !== socket) return;
        clearCollaborationLobbyJoinTimer();
        collaborationLobbyJoinAttemptId = '';
        collaborationConnectionState = 'offline';
        collaborationError = t('collaborationLobbyJoinFailed');
        renderCollaborationPanel();
      });
    }

    function joinCollaborationLobby() {
      const nicknameInput = collaborationContent.querySelector('[data-collaboration-nickname]');
      const nickname = String(nicknameInput ? nicknameInput.value : collaborationNickname).trim();
      if (!nickname) {
        if (nicknameInput) nicknameInput.focus();
        return;
      }
      collaborationNickname = nickname.slice(0, 40);
      if (typeof vscode.setState === 'function') vscode.setState({ ...(vscode.getState() || {}), collaborationNickname });
      collaborationConnectionState = 'joining';
      collaborationError = '';
      collaborationErrorCode = '';
      clearCollaborationLobbyJoinTimer();
      const interactionId = 'collaboration-lobby-' + collaborationRandomId(12);
      collaborationLobbyJoinAttemptId = interactionId;
      collaborationLobbyJoinTimer = setTimeout(() => {
        if (collaborationLobbyJoinAttemptId !== interactionId) return;
        collaborationLobbyJoinAttemptId = '';
        collaborationLobbyJoinTimer = 0;
        const socket = collaborationSocket;
        collaborationSocket = null;
        if (socket && socket.readyState < WebSocket.CLOSING) socket.close(1000, 'Lobby join timed out');
        collaborationActiveRoom = null;
        collaborationConnectionState = 'idle';
        collaborationErrorCode = 'lobby_join_timeout';
        collaborationError = t('collaborationLobbyJoinFailed');
        renderCollaborationPanel();
      }, collaborationLobbyJoinBudgetMs);
      renderCollaborationPanel();
      vscode.postMessage({
        command: 'collaboration.joinLobby',
        nickname: collaborationNickname,
        projectPath: currentProjects.selectedProjectPath || '',
        interactionId,
        interactionAcceptedWallMs: Date.now()
      });
    }

    async function createCollaborationRoom() {
      const project = collaborationCurrentProject();
      if (!project || !project.path) {
        collaborationError = t('collaborationProjectRequired');
        renderCollaborationPanel();
        return;
      }
      const nicknameInput = collaborationContent.querySelector('[data-collaboration-nickname]');
      const nickname = String(nicknameInput ? nicknameInput.value : collaborationNickname).trim();
      if (!nickname) {
        if (nicknameInput) nicknameInput.focus();
        return;
      }
      collaborationNickname = nickname.slice(0, 40);
      if (typeof vscode.setState === 'function') {
        vscode.setState({ ...(vscode.getState() || {}), collaborationNickname });
      }
      collaborationConnectionState = 'creating';
      collaborationError = '';
      renderCollaborationPanel();
      const now = Date.now();
      const room = {
        roomId: collaborationRandomId(18),
        relayToken: collaborationRandomId(32),
        encryptionKey: collaborationRandomId(32),
        title: collaborationRoomTitle(project),
        projectPath: project.path,
        createdAt: now,
        lastActiveAt: now,
        expiresAt: now + 365 * 24 * 60 * 60 * 1000,
        authorId: collaborationRandomId(16),
        nickname: collaborationNickname
      };
      collaborationPendingRoom = room;
      vscode.postMessage({
        command: 'collaboration.createRoom',
        roomId: room.roomId,
        relayToken: room.relayToken,
        expiresAt: room.expiresAt
      });
    }

    function joinCollaborationRoom() {
      const project = collaborationCurrentProject();
      if (!project || !project.path) {
        collaborationError = t('collaborationProjectRequired');
        renderCollaborationPanel();
        return;
      }
      const nicknameInput = collaborationContent.querySelector('[data-collaboration-nickname]');
      const inviteInput = collaborationContent.querySelector('[data-collaboration-invite-code]');
      const nickname = String(nicknameInput ? nicknameInput.value : collaborationNickname).trim();
      const inviteCode = String(inviteInput ? inviteInput.value : '').trim();
      if (!nickname) {
        if (nicknameInput) nicknameInput.focus();
        return;
      }
      if (!inviteCode) {
        if (inviteInput) inviteInput.focus();
        return;
      }
      collaborationNickname = nickname.slice(0, 40);
      if (typeof vscode.setState === 'function') {
        vscode.setState({ ...(vscode.getState() || {}), collaborationNickname });
      }
      collaborationConnectionState = 'joining';
      collaborationError = '';
      renderCollaborationPanel();
      vscode.postMessage({
        command: 'collaboration.joinRoom',
        inviteCode,
        title: collaborationRoomTitle(project),
        projectPath: project.path,
        authorId: collaborationRandomId(16),
        nickname: collaborationNickname
      });
    }

    async function sendCollaborationMessage() {
      const input = collaborationContent.querySelector('[data-collaboration-message-input]');
      const text = String(input ? input.value : '').trim();
      if (!text || !collaborationSocket || collaborationSocket.readyState !== WebSocket.OPEN || !collaborationActiveRoom) return;
      const createdAt = Date.now();
      if (collaborationActiveRoom.isLobby) {
        collaborationSocket.send(JSON.stringify({
          type: 'message',
          id: collaborationRandomId(16),
          text: text.slice(0, 1000)
        }));
        if (input) input.value = '';
        return;
      }
      const encrypted = await collaborationEncryptPayload({
        authorName: collaborationActiveRoom.nickname || collaborationNickname,
        text,
        createdAt
      });
      collaborationSocket.send(JSON.stringify({
        type: 'message',
        id: collaborationRandomId(16),
        authorId: collaborationActiveRoom.authorId,
        createdAt,
        ...encrypted
      }));
      if (input) input.value = '';
    }

    function bringCollaborationMessageToSolo(messageId) {
      const message = collaborationMessages.get(messageId);
      const projectPath = String(collaborationActiveRoom && collaborationActiveRoom.projectPath || currentProjects.selectedProjectPath || '');
      if (!message) return;
      if (!projectPath) {
        collaborationNotice = t('collaborationProjectRequired');
        renderCollaborationPanel();
        return;
      }
      const prefix = collaborationActiveRoom && collaborationActiveRoom.isLobby
        ? (currentLanguage === 'zh' ? '来自共创大厅的建议' : 'Suggestion from the co-create lobby')
        : (currentLanguage === 'zh' ? '来自临时共创房间的建议' : 'Suggestion from a quick co-create room');
      const addition = prefix + '（' + message.authorName + '）：\\n' + message.text;
      const existing = String(projectSoloDrafts[projectPath] || '').trim();
      projectSoloDrafts[projectPath] = existing ? existing + '\\n\\n' + addition : addition;
      projectConversationModes[projectPath] = 'solo';
      collaborationNotice = t('collaborationAddedToAgent');
      collaborationPanel.style.display = 'none';
      if (projectPath !== currentProjects.selectedProjectPath) {
        selectProjectInSidebar(projectPath);
      } else {
        renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
      }
    }

    function createCollaborationQuickNote(messageId) {
      const message = collaborationMessages.get(messageId);
      const projectPath = String(collaborationActiveRoom && collaborationActiveRoom.projectPath || currentProjects.selectedProjectPath || '');
      if (!message) return;
      if (!projectPath) {
        collaborationNotice = t('collaborationProjectRequired');
        renderCollaborationPanel();
        return;
      }
      vscode.postMessage({
        command: 'issue.create',
        projectPath,
        title: String(message.text || '').trim().replace(/\s+/g, ' ').slice(0, 180),
        body: '',
        category: 'quick-note',
        priority: '',
        sourceMessageId: messageId
      });
    }

    function collaborationConnectionLabel() {
      if (collaborationConnectionState === 'connected') return t('collaborationConnected');
      if (collaborationConnectionState === 'offline') return t('collaborationOffline');
      if (collaborationConnectionState === 'expired') return t('collaborationExpired');
      return t('collaborationConnecting');
    }

    function renderCollaborationPanel() {
      if (!collaborationContent) return;
      collaborationRooms = (collaborationRooms || []).filter(room => Number(room.expiresAt || 0) > Date.now());
      if (!collaborationActiveRoom) {
        const roomRows = collaborationRooms.length
          ? collaborationRooms.map(room => '<button type="button" class="collaboration-room-item" data-collaboration-open-room="' + escapeHtml(room.roomId) + '"><span class="collaboration-room-item-main"><span class="collaboration-room-item-name">' + escapeHtml(room.title || t('collaborationRoomDefault')) + '</span><span class="collaboration-room-item-time">' + escapeHtml(collaborationFormatRemaining(room.expiresAt) + ' ' + t('collaborationRemaining')) + '</span></span><span class="codicon codicon-chevron-right"></span></button>').join('')
          : '<div class="collaboration-empty">' + escapeHtml(t('collaborationRoomsEmpty')) + '</div>';
        const collaborationBusy = collaborationConnectionState === 'creating' || collaborationConnectionState === 'joining';
        const lobbyAuthenticated = SoloMapWebview.isAccountAuthenticated(currentSettings);
        const lobbyAction = lobbyAuthenticated
          ? '<button type="button" class="collaboration-primary" data-collaboration-lobby' + (collaborationBusy ? ' disabled' : '') + '>' + escapeHtml(collaborationConnectionState === 'joining' ? t('collaborationJoining') : t('collaborationLobbyJoin')) + '</button>'
          : '<button type="button" class="collaboration-primary" data-open-account-settings>' + escapeHtml(t('collaborationOpenAccountSettings')) + '</button>';
        collaborationContent.innerHTML = '<div class="collaboration-start"><div class="collaboration-lobby-card"><span class="collaboration-lobby-copy"><span class="collaboration-lobby-title">' + escapeHtml(t('collaborationLobbyTitle')) + '</span><span class="collaboration-lobby-detail">' + escapeHtml(lobbyAuthenticated ? t('collaborationLobbyDetail') : t('collaborationLobbySignedOut')) + '</span></span>' + lobbyAction + '</div><p class="collaboration-intro">' + escapeHtml(t('collaborationIntro')) + '</p><div class="collaboration-create-row"><label class="collaboration-create-label" for="collaboration-nickname">' + escapeHtml(t('collaborationNameLabel')) + '</label><div class="collaboration-create-controls"><input id="collaboration-nickname" type="text" class="settings-input" maxlength="40" data-collaboration-nickname placeholder="' + escapeHtml(t('collaborationNamePlaceholder')) + '" value="' + escapeHtml(collaborationNickname) + '"><button type="button" class="collaboration-primary" data-collaboration-create' + (collaborationBusy ? ' disabled' : '') + '><span class="codicon codicon-live-share"></span><span>' + escapeHtml(collaborationConnectionState === 'creating' ? t('collaborationCreating') : t('collaborationCreate')) + '</span></button></div><div class="collaboration-quota-note">' + escapeHtml(collaborationQuotaLabel(collaborationExpectedTier())) + '</div></div><div class="collaboration-join-row"><label class="collaboration-create-label" for="collaboration-invite-code">' + escapeHtml(t('collaborationInviteCodeLabel')) + '</label><div class="collaboration-join-controls"><input id="collaboration-invite-code" type="text" class="settings-input" data-collaboration-invite-code autocomplete="off" spellcheck="false" placeholder="' + escapeHtml(t('collaborationInviteCodePlaceholder')) + '"><button type="button" class="collaboration-secondary" data-collaboration-join' + (collaborationBusy ? ' disabled' : '') + '>' + escapeHtml(collaborationConnectionState === 'joining' ? t('collaborationJoining') : t('collaborationJoin')) + '</button></div></div>' + (collaborationError ? '<div class="collaboration-error" role="alert">' + escapeHtml(collaborationError) + '</div>' : '') + '</div><div class="collaboration-room-list"><div class="collaboration-room-list-title">' + escapeHtml(t('collaborationRooms')) + '</div>' + roomRows + '</div>';
        const nicknameField = collaborationContent.querySelector('[data-collaboration-nickname]');
        const nicknameError = collaborationContent.querySelector('.collaboration-error');
        if (nicknameField && nicknameError && collaborationErrorCode === 'nickname_taken') {
          nicknameError.id = 'collaboration-nickname-error';
          nicknameField.setAttribute('aria-invalid', 'true');
          nicknameField.setAttribute('aria-describedby', nicknameError.id);
        }
        const lobbyButton = collaborationContent.querySelector('[data-collaboration-lobby]');
        if (lobbyButton) lobbyButton.addEventListener('click', joinCollaborationLobby);
        const accountSettingsButton = collaborationContent.querySelector('[data-open-account-settings]');
        if (accountSettingsButton) accountSettingsButton.addEventListener('click', () => {
          collaborationPanel.style.display = 'none';
          btnToggleCollaboration.classList.remove('is-active');
          settingsPanel.style.display = 'block';
        });
        const createButton = collaborationContent.querySelector('[data-collaboration-create]');
        if (createButton) createButton.addEventListener('click', createCollaborationRoom);
        const joinButton = collaborationContent.querySelector('[data-collaboration-join]');
        if (joinButton) joinButton.addEventListener('click', joinCollaborationRoom);
        const inviteInput = collaborationContent.querySelector('[data-collaboration-invite-code]');
        if (inviteInput) inviteInput.addEventListener('keydown', event => {
          if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault();
            joinCollaborationRoom();
          }
        });
        collaborationContent.querySelectorAll('[data-collaboration-open-room]').forEach(button => {
          button.addEventListener('click', () => {
            const room = collaborationRooms.find(item => item.roomId === button.getAttribute('data-collaboration-open-room'));
            if (room) void collaborationConnect(room);
          });
        });
        btnToggleCollaboration.classList.toggle('has-room', collaborationRooms.length > 0);
        return;
      }

      const room = collaborationActiveRoom;
      const isLobby = Boolean(room.isLobby);
      const statusClassName = collaborationConnectionState === 'connected' ? ' online' : (collaborationConnectionState === 'offline' || collaborationConnectionState === 'expired' ? ' error' : '');
      const ordered = [...collaborationMessages.values()].sort((left, right) => Number(left.sequence || left.createdAt) - Number(right.sequence || right.createdAt));
      const messageRows = ordered.length
        ? ordered.map(message => {
          const saved = collaborationCreatedQuickNoteIds.has(message.id);
          const expanded = collaborationExpandedMessageIds.has(message.id);
          return '<article class="collaboration-message' + (message.authorId === room.authorId ? ' mine' : '') + '"><div class="collaboration-message-head"><span class="collaboration-message-author">' + escapeHtml(message.authorName) + '</span><span class="collaboration-message-meta"><span>' + escapeHtml(new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) + '</span><button type="button" class="collaboration-message-menu" data-collaboration-message-menu="' + escapeHtml(message.id) + '" aria-expanded="' + (expanded ? 'true' : 'false') + '" title="' + escapeHtml(expanded ? t('collaborationActionsCollapse') : t('collaborationActionsExpand')) + '"><span class="codicon codicon-chevron-' + (expanded ? 'up' : 'down') + '"></span></button></span></div><div class="collaboration-message-text">' + escapeHtml(message.text) + '</div><div class="collaboration-message-actions"' + (expanded ? '' : ' hidden') + '><button type="button" class="collaboration-message-action" data-collaboration-to-solo="' + escapeHtml(message.id) + '">' + escapeHtml(t('collaborationToAgent')) + '</button><button type="button" class="collaboration-message-action" data-collaboration-quick-note="' + escapeHtml(message.id) + '"' + (saved ? ' disabled' : '') + '>' + escapeHtml(saved ? t('collaborationIdeaSaved') : t('collaborationSaveIdea')) + '</button></div></article>';
        }).join('')
        : '<div class="collaboration-empty">' + escapeHtml(t('collaborationMessageEmpty')) + '</div>';
      const canSend = collaborationConnectionState === 'connected';
      const privacyLabel = isLobby
        ? (Number(room.expiresAt || 0) - Date.now() <= 10 * 60 * 1000 ? t('collaborationLobbyEndingSoon') : t('collaborationLobbyPrivacy'))
        : t('collaborationPrivacy');
      const reconnectAction = collaborationConnectionState === 'offline'
        ? ' · <button type="button" class="collaboration-secondary" data-collaboration-reconnect>' + escapeHtml(t('collaborationConnecting')) + '</button>'
        : (isLobby && collaborationConnectionState === 'expired' ? ' · <button type="button" class="collaboration-secondary" data-collaboration-next-session>' + escapeHtml(t('collaborationLobbyNext')) + '</button>' : '');
      collaborationContent.innerHTML = '<div class="collaboration-room"><div class="collaboration-room-top"><div class="collaboration-room-status"><span class="collaboration-status-dot' + statusClassName + '"></span><span>' + escapeHtml((isLobby ? t('collaborationLobbyTitle') + ' · ' : '') + collaborationConnectionLabel()) + ' · ' + collaborationOnlineCount + ' ' + escapeHtml(t('collaborationOnline')) + ' · ' + escapeHtml(collaborationFormatRemaining(room.expiresAt) + ' ' + t('collaborationRemaining')) + '</span></div><div class="collaboration-room-actions"><button type="button" class="collaboration-secondary" data-collaboration-back title="' + escapeHtml(t('collaborationBack')) + '"><span class="codicon codicon-arrow-left"></span></button>' + (isLobby ? '' : '<button type="button" class="collaboration-secondary" data-collaboration-copy>' + escapeHtml(t('collaborationCopyInviteCode')) + '</button>') + '</div></div><div class="collaboration-messages" data-collaboration-messages>' + messageRows + '</div><div class="collaboration-compose"><textarea class="settings-input" maxlength="' + (isLobby ? '1000' : '4000') + '" rows="2" data-collaboration-message-input placeholder="' + escapeHtml(t('collaborationMessagePlaceholder')) + '"' + (canSend ? '' : ' disabled') + '></textarea><button type="button" class="collaboration-primary" data-collaboration-send' + (canSend ? '' : ' disabled') + '>' + escapeHtml(t('collaborationSend')) + '</button></div><div class="collaboration-footnote">' + escapeHtml(collaborationNotice || collaborationError || privacyLabel) + reconnectAction + '</div></div>';
      const messages = collaborationContent.querySelector('[data-collaboration-messages]');
      if (messages) messages.scrollTop = messages.scrollHeight;
      const backButton = collaborationContent.querySelector('[data-collaboration-back]');
      if (backButton) backButton.addEventListener('click', () => {
        collaborationDisconnect();
        collaborationActiveRoom = null;
        collaborationMessages.clear();
        collaborationError = '';
        collaborationNotice = '';
        renderCollaborationPanel();
      });
      const copyButton = collaborationContent.querySelector('[data-collaboration-copy]');
      if (copyButton) copyButton.addEventListener('click', () => vscode.postMessage({ command: 'collaboration.copyInviteCode', roomId: room.roomId }));
      const sendButton = collaborationContent.querySelector('[data-collaboration-send]');
      if (sendButton) sendButton.addEventListener('click', () => void sendCollaborationMessage());
      const messageInput = collaborationContent.querySelector('[data-collaboration-message-input]');
      if (messageInput) messageInput.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
          event.preventDefault();
          void sendCollaborationMessage();
        }
      });
      const reconnectButton = collaborationContent.querySelector('[data-collaboration-reconnect]');
      if (reconnectButton) reconnectButton.addEventListener('click', () => isLobby ? joinCollaborationLobby() : void collaborationConnect(room));
      const nextSessionButton = collaborationContent.querySelector('[data-collaboration-next-session]');
      if (nextSessionButton) nextSessionButton.addEventListener('click', joinCollaborationLobby);
      collaborationContent.querySelectorAll('[data-collaboration-message-menu]').forEach(button => button.addEventListener('click', () => {
        const messageId = button.getAttribute('data-collaboration-message-menu') || '';
        if (collaborationExpandedMessageIds.has(messageId)) collaborationExpandedMessageIds.delete(messageId);
        else collaborationExpandedMessageIds.add(messageId);
        renderCollaborationPanel();
      }));
      collaborationContent.querySelectorAll('[data-collaboration-to-solo]').forEach(button => button.addEventListener('click', () => bringCollaborationMessageToSolo(button.getAttribute('data-collaboration-to-solo') || '')));
      collaborationContent.querySelectorAll('[data-collaboration-quick-note]').forEach(button => button.addEventListener('click', () => createCollaborationQuickNote(button.getAttribute('data-collaboration-quick-note') || '')));
      btnToggleCollaboration.classList.add('has-room');
    }

    function mergePortfolioUpdate(existingPortfolio, incomingPortfolio, registeredProjects, updatedProjectPaths) {
      const existing = new Map((existingPortfolio || []).map(project => [project.path, project]));
      const incoming = new Map((incomingPortfolio || []).map(project => [project.path, project]));
      const registeredPaths = (registeredProjects || []).map(project => project.path).filter(Boolean);
      if (!Array.isArray(updatedProjectPaths)) {
        return registeredPaths
          .map(projectPath => incoming.get(projectPath))
          .filter(Boolean);
      }
      const updated = new Set(updatedProjectPaths);
      return registeredPaths
        .map(projectPath => updated.has(projectPath)
          ? (incoming.get(projectPath) || existing.get(projectPath))
          : (existing.get(projectPath) || incoming.get(projectPath)))
        .filter(Boolean);
    }

    function isConversationCardInteractionActive() {
      return Boolean(hoveredConversationCard || focusedConversationCard);
    }

    function isProjectComposerInteractionActive() {
      if (projectComposerComposing) return true;
      const active = document.activeElement;
      return Boolean(active && active.closest && active.closest(
        '.portfolio-card input, .portfolio-card textarea, .portfolio-card select, .portfolio-card button, .portfolio-card [contenteditable="true"], .portfolio-card [role="combobox"], .portfolio-card [role="listbox"]'
      ));
    }

    function isProjectCardActionInteractionActive() {
      return projectCardPointerInteractionActive || projectCardKeyboardInteractionActive;
    }

    function renderPortfolioFromAsyncUpdate(portfolio, selectedProjectPath, updatedProjectPath = '', preserveComposerInput = true) {
      if (isConversationCardInteractionActive() || isProjectComposerInteractionActive() || isProjectCardActionInteractionActive()) {
        const previousPath = pendingAsyncPortfolioRender && pendingAsyncPortfolioRender.updatedProjectPath;
        pendingAsyncPortfolioRender = {
          portfolio,
          selectedProjectPath,
          updatedProjectPath: pendingAsyncPortfolioRender && previousPath !== updatedProjectPath ? '' : updatedProjectPath,
          preserveComposerInput: (pendingAsyncPortfolioRender?.preserveComposerInput ?? true) && preserveComposerInput
        };
        return;
      }
      pendingAsyncPortfolioRender = null;
      renderPortfolio(portfolio, selectedProjectPath, preserveComposerInput, updatedProjectPath);
    }

    function renderPortfolioAfterAttachmentUpdate(portfolio, selectedProjectPath) {
      renderPortfolioFromAsyncUpdate(portfolio, selectedProjectPath);
    }

    function flushPendingAsyncPortfolioRender() {
      if (isConversationCardInteractionActive() || isProjectComposerInteractionActive() || isProjectCardActionInteractionActive() || !pendingAsyncPortfolioRender) return;
      const pending = pendingAsyncPortfolioRender;
      pendingAsyncPortfolioRender = null;
      renderPortfolio(pending.portfolio, pending.selectedProjectPath, pending.preserveComposerInput, pending.updatedProjectPath);
    }

    if (portfolioList) {
      portfolioList.addEventListener('pointerdown', (event) => {
        if (event.target && event.target.closest && event.target.closest('.portfolio-card')) {
          projectCardPointerInteractionActive = true;
        }
      });
      window.addEventListener('pointerup', () => {
        setTimeout(() => {
          projectCardPointerInteractionActive = false;
          flushPendingAsyncPortfolioRender();
        }, 0);
      }, true);
      window.addEventListener('pointercancel', () => {
        projectCardPointerInteractionActive = false;
        setTimeout(flushPendingAsyncPortfolioRender, 0);
      }, true);
      portfolioList.addEventListener('keydown', (event) => {
        if ((event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar')
          && event.target && event.target.closest && event.target.closest('.portfolio-card')) {
          projectCardKeyboardInteractionActive = true;
        }
      });
      window.addEventListener('keyup', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') return;
        setTimeout(() => {
          projectCardKeyboardInteractionActive = false;
          flushPendingAsyncPortfolioRender();
        }, 0);
      }, true);
      portfolioList.addEventListener('pointerover', (event) => {
        const card = event.target.closest ? event.target.closest(projectCardActionSelector) : null;
        if (card) hoveredConversationCard = card;
      });
      portfolioList.addEventListener('pointerout', (event) => {
        if (!hoveredConversationCard) return;
        const nextTarget = event.relatedTarget;
        if (nextTarget && hoveredConversationCard.contains(nextTarget)) return;
        hoveredConversationCard = null;
        setTimeout(flushPendingAsyncPortfolioRender, 0);
      });
      portfolioList.addEventListener('focusin', (event) => {
        focusedConversationCard = event.target.closest ? event.target.closest(projectCardActionSelector) : null;
      });
      portfolioList.addEventListener('focusout', () => {
        setTimeout(() => {
          const active = document.activeElement;
          focusedConversationCard = active && active.closest ? active.closest(projectCardActionSelector) : null;
          flushPendingAsyncPortfolioRender();
        }, 0);
      });
      portfolioList.addEventListener('compositionstart', (event) => {
        if (event.target && event.target.closest && event.target.closest('.portfolio-card input, .portfolio-card textarea, .portfolio-card [contenteditable="true"]')) {
          projectComposerComposing = true;
        }
      });
      portfolioList.addEventListener('compositionend', () => {
        projectComposerComposing = false;
        setTimeout(flushPendingAsyncPortfolioRender, 0);
      });
    }

    function getProjectContinueDraftKey(projectPath) {
      return 'continue:' + String(projectPath || '');
    }

    function rememberProjectConversationInput(input, rememberMode = true, persist = true) {
      if (!input) return;
      const mode = input.getAttribute('data-conversation-mode') || 'continue';
      const projectPath = input.getAttribute('data-project-path') || currentProjects.selectedProjectPath || '';
      const targetId = input.getAttribute('data-conversation-target-id') || '';
      if (rememberMode && projectPath && (mode === 'solo' || mode === 'flow')) {
        projectConversationModes[projectPath] = mode;
      }
      if (mode === 'solo') {
        projectSoloDrafts[projectPath] = input.value || '';
        if (persist) saveSidebarUiState('soloDraft', projectSoloDrafts[projectPath], projectPath || 'global');
      } else if (mode === 'flow') {
        projectContinueDrafts['flow:' + projectPath] = input.value || '';
        if (persist) saveSidebarUiState('flowDraft', projectContinueDrafts['flow:' + projectPath], projectPath || 'global');
      } else if (targetId) {
        projectContinueDrafts[targetId] = input.value || '';
        if (projectPath) {
          projectContinueDrafts[getProjectContinueDraftKey(projectPath)] = input.value || '';
          if (persist) saveSidebarUiState('continueDraft', input.value || '', projectPath);
        }
      }
    }

    function captureProjectConversationInputState() {
      const input = portfolioList && portfolioList.querySelector ? portfolioList.querySelector('[data-project-conversation-input]') : null;
      if (!input) return null;
      rememberProjectConversationInput(input, false, false);
      return {
        projectPath: input.getAttribute('data-project-path') || currentProjects.selectedProjectPath || '',
        mode: input.getAttribute('data-conversation-mode') || 'continue',
        targetId: input.getAttribute('data-conversation-target-id') || '',
        value: input.value || '',
        wasFocused: document.activeElement === input,
        selectionStart: typeof input.selectionStart === 'number' ? input.selectionStart : null,
        selectionEnd: typeof input.selectionEnd === 'number' ? input.selectionEnd : null,
        scrollTop: typeof input.scrollTop === 'number' ? input.scrollTop : 0
      };
    }

    function restoreProjectConversationInputState(state) {
      if (!state || !portfolioList || !portfolioList.querySelectorAll) return;
      const inputs = Array.from(portfolioList.querySelectorAll('[data-project-conversation-input]'));
      const input = inputs.find(candidate => (
        (candidate.getAttribute('data-project-path') || '') === state.projectPath
        && (candidate.getAttribute('data-conversation-mode') || 'continue') === state.mode
        && (candidate.getAttribute('data-conversation-target-id') || '') === state.targetId
      )) || (state.mode === 'continue' && !projectContinueNodeSelections[state.projectPath]
        ? inputs.find(candidate => (
          (candidate.getAttribute('data-project-path') || '') === state.projectPath
          && (candidate.getAttribute('data-conversation-mode') || 'continue') === 'continue'
        ))
        : null);
      if (!input) return;
      if (input.value !== state.value) {
        input.value = state.value;
        rememberProjectConversationInput(input);
      }
      if (typeof input.scrollTop === 'number') {
        input.scrollTop = state.scrollTop || 0;
      }
      if (state.wasFocused && typeof input.focus === 'function') {
        input.focus();
        if (typeof input.setSelectionRange === 'function' && state.selectionStart !== null && state.selectionEnd !== null) {
          input.setSelectionRange(state.selectionStart, state.selectionEnd);
        }
      }
    }

    const i18n = {
      zh: {
        title: 'SoloMap',
        portfolioTitle: '项目总览',
        openStrategyPyramid: '跨项目战略金字塔视图',
        globalFocusTitle: '今日安排',
        globalFocusLoading: '正在整理今日安排…',
        globalFocusNoProjects: '还没有项目，先添加一个项目，SoloMap 会为你整理今日安排。',
        globalFocusEmpty: '今天还没有明确安排，先添加或选择一个项目。',
        todaySlotUrgent: '先处理',
        todaySlotMain: '主推进',
        todaySlotClose: '收尾',
        todayReasonDelivery: '发布检查需要处理',
        todayReasonFailed: '失败环节需要收口',
        todayReasonIssue: '高优先级反馈需要处理',
        todayReasonRunning: 'Agent 正在执行，先看状态',
        todayReasonInProgress: '已经开始，今天最容易形成进展',
        todayReasonPending: '可以开始推进',
        todayReasonReview: '成果已完成，适合复盘或调整下一轮',
        todayReasonWeeklyFocus: '周一先确认本周主线',
        todayReasonFridayLearning: '周五适合收尾沉淀',
        todayReasonMonthReview: '月末适合回顾优先级和复用效果',
        todayReasonNewProject: '新项目先确认起点',
        todayReasonReusable: '已有可复用经验，推进成本更低',
        todayReasonInvestment: '最近投入最多，适合继续形成闭环',
        todayRhythmDaily: '每日自查',
        todayRhythmMonday: '周一确认主线',
        todayRhythmFriday: '周五收尾复盘',
        todayRhythmMonthEnd: '月末回顾',
        dailyReviewButton: 'Agent 审视',
        actionFix: '去救火',
        actionStatus: '看状态',
        actionStart: '开始',
        actionReview: '去复盘',
        actionFocus: '聚焦',
        otherSuggestions: '其他项目建议',
        otherConfirmations: '其他确认事项',
        dailyReviewRunning: 'Agent 正在捋今天的安排...',
        dailyReviewFailed: '审视失败，请打开运行日志查看原因。',
        dailyReviewEmpty: '还没有 Agent 审视结果。',
        dailyReviewConfirm: '需要确认',
        dailyReviewIgnore: '今天先不采用',
        onboardingKicker: '新手开始',
        onboardingTitle: '先把一个项目交给 SoloMap',
        onboardingCopy: '选择一个本地项目文件夹。SoloMap 会带你确认项目类型，然后生成第一张可推进路线图。',
        onboardingStepProject: '添加本地项目文件夹',
        onboardingStepType: '选择这个项目更像哪一类',
        onboardingStepRoadmap: '在“生成初始路线图”里输入目标，让 Agent 产出第一版路线图',
        onboardingAction: '添加第一个项目',
        installOpenCode: '安装 OpenCode',
        globalDataPath: '跨项目数据目录',
        globalDataPathPlaceholder: '例如：/home/ubuntu/project/.solomap-global',
        globalDataPathHelp: '保存跨项目组合、依赖、学习候选和指标；可填 .solomap-global 目录路径，或填其父目录。',
        reviewerCliPath: '复核 Agent',
        reviewerCliPathPlaceholder: '留空则使用主 Agent',
        reviewerCliPathHelp: '可选的副 Agent CLI，只读复核任务结果，不直接改文件。',
        collaborationReviewMode: '自动复核',
        collaborationReviewHelp: '复核会作为同一环节的一条独立对话记录。',
        reviewerSame: '跟随主 Agent',
        settingsSectionBasic: '基础',
        settingsSectionAccount: 'SoloMap 账号',
        settingsSectionAgent: 'Agent 协作',
        cognitiveEngineAgent: '模型额度来源',
        cognitiveEngineHelp: '内置 Pi Agent 使用所选 Agent CLI 的登录额度，在后台更新今日安排，不会打开终端窗口。',
        cognitiveFollowMain: '跟随主 Agent',
        settingsSectionData: '项目数据',
        settingsSectionInstructions: '默认指令',
        settingsSectionAbilities: '能力扩展',
        settingsSectionReadiness: '本地状态',
        upgradeAgentClis: '升级全部 Agent CLI',
        upgradingAgentClis: 'Agent 正在升级已安装的 Agent CLI...',
        settingsSectionAutomation: '自动化任务',
        settingsSectionTelegram: 'Telegram 聊天',
        telegramEnabled: '在 Telegram 中聊天',
        telegramOn: '开启',
        telegramOffOption: '关闭',
        telegramToken: 'Bot Token',
        telegramTokenPlaceholder: '粘贴 Bot Token',
        telegramTokenSaved: 'Bot Token 已保存；留空则保持原设置',
        telegramBound: '已绑定，直接向 Bot 发消息即可聊天',
        telegramWaiting: '等待绑定：保存后向 Bot 发消息，并在 VS Code 中确认',
        telegramOff: '尚未开启 Telegram 聊天',
        telegramUnbind: '解除绑定',
        telegramTokenRequired: '请先填写 Bot Token',
        focusTimerTitle: '时间安排',
        focusSectionTitle: '专注时间',
        closeTimePlan: '关闭时间安排',
        focusTimerMinutes: '专注分钟',
        focusTimerStart: '开始',
        focusTimerStop: '关闭',
        focusTimerIdle: '未开启',
        focusTimerRunning: '下次提醒',
        focusTimerDue: '提醒已到',
        focusTimerSaved: '专注提醒已更新',
        scheduledTasksTitle: '定时开始任务',
        scheduledTasksTarget: '新增定时会绑定 {project}',
        scheduledTasksNoProject: '先选择一个项目，定时任务会在当前项目中启动。',
        scheduledTaskTarget: '项目：{project}',
        scheduledTasksEmpty: '还没有定时任务。',
        scheduledTasksNext: '下次 {time}',
        scheduledTaskNamePlaceholder: '名称',
        scheduledTaskPromptPlaceholder: '到点发送的新任务提示词...',
        scheduledTaskRepeatDaily: '每天',
        scheduledTaskRepeatOnce: '一次',
        scheduledTaskRepeatLabel: '重复方式',
        scheduledTaskDateLabel: '执行日期',
        addScheduledTask: '新增定时',
        scheduledTaskEnabled: '开启',
        scheduledTaskDisabled: '关闭',
        scheduledTaskDelete: '删除',
        scheduledTaskOneTime: '一次性 · {time}',
        scheduledTaskReminder: '到点提醒我',
        agentTimePlannerLabel: '交给 Agent 安排',
        agentTimePlannerPlaceholder: '例如：今天 17 点前完成登录修复',
        agentTimePlannerHelp: 'Agent 会先给出安排草案，确认后再执行。',
        agentTimePlannerAction: '交给 Agent 安排',
        timePlanDraftTitle: 'Agent 安排草案',
        timePlanOwnerUser: '我',
        timePlanOwnerAgent: 'Agent',
        timePlanConfirm: '确认采用',
        timePlanConfirmed: '已确认',
        automationTask: '触发点和动作',
        automationFocusMinutes: '专注分钟',
        automationTime: '每天时间',
        automationActionNone: '不动作',
        automationActionNotify: '系统通知',
        automationActionSound: '播放声音',
        automationActionPomodoro: '番茄钟提醒',
        automationActionRetry: '重试任务',
        automationActionPrompt: '唤起新任务对话',
        automationScheduledEntry: '定时任务 · {count} 组',
        openScheduledTasks: '管理',
        automationSummaryPattern: '当前：{trigger} -> {action}',
        automationPromptPlaceholder: '触发后自动发送的新任务提示词...',
        automationTriggerCompleted: '任务完成后',
        automationTriggerFailed: '任务失败时',
        automationTriggerStopped: '手动停止时',
        automationTriggerFocus: '专注时间到',
        automationTriggerScheduled: '每天指定时间',
        proFeatureName: '战略金字塔',
        proUnlocked: '已解锁',
        proLocked: '未解锁',
        proAccountAnonymous: '未登录',
        proValidUntil: '有效期至',
        proExpirationHelp: '注：此为本地授权缓存过期时间。每次联网或执行任务时，系统都会静默刷新授权，为您顺延有效期（如购买的是年会员请放心使用）。',
        proLogin: '登录 / 升级 Pro',
        proPasteCode: '粘贴授权码',
        proAccountHelp: '登录后即可打开 Pro 功能；本地项目数据仍留在你的工作区。',
        accountName: 'SoloMap 账号',
        accountFree: '免费账号',
        accountLogin: '登录 SoloMap',
        accountLogout: '退出登录',
        proUpgrade: '升级 Pro',
        accountSignedOutHelp: '登录后可使用账号功能；本地项目数据仍留在你的工作区。',
        accountSignedInHelp: '已登录，可使用 SoloMap 免费功能。',
        accountProHelp: 'Pro 权限已生效。',
        reviewHighRisk: '高风险任务',
        reviewAll: '每次任务',
        reviewOff: '关闭',
        skillInstall: '安装技能',
        skillInstallPlaceholder: '例如：https://skills.sh/owner/repo 或 owner/repo@skill',
        skillInstallHelp: '粘贴 skills.sh 或 GitHub 技能链接，SoloMap 会安装到全局技能库。',
        installSkill: '安装技能',
        installingSkill: '正在启动安装...',
        mcpInstall: '安装连接器',
        mcpInstallPlaceholder: '例如：GitHub MCP server、npm 包名或配置片段',
        mcpInstallHelp: '粘贴 MCP 来源，SoloMap 会注册到全局能力连接器库。',
        installMcp: '安装连接器',
        installingMcp: '正在启动安装...',
        abilityManagerLabel: '能力扩展',
        abilityManagerHelp: '在这里管理已安装的技能与 MCP 连接器。',
        abilitySelectPlaceholder: '选择一个技能或 MCP 连接器...',
        abilityGroupSkills: '技能 (Skills)',
        abilityGroupConnectors: '连接器 (MCP Connectors)',
        addSkill: '➕ 新增技能...',
        addSkillDescription: '安装外部技能以扩展能力',
        addConnector: '➕ 新增连接器...',
        addConnectorDescription: '集成外部 MCP 服务生态',
        installedStatus: '已安装',
        disabledStatus: '已禁用',
        readyStatus: '已就绪',
        notInstalledStatus: '未安装',
        installingStatus: '正在安装',
        uninstallingStatus: '正在卸载',
        abilityFailedStatus: '操作失败',
        abilityFailedHelp: '上次操作未完成，请重试。',
        skillMetaPrefix: '技能路径：',
        connectorMetaPrefix: '连接器类型：',
        skillInstallInputHelp: '粘贴 skills.sh 或 GitHub 技能仓库链接。SoloMap 会将其安装到全局技能库中。',
        mcpInstallInputHelp: '粘贴 MCP 连接器源。SoloMap 将其注册为全局连接器。',
        skillInputRequired: '请先输入要安装的技能链接。',
        mcpInputRequired: '请先输入要安装的连接器源。',
        installingSkillMessage: '正在安装技能...',
        installingMcpMessage: '正在安装连接器...',
        uninstallingSkillMessage: '正在卸载技能...',
        uninstallingMcpMessage: '正在卸载连接器...',
        installingEnhancement: '正在启动安装...',
        uninstallingEnhancement: '正在启动卸载...',
        installAbility: '安装',
        upgradeAbility: '更新',
        upgradingAbilityMessage: '正在更新…',
        repairEnhancement: '修复',
        enableEnhancement: '启用',
        disableEnhancement: '禁用',
        uninstallAbility: '卸载',
        stopRun: '停止',
        collaborationTitle: '临时共创',
        collaborationOpen: '打开临时共创',
        collaborationClose: '关闭临时共创',
        collaborationLobbyTitle: '共创大厅',
        collaborationLobbyDetail: '登录用户自由加入 · 每 6 小时清空',
        collaborationLobbySignedOut: '登录后即可进入，未登录用户不能查看或发言。',
        collaborationLobbyJoin: '进入大厅',
        collaborationLoginRequired: '登录后进入',
        collaborationOpenAccountSettings: '前往设置登录',
        collaborationLoginOpening: '正在打开…',
        collaborationLobbyPrivacy: '公开大厅 · 消息服务端可见 · 每 6 小时永久清空 · 参与者不能控制 Agent',
        collaborationLobbyEndingSoon: '本轮即将结束，消息将在本轮结束时永久清空',
        collaborationLobbyNext: '进入新一轮',
        collaborationLobbyRateLimited: '发言太快，请稍后再继续。',
        collaborationLobbyJoinFailed: '暂时无法进入大厅，请重试。',
        collaborationNicknameTaken: '这个昵称已被使用，请换一个。',
        collaborationIntro: '为当前项目发起一个会自动结束的加密房间。有价值的想法可以再带回项目。',
        collaborationNameLabel: '我的昵称',
        collaborationNamePlaceholder: '参与者会看到这个昵称',
        collaborationCreate: '发起共创',
        collaborationCreating: '正在创建…',
        collaborationQuotaCatalog: '创建时会按当前账户计划载入房间额度',
        collaborationInviteCodeLabel: '加入已有共创',
        collaborationInviteCodePlaceholder: '粘贴邀请码',
        collaborationJoin: '加入',
        collaborationJoining: '正在加入…',
        collaborationInvalidInviteCode: '邀请码无效，请确认复制完整后重试。',
        collaborationRooms: '进行中的房间',
        collaborationRoomsEmpty: '还没有进行中的共创房间。',
        collaborationRoomDefault: '临时共创',
        collaborationConnecting: '正在连接',
        collaborationConnected: '已连接',
        collaborationOffline: '连接已断开',
        collaborationExpired: '房间已结束',
        collaborationOnline: '人在线',
        collaborationRemaining: '后结束',
        collaborationCopyInviteCode: '复制邀请码',
        collaborationInviteCodeCopied: '邀请码已复制',
        collaborationBack: '房间列表',
        collaborationMessagePlaceholder: '分享一个想法、问题或审计意见…',
        collaborationSend: '发送',
        collaborationMessageEmpty: '围绕一个具体问题开始交流。',
        collaborationToAgent: '带回自由研讨',
        collaborationSaveIdea: '快速新建笔记',
        collaborationIdeaSaved: '笔记已创建',
        collaborationActionsExpand: '展开消息操作',
        collaborationActionsCollapse: '收起消息操作',
        collaborationAddedToAgent: '已带回当前项目的自由研讨输入框',
        collaborationPrivacy: '端到端加密 · 密文随房间到期清理 · 远端参与者不能控制 Agent',
        collaborationProjectRequired: '请先选择一个项目。',
        collaborationCreateFailed: '暂时无法创建房间，请检查网络后重试。',
        collaborationRequestTimeout: '创建等待超时，请检查网络后重试。',
        collaborationNetworkError: '暂时无法连接共创服务，请稍后重试。',
        collaborationActiveLimit: '当前额度下已有进行中的房间，请结束或等待房间到期后再创建。',
        collaborationDailyLimit: '今天的房间创建额度已用完，登录账号可获得更高额度。',
        collaborationRateLimited: '创建得太频繁，请稍后再试。',
        collaborationDeviceLimited: '匿名设备登记过于频繁，请稍后再试。',
        collaborationCapacityReached: '匿名共创当前繁忙，登录账号仍可继续创建。',
        collaborationProtectionUnavailable: '共创保护服务暂时不可用，请稍后再试。',
        collaborationDecryptFailed: '有一条消息无法解密，已安全跳过。',
        feedback: '建议反馈',
        feedbackNotWorking: '没跑通',
        feedbackNextStep: '不懂下一步',
        feedbackFeature: '想要能力',
        feedbackPanelTitle: '反馈',
        intelligenceTitle: '智能内核',
        intelligenceClose: '关闭智能内核',
        intelligenceKicker: '和 SoloMap 聊聊',
        intelligenceIntro: '下一步，想好了吗？',
        intelligenceDescription: '说出你正在犹豫的事，先一起想清楚，再回到项目里动手。',
        intelligencePromptPriority: '帮我判断现在最该推进哪件事',
        intelligencePromptIdea: '这个想法值得现在做吗？',
        intelligencePromptBlocker: '帮我梳理一下当前的阻碍',
        intelligenceRecent: '最近对话',
        intelligencePlaceholder: '说说你现在想解决什么…',
        intelligenceInputLabel: '向智能内核提问',
        intelligenceSend: '发送',
        intelligenceThinking: '正在思考…',
        intelligenceNoRecent: '还没有对话。',
        intelligenceNewConversation: '新对话',
        intelligenceError: '暂时无法回答，请重试。',
        feedbackTitlePlaceholder: '一句话说明想反馈的问题...',
        feedbackBodyPlaceholder: '补充现象、期望结果或改进建议...',
        openFeedback: '提交到 GitHub Issue',
        globalType: '类型',
        globalReusable: '可复用线索',
        globalInvestment: '投入',
        globalLearning: '学习候选',
        globalDependencies: '阻断',
        soloPlaceholder: '说说你现在想处理的问题...',
        soloSend: '发送',
        soloAttach: '添加补充文件',
        screenshotAdded: '截图已添加',
        screenshotLabel: '截图',
        screenshotSendQueued: '图片保存后自动发送',
        screenshotReadFailed: '截图读取失败，请重新粘贴。',
        screenshotTooMany: '每次最多粘贴 10 张截图，请分次添加。',
        soloHistory: '最近一次 Solo 对话',
        noSoloConversations: '还没有 Solo 对话。',
        continueHistory: '最近一次推进',
        noContinueConversations: '还没有推进记录。',
        continueCompleted: '本次推进已结束。',
        continueWorking: 'Agent 正在执行这次推进。',
        soloCompleted: '本次 Solo 对话已结束。',
        continuationRecorded: '续聊已记录。',
        stillWorking: 'Agent 正在执行这次对话。',
        runResult: '本轮结果',
        failureLabel: '失败原因',
        agentConclusion: 'Agent 结论',
        command: '命令',
        output: '输出',
        elapsed: '已运行',
        duration: '耗时',
        changedCount: '本轮修改文件数',
        continueNative: '继续',
        continuingNative: '正在续聊…',
        filterAll: '全部',
        filterActive: '进行中',
        filterFailed: '有失败',
        filterCompleted: '已完成',
        filterFrozen: '冻结',
        projectOpen: '项目路线图',
        projectGrowth: '项目生长图',
        issueOpenGithub: '打开 Issue',
        pullRequestOpenGithub: '打开 PR',
        projectContinue: '继续推进',
        projectReviewFailure: '处理失败',
        adjustRoadmap: '调整路线图',
        preparingRoadmapAdjustment: '正在准备路线图调整…',
        adjustingRoadmap: 'Agent 正在调整路线图…',
        roadmapUpdated: '路线图已更新，下一步已同步。',
        roadmapAdjustmentFailed: '调整失败，原路线图已保留。',
        roadmapRevisionPlaceholder: '目标、优先级或方向有变化时，可以在这里补充…',
        sendRoadmapRevision: '开始调整',
        refreshProjectData: '刷新项目数据',
        refreshProjectDataDone: '已刷新',
        pinProject: '置顶项目',
        unpinProject: '取消置顶',
        checksCached: '检查缓存',
        deliverySignalAttention: '交付需处理',
        deliverySignalHealthy: '最近检查正常',
        deliverySignalRelease: '最近发布',
        securitySignalRisk: '安全需处理',
        securitySignalHealthy: '安全正常',
        foundationMissing: '基座缺失',
        foundationReady: '基座完整',
        feedbackRatingTitle: '觉得 SoloMap 挺好用？',
        feedbackRatingDesc: '给个五星好评，支持我们持续更新！',
        feedbackRatingButton: '去评五星好评',
        deliveryActionTitle: 'Action',
        deliveryActionShow: '展开',
        deliveryActionHide: '收起',
        deliveryActionOpenRun: '查看失败 Run',
        deliveryActionRefresh: '刷新交付状态',
        deliveryActionAgent: '交给 Agent 修复',
        deliveryActionRepoMissing: '还没有可用的 GitHub 交付信号。',
        deliveryActionLatestChecks: '最近 3 次检查',
        deliveryActionLatestRelease: '最近发布',
        deliveryActionLatestResult: '最近一次 Action 结果',
        deliveryActionWorkflow: '工作流',
        deliveryActionCached: '当前显示的是缓存结果。',
        deliveryActionHealthy: '最近 3 次检查没有失败。',
        deliveryActionInvestigate: '最近检查里有异常，先处理它再继续推进。',
        deliveryActionStarted: '已交给 Agent 检查并修复交付问题。',
        deliveryActionSecurity: '安全审计',
        deliveryActionFoundation: '项目基座',
        deliveryActionRunAudit: '运行安全审计',
        deliveryActionFixSecurity: '交给 Agent 修复安全风险',
        deliveryActionFixFoundation: '补齐项目基座',
        deliveryActionSecurityUnknown: '待复查',
        pullRequestActionTitle: 'Pull Requests',
        pullRequestActionOpen: '待处理 PR',
        pullRequestActionReview: '交给 Agent 审核',
        pullRequestActionClose: '关闭 PR',
        pullRequestActionStarted: '已交给 Agent 审核这个 PR。',
        pullRequestActionClosed: 'PR 已关闭。',
        deliveryActionFailureTag: '失败',
        deliveryActionTimeoutTag: '超时',
        deliveryActionRequiredTag: '需处理',
        projectModeContinue: '环节推进',
        projectModeSolo: '自由研讨',
        projectModeFlow: '自动闭环',
        flowPlaceholder: '写下你想让 Flow 自动推进完成的目标...',
        flowLocked: 'Flow 为 Pro 用户提供自动滚动执行。',
        flowUnlock: '升级 Pro',
        flowOpen: '打开 Flow',
        emptyPortfolio: '还没有已登记项目。',
        noPortfolioMatch: '当前筛选下没有项目。',
        latestUpdate: '最近更新',
        currentStage: '当前阶段',
        nextAction: '下一步',
        nextActionSubtitle: '当前最该推进',
        nextActionReasonRunning: 'Agent 正在处理这个环节，先查看运行状态。',
        nextActionReasonFailed: '这个环节失败过，优先重试或补充要求。',
        nextActionReasonInProgress: '这个环节已经开始，继续推进最容易形成闭环。',
        nextActionReasonPending: '前置环节已满足，可以开始推进。',
        nextActionReasonComplete: '所有环节已完成，可以打开大图调整路线图。',
        nextActionPlaceholder: '补充这次要 Agent 做什么...',
        nextActionSend: '发送',
        continuePlaceholder: '补充这次推进要求...',
        continueSend: '发送',
        failures: '失败',
        selected: '当前项目',
        projectSearchPlaceholder: '搜索项目名称',
        projectSearchEmpty: '没有匹配的项目',
        settingsTitle: 'SoloMap 设置',
        language: '界面语言',
        cliPath: 'Agent CLI 命令或路径',
        cliPathHelp: '填写全局安装的 CLI 命令（如 agy、codex、cursor、claude、copilot、opencode、grok）或可执行文件绝对路径。',
        globalPrompt: '全局默认提示词',
        globalPromptPlaceholder: '例如：始终保持改动范围最小，并运行最相关的验证。',
        globalPromptHelp: '会注入每一次任务对话；环节内本次补充要求优先级更高。',
        reviewGlobalPrompt: '复盘经验',
        reviewingGlobalPrompt: '复盘中...',
        reviewGlobalPromptStarted: 'Agent 已开始复盘记忆，完成后会自动更新默认指令。',
        reviewGlobalPromptUpdated: '默认指令已根据记忆复盘更新。',
        dependencies: '本地依赖状态',
        checkDependencies: '诊断',
        dependencyReady: '就绪',
        dependencyAction: '处理',
        dependencyNotChecked: '尚未检查。',
        dependencyAgent: 'Agent CLI',
        dependencyAutomation: '自动任务',
        dependencyGithub: 'GitHub 授权',
        prepareAgentAutomation: '准备 Agent',
        firstRunReadiness: '先准备一个可用 Agent',
        agentDefault: '默认',
        agentUseDefault: '设为默认',
        agentInstalled: '已安装',
        agentNotInstalled: '未安装',
        agentAutomationReady: '可连续执行',
        agentAutomationAvailable: '可准备连续执行',
        agentAutomationUnavailable: '需要手动确认',
        agentLoginTrialRequired: '登录状态将在试跑时确认',
        agentLoginAction: '登录 / 试跑',
        agentAccountLoading: '正在读取账户与额度...',
        agentAccountPlan: '套餐',
        agentAccountSignedIn: '已登录',
        agentAccountSignedOut: '登录后显示套餐与额度',
        agentAccountInCli: '打开对应 Agent 查看实时额度',
        agentAccountProviderManaged: '请在当前模型供应方账户中查看额度',
        agentAccountUnavailable: '请在对应 Agent 中查看套餐与额度',
        agentAccountError: '暂时无法读取，点击“诊断”重试',
        agentQuotaRemaining: '剩余',
        agentQuotaFiveHours: '5 小时',
        agentQuotaWeek: '一周',
        agentQuotaWindow: '额度窗口',
        agentQuotaResets: '重置',
        agentCreditsUnlimited: '积分不限量',
        agentCreditsBalance: '积分余额',
        agentImpact: 'Agent 贡献',
        impactMinutes: '工作分钟',
        impactTokens: 'Token 消耗',
        impactFiles: '改动文件',
        impactProgress: '项目推进',
        refreshAgentImpact: '刷新贡献',
        impactLoading: '正在统计贡献...',
        impactEmpty: '还没有可统计的 Agent 贡献。',
        impactRunUnit: '次',
        impactMinuteUnit: '分钟',
        impactFileUnit: '个文件',
        impactTokenUnit: 'tokens',
        openAgentInstall: '安装 Agent',
        openAgentCheck: 'Agent',
        openGithubAuth: 'GitHub',
        issues: 'Issues',
        issueOpen: '待关闭',
        issueTotal: '总数',
        issueUnavailable: '连接 GitHub 后显示 Issues。',
        issueBug: 'Bug',
        issueQuickNote: '快速笔记',
        quickIssuePlaceholder: '快速新建笔记...',
        issueFeature: '需求',
        issueDebt: '技术债',
        issueDiscussion: '讨论',
        issueDocs: '文档',
        issueComments: '评论',
        issueCreate: '新建 Issue',
        issueExpand: '展开',
        issueCollapse: '收起',
        issueTitlePlaceholder: '一句话描述问题或想法...',
        issueBodyPlaceholder: '补充背景、现象、期望结果...',
        issueCategory: '分类',
        issuePriority: '优先级',
        issueAskAgent: '交给 Agent 解决并关闭',
        issueAgentStarted: '已交给 Agent 解决这个 Issue。',
        issueClose: '关闭',
        issueCancel: '取消',
        issueSubmit: '创建',
        issueNoComments: '还没有评论。',
        issueLoading: '正在读取评论...',
        issueSynced: '已同步',
        issueCached: '缓存',
        testCli: '测试 CLI',
        save: '保存',
        chooseProject: '选择项目文件夹',
        progress: '路线图进度',
        tasks: '个任务',
        empty: '还没有路线图。请先添加项目文件夹，或在路线图中推进“生成初始路线图”环节。',
        run: '对话',
        testing: '正在测试连接...',
        connectionOk: '连接正常：',
        connectionFailed: '连接失败：',
        linkedFromSolo: '这是从 Solo 关联来的参考记录。',
        status: { Pending: '待处理', 'In Progress': '推进中', Running: '对话中', Completed: '已完成', Failed: '失败', Linked: '已关联', Recorded: '已记录' }
      },
      en: {
        title: 'SoloMap',
        portfolioTitle: 'Project Portfolio',
        openStrategyPyramid: 'Open Strategy Pyramid',
        globalFocusTitle: 'Today',
        globalFocusLoading: 'Preparing today’s plan…',
        globalFocusNoProjects: 'No projects yet. Add one and SoloMap will organize today’s plan for you.',
        globalFocusEmpty: 'No clear plan yet. Add or choose a project first.',
        todaySlotUrgent: 'Handle',
        todaySlotMain: 'Push',
        todaySlotClose: 'Close',
        todayReasonDelivery: 'Release checks need attention',
        todayReasonFailed: 'A failed step needs closure',
        todayReasonIssue: 'High-priority feedback needs attention',
        todayReasonRunning: 'The Agent is running; check status first',
        todayReasonInProgress: 'Already in motion and easiest to move forward',
        todayReasonPending: 'Ready to start',
        todayReasonReview: 'Completed work is ready for review or the next loop',
        todayReasonWeeklyFocus: 'Confirm this week’s main line first',
        todayReasonFridayLearning: 'Friday is best for closure and learning',
        todayReasonMonthReview: 'Month end is best for priority and reuse review',
        todayReasonNewProject: 'Confirm the starting point for this new project',
        todayReasonReusable: 'Reusable experience lowers today’s effort',
        todayReasonInvestment: 'Recent effort is highest; keep closing the loop',
        todayRhythmDaily: 'Daily check',
        todayRhythmMonday: 'Monday focus',
        todayRhythmFriday: 'Friday closure',
        todayRhythmMonthEnd: 'Month-end review',
        dailyReviewButton: 'Agent Review',
        actionFix: 'Fix',
        actionStatus: 'Status',
        actionStart: 'Start',
        actionReview: 'Review',
        actionFocus: 'Focus',
        otherSuggestions: 'Other Suggestions',
        otherConfirmations: 'Other Confirmations',
        dailyReviewRunning: 'Agent is reviewing today’s plan...',
        dailyReviewFailed: 'Review failed. Open the run log for details.',
        dailyReviewEmpty: 'No Agent review yet.',
        dailyReviewConfirm: 'Needs confirmation',
        dailyReviewIgnore: 'Not today',
        onboardingKicker: 'Get started',
        onboardingTitle: 'Give SoloMap one local project first',
        onboardingCopy: 'Choose a local project folder. SoloMap will ask for its type, then help create the first actionable roadmap.',
        onboardingStepProject: 'Add a local project folder',
        onboardingStepType: 'Choose what kind of project it is',
        onboardingStepRoadmap: 'Use "Generate Initial Roadmap" to describe the goal and let the Agent create the first roadmap',
        onboardingAction: 'Add first project',
        installOpenCode: 'Install OpenCode',
        globalDataPath: 'Global Data Directory',
        globalDataPathPlaceholder: 'e.g. /home/ubuntu/project/.solomap-global',
        globalDataPathHelp: 'Stores cross-project portfolio, dependencies, learning candidates, and metrics. Use the .solomap-global path or its parent directory.',
        reviewerCliPath: 'Review Agent',
        reviewerCliPathPlaceholder: 'Leave empty to use the main Agent',
        reviewerCliPathHelp: 'Optional secondary CLI for read-only review after task runs.',
        collaborationReviewMode: 'Auto Review',
        collaborationReviewHelp: 'Review runs appear as a separate conversation in the same step.',
        reviewerSame: 'Same as main Agent',
        settingsSectionBasic: 'Basics',
        settingsSectionAccount: 'SoloMap Account',
        settingsSectionAgent: 'Agent Collaboration',
        cognitiveEngineAgent: 'Model allowance source',
        cognitiveEngineHelp: 'The built-in Pi Agent uses the selected Agent CLI login allowance to update Today in the background without opening a terminal.',
        cognitiveFollowMain: 'Follow main Agent',
        settingsSectionData: 'Project Data',
        settingsSectionInstructions: 'Instructions',
        settingsSectionAbilities: 'Abilities',
        settingsSectionReadiness: 'Readiness',
        upgradeAgentClis: 'Upgrade all Agent CLIs',
        upgradingAgentClis: 'Agent is upgrading installed Agent CLIs...',
        settingsSectionAutomation: 'Automation Tasks',
        settingsSectionTelegram: 'Telegram chat',
        telegramEnabled: 'Chat in Telegram',
        telegramOn: 'On',
        telegramOffOption: 'Off',
        telegramToken: 'Bot Token',
        telegramTokenPlaceholder: 'Paste Bot Token',
        telegramTokenSaved: 'Bot Token saved; leave blank to keep it',
        telegramBound: 'Connected. Send a message to your bot to chat.',
        telegramWaiting: 'Send a message to your bot, then approve the connection in VS Code.',
        telegramOff: 'Telegram chat is off',
        telegramUnbind: 'Disconnect',
        telegramTokenRequired: 'Enter a Bot Token first',
        focusTimerTitle: 'Time plan',
        focusSectionTitle: 'Focus time',
        closeTimePlan: 'Close time plan',
        focusTimerMinutes: 'Focus minutes',
        focusTimerStart: 'Start',
        focusTimerStop: 'Stop',
        focusTimerIdle: 'Not started',
        focusTimerRunning: 'Next reminder',
        focusTimerDue: 'Reminder due',
        focusTimerSaved: 'Focus timer updated',
        scheduledTasksTitle: 'Scheduled tasks',
        scheduledTasksTarget: 'New scheduled tasks bind to {project}',
        scheduledTasksNoProject: 'Choose a project first. Scheduled tasks run in the current project.',
        scheduledTaskTarget: 'Project: {project}',
        scheduledTasksEmpty: 'No scheduled tasks yet.',
        scheduledTasksNext: 'Next {time}',
        scheduledTaskNamePlaceholder: 'Name',
        scheduledTaskPromptPlaceholder: 'Prompt to send at this time...',
        scheduledTaskRepeatDaily: 'Daily',
        scheduledTaskRepeatOnce: 'One-time',
        scheduledTaskRepeatLabel: 'Repeat',
        scheduledTaskDateLabel: 'Run date',
        addScheduledTask: 'Add scheduled task',
        scheduledTaskEnabled: 'On',
        scheduledTaskDisabled: 'Off',
        scheduledTaskDelete: 'Delete',
        scheduledTaskOneTime: 'One-time · {time}',
        scheduledTaskReminder: 'Remind me when due',
        agentTimePlannerLabel: 'Let Agent arrange it',
        agentTimePlannerPlaceholder: 'For example: finish the login fix before 5 PM',
        agentTimePlannerHelp: 'Agent will propose a plan for your confirmation first.',
        agentTimePlannerAction: 'Let Agent arrange it',
        timePlanDraftTitle: 'Agent draft',
        timePlanOwnerUser: 'Me',
        timePlanOwnerAgent: 'Agent',
        timePlanConfirm: 'Confirm plan',
        timePlanConfirmed: 'Confirmed',
        automationTask: 'Trigger and action',
        automationFocusMinutes: 'Focus minutes',
        automationTime: 'Daily time',
        automationActionNone: 'No action',
        automationActionNotify: 'System notification',
        automationActionSound: 'Play sound',
        automationActionPomodoro: 'Pomodoro reminder',
        automationActionRetry: 'Retry task',
        automationActionPrompt: 'Start new task conversation',
        automationScheduledEntry: 'Scheduled tasks · {count}',
        openScheduledTasks: 'Manage',
        automationSummaryPattern: 'Current: {trigger} -> {action}',
        automationPromptPlaceholder: 'Prompt to auto-send after this trigger...',
        automationTriggerCompleted: 'After completion',
        automationTriggerFailed: 'When failed',
        automationTriggerStopped: 'When stopped',
        automationTriggerFocus: 'Focus time',
        automationTriggerScheduled: 'Daily time',
        proFeatureName: 'Strategy Pyramid',
        proUnlocked: 'Unlocked',
        proLocked: 'Locked',
        proAccountAnonymous: 'Not signed in',
        proValidUntil: 'Valid until',
        proExpirationHelp: 'Note: This is the local authorization cache expiration. The system will automatically and silently refresh the authorization to extend this date whenever you are online.',
        proLogin: 'Sign in / Upgrade Pro',
        proPasteCode: 'Paste authorization code',
        proAccountHelp: 'Sign in to open Pro features; local project data stays in your workspace.',
        accountName: 'SoloMap Account',
        accountFree: 'Free account',
        accountLogin: 'Sign in to SoloMap',
        accountLogout: 'Sign out',
        proUpgrade: 'Upgrade to Pro',
        accountSignedOutHelp: 'Sign in to use account features; local project data stays in your workspace.',
        accountSignedInHelp: 'Signed in with access to SoloMap free features.',
        accountProHelp: 'Your Pro access is active.',
        reviewHighRisk: 'High-risk tasks',
        reviewAll: 'Every task',
        reviewOff: 'Off',
        skillInstall: 'Install Skill',
        skillInstallPlaceholder: 'e.g. https://skills.sh/owner/repo or owner/repo@skill',
        skillInstallHelp: 'Paste a skills.sh or GitHub skill link. SoloMap installs it into the global skill library.',
        installSkill: 'Install Skill',
        installingSkill: 'Starting install...',
        mcpInstall: 'Install Connector',
        mcpInstallPlaceholder: 'e.g. GitHub MCP server, npm package, or config snippet',
        mcpInstallHelp: 'Paste an MCP source. SoloMap registers it in the global connector library.',
        installMcp: 'Install Connector',
        installingMcp: 'Starting install...',
        abilityManagerLabel: 'Ability Extensions',
        abilityManagerHelp: 'Manage installed skills and MCP connectors here.',
        abilitySelectPlaceholder: 'Select a skill or MCP connector...',
        abilityGroupSkills: 'Skills',
        abilityGroupConnectors: 'MCP Connectors',
        addSkill: '➕ Add Skill...',
        addSkillDescription: 'Install an external skill to extend SoloMap.',
        addConnector: '➕ Add Connector...',
        addConnectorDescription: 'Connect an external MCP service.',
        installedStatus: 'Installed',
        disabledStatus: 'Disabled',
        readyStatus: 'Ready',
        notInstalledStatus: 'Not installed',
        installingStatus: 'Installing',
        uninstallingStatus: 'Uninstalling',
        abilityFailedStatus: 'Action failed',
        abilityFailedHelp: 'The last action did not complete. Try again.',
        skillMetaPrefix: 'Skill path: ',
        connectorMetaPrefix: 'Connector type: ',
        skillInstallInputHelp: 'Paste a skills.sh or GitHub skill repository link. SoloMap installs it into the global skill library.',
        mcpInstallInputHelp: 'Paste an MCP connector source. SoloMap registers it as a global connector.',
        skillInputRequired: 'Enter a skill link before installing.',
        mcpInputRequired: 'Enter a connector source before installing.',
        installingSkillMessage: 'Installing skill...',
        installingMcpMessage: 'Installing connector...',
        uninstallingSkillMessage: 'Uninstalling skill...',
        uninstallingMcpMessage: 'Uninstalling connector...',
        installingEnhancement: 'Starting install...',
        uninstallingEnhancement: 'Starting uninstall...',
        installAbility: 'Install',
        upgradeAbility: 'Update',
        upgradingAbilityMessage: 'Updating…',
        repairEnhancement: 'Repair',
        enableEnhancement: 'Enable',
        disableEnhancement: 'Disable',
        uninstallAbility: 'Uninstall',
        stopRun: 'Stop',
        collaborationTitle: 'Quick co-create',
        collaborationOpen: 'Open quick co-create',
        collaborationClose: 'Close quick co-create',
        collaborationLobbyTitle: 'Co-create lobby',
        collaborationLobbyDetail: 'Open to signed-in users · cleared every 6 hours',
        collaborationLobbySignedOut: 'Sign in to enter. Signed-out users cannot read or post messages.',
        collaborationLobbyJoin: 'Enter lobby',
        collaborationLoginRequired: 'Sign in to enter',
        collaborationOpenAccountSettings: 'Sign in from Settings',
        collaborationLoginOpening: 'Opening…',
        collaborationLobbyPrivacy: 'Public lobby · server-visible messages · permanently cleared every 6 hours · participants cannot control the Agent',
        collaborationLobbyEndingSoon: 'This session is ending soon. Messages will be permanently cleared when it ends.',
        collaborationLobbyNext: 'Enter new session',
        collaborationLobbyRateLimited: 'You are posting too quickly. Continue in a moment.',
        collaborationLobbyJoinFailed: 'The lobby is unavailable right now. Try again.',
        collaborationNicknameTaken: 'That nickname is already in use. Choose another.',
        collaborationIntro: 'Start an encrypted room that ends automatically. Useful ideas can move back into the project.',
        collaborationNameLabel: 'Your name',
        collaborationNamePlaceholder: 'Other participants will see this name',
        collaborationCreate: 'Start room',
        collaborationCreating: 'Creating…',
        collaborationQuotaCatalog: 'Room limits are loaded from your current account plan when you start one',
        collaborationInviteCodeLabel: 'Join an existing room',
        collaborationInviteCodePlaceholder: 'Paste invite code',
        collaborationJoin: 'Join',
        collaborationJoining: 'Joining…',
        collaborationInvalidInviteCode: 'That invite code is invalid. Copy the complete code and try again.',
        collaborationRooms: 'Active rooms',
        collaborationRoomsEmpty: 'No active co-create rooms yet.',
        collaborationRoomDefault: 'Quick co-create',
        collaborationConnecting: 'Connecting',
        collaborationConnected: 'Connected',
        collaborationOffline: 'Disconnected',
        collaborationExpired: 'Room ended',
        collaborationOnline: 'online',
        collaborationRemaining: 'remaining',
        collaborationCopyInviteCode: 'Copy invite code',
        collaborationInviteCodeCopied: 'Invite code copied',
        collaborationBack: 'Room list',
        collaborationMessagePlaceholder: 'Share an idea, question, or review note…',
        collaborationSend: 'Send',
        collaborationMessageEmpty: 'Start with one concrete question.',
        collaborationToAgent: 'Bring to Solo',
        collaborationSaveIdea: 'Create quick note',
        collaborationIdeaSaved: 'Note created',
        collaborationActionsExpand: 'Show message actions',
        collaborationActionsCollapse: 'Hide message actions',
        collaborationAddedToAgent: 'Brought back to the current project Solo draft',
        collaborationPrivacy: 'End-to-end encrypted · ciphertext is cleared when the room ends · participants cannot control the Agent',
        collaborationProjectRequired: 'Choose a project first.',
        collaborationCreateFailed: 'The room could not be created. Check the connection and try again.',
        collaborationRequestTimeout: 'Room creation timed out. Check the connection and try again.',
        collaborationNetworkError: 'The co-create service could not be reached. Try again shortly.',
        collaborationActiveLimit: 'Your current allowance already has an active room. End it or wait for it to expire before creating another.',
        collaborationDailyLimit: 'Today’s room allowance is used up. Sign in for a higher allowance.',
        collaborationRateLimited: 'Rooms are being created too quickly. Try again shortly.',
        collaborationDeviceLimited: 'Anonymous device registration is too frequent. Try again shortly.',
        collaborationCapacityReached: 'Anonymous co-create is busy right now. Signed-in accounts can still create rooms.',
        collaborationProtectionUnavailable: 'Co-create protection is temporarily unavailable. Try again shortly.',
        collaborationDecryptFailed: 'One message could not be decrypted and was skipped safely.',
        feedback: 'Feedback',
        feedbackNotWorking: 'Not working',
        feedbackNextStep: 'Next step unclear',
        feedbackFeature: 'Feature request',
        feedbackPanelTitle: 'Feedback',
        intelligenceTitle: 'Intelligence',
        intelligenceClose: 'Close intelligence',
        intelligenceKicker: 'Talk with SoloMap',
        intelligenceIntro: 'What would you like to think through?',
        intelligenceDescription: 'Explore a decision, then return to your project when you are ready to act.',
        intelligencePromptPriority: 'Help me decide what to do next',
        intelligencePromptIdea: 'Is this idea worth doing now?',
        intelligencePromptBlocker: 'Help me understand what is blocking me',
        intelligenceRecent: 'Recent conversations',
        intelligencePlaceholder: 'What are you working through?',
        intelligenceInputLabel: 'Ask intelligence',
        intelligenceSend: 'Send',
        intelligenceThinking: 'Thinking…',
        intelligenceNoRecent: 'No conversations yet.',
        intelligenceNewConversation: 'New conversation',
        intelligenceError: 'Could not answer yet. Try again.',
        feedbackTitlePlaceholder: 'Summarize the issue or idea...',
        feedbackBodyPlaceholder: 'Add what happened, what you expected, or the suggestion...',
        openFeedback: 'Open GitHub Issue',
        globalType: 'Type',
        globalReusable: 'Reusable signals',
        globalInvestment: 'Effort',
        globalLearning: 'Learning candidates',
        globalDependencies: 'Blockers',
        soloPlaceholder: 'Describe what you want to handle...',
        soloSend: 'Send',
        soloAttach: 'Attach files',
        screenshotAdded: 'Screenshot added',
        screenshotLabel: 'Screenshot',
        screenshotSendQueued: 'Sending after the image is saved',
        screenshotReadFailed: 'The screenshot could not be read. Paste it again.',
        screenshotTooMany: 'Paste up to 10 screenshots at a time.',
        soloHistory: 'Latest Solo conversation',
        noSoloConversations: 'No Solo conversations yet.',
        continueHistory: 'Latest run',
        noContinueConversations: 'No runs yet.',
        continueCompleted: 'This run has finished.',
        continueWorking: 'The Agent is running this step.',
        soloCompleted: 'This Solo conversation has finished.',
        continuationRecorded: 'Continuation recorded.',
        stillWorking: 'The Agent is running this conversation.',
        runResult: 'Run result',
        failureLabel: 'Failure reason',
        agentConclusion: 'Agent conclusion',
        command: 'Command',
        output: 'Output',
        elapsed: 'Elapsed',
        duration: 'Duration',
        changedCount: 'Files changed in this run',
        continueNative: 'Continue',
        continuingNative: 'Continuing…',
        filterAll: 'All',
        filterActive: 'Active',
        filterFailed: 'Failed',
        filterCompleted: 'Done',
        filterFrozen: 'Frozen',
        projectOpen: 'Open Roadmap',
        projectGrowth: 'Project Growth',
        issueOpenGithub: 'Open Issue',
        pullRequestOpenGithub: 'Open PR',
        projectContinue: 'Continue',
        projectReviewFailure: 'Review Failure',
        adjustRoadmap: 'Adjust roadmap',
        preparingRoadmapAdjustment: 'Preparing roadmap adjustment…',
        adjustingRoadmap: 'Agent is adjusting the roadmap…',
        roadmapUpdated: 'Roadmap updated. The next step is now current.',
        roadmapAdjustmentFailed: 'Adjustment failed. The previous roadmap was kept.',
        roadmapRevisionPlaceholder: 'Optionally add a change in goal, priority, or direction…',
        sendRoadmapRevision: 'Adjust',
        refreshProjectData: 'Refresh project data',
        refreshProjectDataDone: 'Refreshed',
        pinProject: 'Pin project',
        unpinProject: 'Unpin project',
        checksCached: 'Checks cached',
        deliverySignalAttention: 'Delivery needs attention',
        deliverySignalHealthy: 'Checks look healthy',
        deliverySignalRelease: 'Latest release',
        securitySignalRisk: 'Security needs attention',
        securitySignalHealthy: 'Security healthy',
        foundationMissing: 'Foundation missing',
        foundationReady: 'Foundation ready',
        feedbackRatingTitle: 'Loving SoloMap?',
        feedbackRatingDesc: 'Give us a 5-star rating on the marketplace to support our updates!',
        feedbackRatingButton: 'Rate on Marketplace',
        deliveryActionTitle: 'Action',
        deliveryActionShow: 'Expand',
        deliveryActionHide: 'Collapse',
        deliveryActionOpenRun: 'Open failed run',
        deliveryActionRefresh: 'Refresh delivery',
        deliveryActionAgent: 'Let Agent fix it',
        deliveryActionRepoMissing: 'No GitHub delivery signal is available yet.',
        deliveryActionLatestChecks: 'Latest 3 checks',
        deliveryActionLatestRelease: 'Latest release',
        deliveryActionLatestResult: 'Latest action result',
        deliveryActionWorkflow: 'Workflow',
        deliveryActionCached: 'The current delivery state is from cache.',
        deliveryActionHealthy: 'The latest 3 checks have no failures.',
        deliveryActionInvestigate: 'A recent delivery check failed. Resolve it before pushing forward.',
        deliveryActionStarted: 'Asked the Agent to inspect and fix the delivery issue.',
        deliveryActionSecurity: 'Security audit',
        deliveryActionFoundation: 'Project foundation',
        deliveryActionRunAudit: 'Run security audit',
        deliveryActionFixSecurity: 'Ask Agent to fix security risk',
        deliveryActionFixFoundation: 'Complete project foundation',
        deliveryActionSecurityUnknown: 'Awaiting verification',
        pullRequestActionTitle: 'Pull Requests',
        pullRequestActionOpen: 'Open PRs',
        pullRequestActionReview: 'Ask Agent to review',
        pullRequestActionClose: 'Close PR',
        pullRequestActionStarted: 'Asked the Agent to review this PR.',
        pullRequestActionClosed: 'PR closed.',
        deliveryActionFailureTag: 'Failed',
        deliveryActionTimeoutTag: 'Timed out',
        deliveryActionRequiredTag: 'Needs action',
        projectModeContinue: 'Step Progress',
        projectModeSolo: 'Free Work',
        projectModeFlow: 'Auto Loop',
        flowPlaceholder: 'Describe the goal you want Flow to drive to completion...',
        flowLocked: 'Flow automatic execution is available for Pro users.',
        flowUnlock: 'Upgrade Pro',
        flowOpen: 'Open Flow',
        emptyPortfolio: 'No registered projects yet.',
        noPortfolioMatch: 'No projects match this filter.',
        latestUpdate: 'Updated',
        currentStage: 'Stage',
        nextAction: 'Next',
        nextActionSubtitle: 'Current focus',
        nextActionReasonRunning: 'The Agent is already working on this step. Check the running state first.',
        nextActionReasonFailed: 'This step failed before. Retry it with clearer guidance.',
        nextActionReasonInProgress: 'This step is already in motion. Continue it to close the loop.',
        nextActionReasonPending: 'Dependencies are ready. This is the next step to start.',
        nextActionReasonComplete: 'All steps are complete. Open the roadmap to revise the next loop.',
        nextActionPlaceholder: 'Add guidance for this Agent run...',
        nextActionSend: 'Send',
        continuePlaceholder: 'Add guidance for this run...',
        continueSend: 'Send',
        failures: 'Failures',
        selected: 'Current project',
        projectSearchPlaceholder: 'Search projects',
        projectSearchEmpty: 'No matching projects',
        settingsTitle: 'SoloMap Settings',
        language: 'Language',
        cliPath: 'CLI Command or Path',
        cliPathHelp: 'Name of a globally installed CLI such as agy, codex, cursor, claude, copilot, opencode, or grok, or an absolute executable path.',
        globalPrompt: 'Default Agent Instructions',
        globalPromptPlaceholder: 'e.g. Keep changes minimal and run the narrowest relevant test.',
        globalPromptHelp: 'Injected into every task conversation; current conversation guidance takes priority.',
        reviewGlobalPrompt: 'Review experience',
        reviewingGlobalPrompt: 'Reviewing...',
        reviewGlobalPromptStarted: 'The Agent is reviewing memory and will update the default instructions when finished.',
        reviewGlobalPromptUpdated: 'Default instructions updated from the memory review.',
        dependencies: 'Local readiness',
        checkDependencies: 'Diagnose',
        dependencyReady: 'Ready',
        dependencyAction: 'Action',
        dependencyNotChecked: 'Not checked yet.',
        dependencyAgent: 'Agent CLI',
        dependencyAutomation: 'Task automation',
        dependencyGithub: 'GitHub authorization',
        prepareAgentAutomation: 'Prepare Agent',
        firstRunReadiness: 'Prepare one usable Agent first',
        agentDefault: 'Default',
        agentUseDefault: 'Use default',
        agentInstalled: 'Installed',
        agentNotInstalled: 'Not installed',
        agentAutomationReady: 'Can run tasks',
        agentAutomationAvailable: 'Can be prepared',
        agentAutomationUnavailable: 'Needs manual confirmation',
        agentLoginTrialRequired: 'Sign-in is confirmed on trial run',
        agentLoginAction: 'Sign in / test',
        agentAccountLoading: 'Reading account and usage...',
        agentAccountPlan: 'Plan',
        agentAccountSignedIn: 'Signed in',
        agentAccountSignedOut: 'Sign in to show plan and usage',
        agentAccountInCli: 'Open the Agent to view live usage',
        agentAccountProviderManaged: 'View usage in your current model provider account',
        agentAccountUnavailable: 'View plan and usage in the Agent',
        agentAccountError: 'Could not load usage. Select Diagnose to retry.',
        agentQuotaRemaining: 'remaining',
        agentQuotaFiveHours: '5 hours',
        agentQuotaWeek: '1 week',
        agentQuotaWindow: 'usage window',
        agentQuotaResets: 'resets',
        agentCreditsUnlimited: 'Unlimited credits',
        agentCreditsBalance: 'Credit balance',
        agentImpact: 'Agent Impact',
        impactMinutes: 'Minutes',
        impactTokens: 'Tokens used',
        impactFiles: 'Files changed',
        impactProgress: 'Project progress',
        refreshAgentImpact: 'Refresh Impact',
        impactLoading: 'Collecting impact...',
        impactEmpty: 'No Agent impact recorded yet.',
        impactRunUnit: 'runs',
        impactMinuteUnit: 'min',
        impactFileUnit: 'files',
        impactTokenUnit: 'tokens',
        openAgentInstall: 'Install Agent',
        openAgentCheck: 'Agent',
        openGithubAuth: 'GitHub',
        issues: 'Issues',
        issueOpen: 'Open',
        issueTotal: 'Total',
        issueUnavailable: 'Connect GitHub to show Issues.',
        issueBug: 'Bug',
        issueQuickNote: 'Quick Note',
        quickIssuePlaceholder: 'Quick new note...',
        issueFeature: 'Feature',
        issueDebt: 'Tech debt',
        issueDiscussion: 'Discussion',
        issueDocs: 'Docs',
        issueComments: 'comments',
        issueCreate: 'New Issue',
        issueExpand: 'Expand',
        issueCollapse: 'Collapse',
        issueTitlePlaceholder: 'Summarize the issue or idea...',
        issueBodyPlaceholder: 'Add context, observed behavior, and expected outcome...',
        issueCategory: 'Category',
        issuePriority: 'Priority',
        issueAskAgent: 'Ask Agent to resolve and close',
        issueAgentStarted: 'Asked the Agent to resolve this Issue.',
        issueClose: 'Close',
        issueCancel: 'Cancel',
        issueSubmit: 'Create',
        issueNoComments: 'No comments yet.',
        issueLoading: 'Loading comments...',
        issueSynced: 'Synced',
        issueCached: 'Cached',
        testCli: 'Test CLI',
        save: 'Save',
        chooseProject: 'Choose project folder',
        progress: 'Roadmap Sync Progress',
        tasks: 'Tasks',
        empty: 'No roadmap yet. Add a project folder, or run the "Generate Initial Roadmap" step first.',
        run: 'Run',
        testing: 'Testing connection...',
        connectionOk: 'Connection OK: ',
        connectionFailed: 'Connection Failed: ',
        linkedFromSolo: 'This is a reference linked from Solo.',
        status: { Pending: 'Pending', 'In Progress': 'In Progress', Running: 'Running', Completed: 'Completed', Failed: 'Failed', Linked: 'Linked', Recorded: 'Recorded' }
      }
    };

    function t(key) {
      return i18n[currentLanguage][key] || i18n.en[key] || key;
    }

    function statusText(status) {
      return (i18n[currentLanguage].status || {})[status] || status;
    }

    function conversationStatusText(status) {
      if (status === 'Completed') {
        return currentLanguage === 'zh' ? '已结束' : 'Finished';
      }
      return statusText(status);
    }

    function conversationStatusKey(status) {
      const value = String(status || '').trim();
      return value || 'Completed';
    }

    function setText(id, value) {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    }

    function resetProjectScopedState(projectPath, clearNodes) {
      if (activeProjectPath) sidebarProjectInteractionStates.set(activeProjectPath, currentSidebarInteractionState());
      activeProjectPath = projectPath || '';
      lastNodesMessage = '';
      issueDraftTitle = '';
      issueDraftBody = '';
      issueDraftCategory = '';
      issueDraftPriority = '';
      quickIssueDraftTitle = '';
      expandedIssueNumber = 0;
      issueDetails = null;
      issueDetailsRequestId = '';
      issuePanelExpanded = false;
      deliveryActionPanelExpanded = false;
      issueFormOpen = false;
      issueActionMessage = '';
      deliveryActionMessage = '';
      expandedRoadmapRevisionProjectPath = '';
      for (const value of [roadmapRevisionDrafts, projectContinueNodeSelections, projectConversationModes,
        projectConversationAgentSelections, projectConversationModelSelections, projectContinueFiles,
        projectSoloFiles, projectSoloDrafts, projectContinueDrafts, sidebarExpandedConversations,
        sidebarLogsExpandedConversations]) Object.keys(value).forEach(key => delete value[key]);
      intelligenceDrafts.clear();
      collaborationExpandedMessageIds.clear();
      intelligenceView = 'home';
      intelligenceConversationId = '';
      const remembered = sidebarProjectInteractionStates.get(activeProjectPath) || {};
      issueDraftTitle = remembered.issueDraftTitle || '';
      issueDraftBody = remembered.issueDraftBody || '';
      issueDraftCategory = remembered.issueDraftCategory || '';
      issueDraftPriority = remembered.issueDraftPriority || '';
      quickIssueDraftTitle = remembered.quickIssueDraftTitle || '';
      expandedIssueNumber = Number(remembered.expandedIssueNumber || 0);
      issuePanelExpanded = remembered.issuePanelExpanded === true;
      deliveryActionPanelExpanded = remembered.deliveryActionPanelExpanded === true;
      issueFormOpen = remembered.issueFormOpen === true;
      const source = projectSourceState(activeProjectPath);
      source.expanded = remembered.sourcePanelExpanded === true || source.expanded;
      source.search = typeof remembered.sourceSearch === 'string' ? remembered.sourceSearch : source.search;
      source.createOpen = remembered.sourceCreateOpen === true || source.createOpen;
      source.createDraft = typeof remembered.sourceCreateDraft === 'string' ? remembered.sourceCreateDraft : source.createDraft;
      Object.assign(roadmapRevisionDrafts, remembered.roadmapRevisionDrafts || {});
      Object.assign(projectContinueNodeSelections, remembered.projectContinueNodeSelections || {});
      Object.assign(projectConversationModes, remembered.projectConversationModes || {});
      Object.assign(projectConversationAgentSelections, remembered.projectConversationAgentSelections || {});
      Object.assign(projectConversationModelSelections, remembered.projectConversationModelSelections || {});
      Object.assign(projectContinueFiles, remembered.projectContinueFiles || {});
      Object.assign(projectSoloFiles, remembered.projectSoloFiles || {});
      Object.assign(projectSoloDrafts, remembered.projectSoloDrafts || {});
      Object.assign(projectContinueDrafts, remembered.projectContinueDrafts || {});
      Object.entries(remembered.intelligenceDrafts || {}).forEach(([key, value]) => intelligenceDrafts.set(key, String(value || '')));
      Object.assign(sidebarExpandedConversations, remembered.sidebarExpandedConversations || {});
      Object.assign(sidebarLogsExpandedConversations, remembered.sidebarLogsExpandedConversations || {});
      Object.entries(remembered.collaborationExpandedMessageIds || {}).forEach(([id, expanded]) => { if (expanded) collaborationExpandedMessageIds.add(id); });
      intelligenceView = remembered.intelligenceView || 'home';
      intelligenceConversationId = remembered.intelligenceConversationId || '';
      if (clearNodes) {
        currentNodes = [];
      }
    }

    function shouldRefreshSidebarProjectData(projectPath, cache, force) {
      const key = String(projectPath || '');
      if (!key) return false;
      if (force) return true;
      const lastRequestedAt = Number(cache[key] || 0);
      return !lastRequestedAt || Date.now() - lastRequestedAt > sidebarConversationRefreshTtlMs;
    }

    function requestSidebarProjectConversationSnapshot(projectPath, force = false) {
      const key = String(projectPath || '');
      const refreshSolo = shouldRefreshSidebarProjectData(key, sidebarSoloConversationRequestedAt, force);
      const refreshProject = shouldRefreshSidebarProjectData(key, sidebarProjectConversationRequestedAt, force);
      if (!refreshSolo && !refreshProject) return;
      const requestedAt = Date.now();
      sidebarSoloConversationRequestedAt[key] = requestedAt;
      sidebarProjectConversationRequestedAt[key] = requestedAt;
      sidebarProjectConversationRequested[key] = true;
      vscode.postMessage({ command: 'conversation.getProjectSnapshot', projectPath: key, force });
    }

    function applyLanguage() {
      setText('sidebar-title', t('title'));
      setText('portfolio-title', t('portfolioTitle'));
      btnToggleSettings.title = t('settingsTitle');
      if (btnToggleFocusTimer) btnToggleFocusTimer.title = t('focusTimerTitle');
      if (btnToggleCollaboration) {
        btnToggleCollaboration.title = t('collaborationOpen');
        btnToggleCollaboration.setAttribute('aria-label', t('collaborationOpen'));
      }
      if (btnCloseCollaboration) {
        btnCloseCollaboration.title = t('collaborationClose');
        btnCloseCollaboration.setAttribute('aria-label', t('collaborationClose'));
      }
      if (btnCloseFocusTimer) {
        btnCloseFocusTimer.title = t('closeTimePlan');
        btnCloseFocusTimer.setAttribute('aria-label', t('closeTimePlan'));
      }
      btnToggleIntelligence.title = t('intelligenceTitle');
      btnToggleIntelligence.setAttribute('aria-label', t('intelligenceTitle'));
      btnCloseIntelligence.setAttribute('aria-label', t('intelligenceClose'));
      btnIntelligenceBack.setAttribute('aria-label', t('intelligenceRecent'));
      btnIntelligenceNew.setAttribute('aria-label', t('intelligenceNewConversation'));
      btnAddProject.title = t('chooseProject');
      setText('focus-timer-title', t('focusTimerTitle'));
      setText('collaboration-title', t('collaborationTitle'));
      setText('focus-section-title', t('focusSectionTitle'));
      setText('label-focus-timer-minutes', t('focusTimerMinutes'));
      setText('text-start-focus-timer', t('focusTimerStart'));
      setText('text-stop-focus-timer', t('focusTimerStop'));
      setText('scheduled-tasks-title', t('scheduledTasksTitle'));
      setText('text-add-scheduled-task', t('addScheduledTask'));
      if (scheduledTaskTitleInput) scheduledTaskTitleInput.placeholder = t('scheduledTaskNamePlaceholder');
      if (scheduledTaskPromptInput) scheduledTaskPromptInput.placeholder = t('scheduledTaskPromptPlaceholder');
      if (scheduledTaskKindInput) {
        scheduledTaskKindInput.setAttribute('aria-label', t('scheduledTaskRepeatLabel'));
        scheduledTaskKindInput.textContent = scheduledTaskKindInput.dataset.value === 'once' ? t('scheduledTaskRepeatOnce') : t('scheduledTaskRepeatDaily');
      }
      if (scheduledTaskDateInput) scheduledTaskDateInput.setAttribute('aria-label', t('scheduledTaskDateLabel'));
      setText('agent-time-planner-title', t('agentTimePlannerLabel'));
      setText('agent-time-planner-help', t('agentTimePlannerHelp'));
      setText('text-agent-time-planner', t('agentTimePlannerAction'));
      if (agentTimePlannerInput) agentTimePlannerInput.placeholder = t('agentTimePlannerPlaceholder');
      renderTimePlanDrafts(currentTimePlans);
      updateScheduledTasksTarget();
      setText('feedback-title', t('feedbackPanelTitle'));
      setText('intelligence-title', t('intelligenceTitle'));
      setText('intelligence-kicker', t('intelligenceKicker'));
      setText('intelligence-intro', t('intelligenceIntro'));
      setText('intelligence-description', t('intelligenceDescription'));
      setText('intelligence-prompt-priority', t('intelligencePromptPriority'));
      setText('intelligence-prompt-idea', t('intelligencePromptIdea'));
      setText('intelligence-prompt-blocker', t('intelligencePromptBlocker'));
      setText('intelligence-recent-title', t('intelligenceRecent'));
      intelligenceInput.placeholder = t('intelligencePlaceholder');
      intelligenceInput.setAttribute('aria-label', t('intelligenceInputLabel'));
      intelligenceSend.setAttribute('aria-label', t('intelligenceSend'));
      setText('feedback-type-not-working', t('feedbackNotWorking'));
      setText('text-rating-title', t('feedbackRatingTitle'));
      setText('text-rating-desc', t('feedbackRatingDesc'));
      setText('text-rate-btn', t('feedbackRatingButton'));
      setText('feedback-type-next-step', t('feedbackNextStep'));
      setText('feedback-type-feature', t('feedbackFeature'));
      setText('settings-title', t('settingsTitle'));
      setText('label-language', t('language'));
      setText('label-cli-path', t('cliPath'));
      setText('help-cli-path', t('cliPathHelp'));
      setText('label-opencode-provider', currentLanguage === 'zh' ? 'OpenCode 供应商' : 'OpenCode Provider');
      setText('label-opencode-api-key', 'API Key');
      if (settingOpenCodeApiKey) settingOpenCodeApiKey.placeholder = currentLanguage === 'zh' ? '粘贴新的 API Key' : 'Paste a new API key';
      if (btnToggleOpenCodeApiKey) {
        const reveal = settingOpenCodeApiKey && settingOpenCodeApiKey.type === 'password';
        btnToggleOpenCodeApiKey.setAttribute('aria-label', currentLanguage === 'zh' ? (reveal ? '显示 API Key' : '隐藏 API Key') : (reveal ? 'Show API key' : 'Hide API key'));
        btnToggleOpenCodeApiKey.setAttribute('title', btnToggleOpenCodeApiKey.getAttribute('aria-label'));
      }
      renderOpenCodeApiKeyStatus();
      setText('label-agent-model', currentLanguage === 'zh' ? '默认模型' : 'Default Model');
      setText('help-agent-model', currentLanguage === 'zh'
        ? '默认跟随当前 Agent 系列的自动模型；固定后会优先使用该模型。'
        : 'Uses the selected Agent family default unless you pin a specific model.');
      setText('label-cognitive-engine-agent', t('cognitiveEngineAgent'));
      setText('help-cognitive-engine-agent', t('cognitiveEngineHelp'));
      setText('option-cognitive-follow-main', t('cognitiveFollowMain'));
      if (settingCognitiveEngineAgent) setSoloSelectValue(settingCognitiveEngineAgent, getSoloSelectValue(settingCognitiveEngineAgent) || 'follow_main');
      setText('label-global-prompt', t('globalPrompt'));
      settingGlobalPrompt.placeholder = t('globalPromptPlaceholder');
      setText('help-global-prompt', t('globalPromptHelp'));
      setText('text-review-global-prompt', t('reviewGlobalPrompt'));
      setText('label-global-data-path', t('globalDataPath'));
      if (settingGlobalDataPath) settingGlobalDataPath.placeholder = t('globalDataPathPlaceholder');
      setText('help-global-data-path', t('globalDataPathHelp'));
      setText('label-reviewer-cli-path', t('reviewerCliPath'));
      if (settingReviewerCliPathCustom) settingReviewerCliPathCustom.placeholder = t('reviewerCliPathPlaceholder');
      setText('help-reviewer-cli-path', t('reviewerCliPathHelp'));
      setText('label-collaboration-review-mode', t('collaborationReviewMode'));
      setText('help-collaboration-review-mode', t('collaborationReviewHelp'));
      setText('option-reviewer-same', t('reviewerSame'));
      if (settingReviewerCliSelect) setSoloSelectValue(settingReviewerCliSelect, getSoloSelectValue(settingReviewerCliSelect));
      setText('settings-section-basic', t('settingsSectionBasic'));
      setText('settings-section-account', t('settingsSectionAccount'));
      setText('settings-section-agent', t('settingsSectionAgent'));
      setText('settings-section-data', t('settingsSectionData'));
      setText('settings-section-instructions', t('settingsSectionInstructions'));
      setText('settings-section-abilities', t('settingsSectionAbilities'));
      setText('settings-section-readiness', t('settingsSectionReadiness'));
      setText('settings-section-automation', t('settingsSectionAutomation'));
      setText('settings-section-telegram', t('settingsSectionTelegram'));
      setText('label-telegram-enabled', t('telegramEnabled'));
      setText('option-telegram-on', t('telegramOn'));
      setText('option-telegram-off', t('telegramOffOption'));
      if (settingTelegramEnabled) setSoloSelectValue(settingTelegramEnabled, getSoloSelectValue(settingTelegramEnabled) || 'off');
      setText('label-telegram-token', t('telegramToken'));
      setText('text-telegram-unbind', t('telegramUnbind'));
      if (settingTelegramToken) settingTelegramToken.placeholder = currentSettings && currentSettings.telegramBotTokenConfigured ? t('telegramTokenSaved') : t('telegramTokenPlaceholder');
      renderTelegramSettingsStatus();
      setText('label-automation-task', t('automationTask'));
      setText('label-automation-focus-minutes', t('automationFocusMinutes'));
      setText('label-automation-time', t('automationTime'));
      if (automationPromptInput) automationPromptInput.placeholder = t('automationPromptPlaceholder');
      setText('text-open-scheduled-tasks', t('openScheduledTasks'));
      updateAutomationScheduledEntry();
      setText('option-review-high-risk', t('reviewHighRisk'));
      setText('option-review-all', t('reviewAll'));
      setText('option-review-off', t('reviewOff'));
      if (settingCollaborationReviewMode) setSoloSelectValue(settingCollaborationReviewMode, getSoloSelectValue(settingCollaborationReviewMode) || 'high_risk');
      setText('label-agent-impact', t('agentImpact'));
      setText('impact-minutes-label', t('impactMinutes'));
      setText('impact-tokens-label', t('impactTokens'));
      setText('impact-files-label', t('impactFiles'));
      setText('impact-progress-label', t('impactProgress'));
      setText('text-refresh-agent-impact', t('refreshAgentImpact'));
      setText('text-open-pro-authorization', t('proLogin'));
      setText('text-account-logout', t('accountLogout'));
      setText('label-enhancement-toggles', t('abilityManagerLabel'));
      setText('help-enhancement-toggles', t('abilityManagerHelp'));
      setText('text-install-ability', t('installAbility'));
      setText('text-uninstall-ability', t('uninstallAbility'));
      if (settingFeedbackTitle) settingFeedbackTitle.placeholder = t('feedbackTitlePlaceholder');
      if (settingFeedbackBody) settingFeedbackBody.placeholder = t('feedbackBodyPlaceholder');
      setText('text-open-feedback', t('openFeedback'));
      setText('label-dependencies', t('dependencies'));
      setText('dependency-agent-name', t('dependencyAgent'));
      setText('dependency-automation-name', t('dependencyAutomation'));
      setText('dependency-github-name', t('dependencyGithub'));
      setText('text-check-dependencies', t('checkDependencies'));
      setText('text-open-agent-install', t('openAgentInstall'));
      setText('text-upgrade-agent-clis', t('upgradeAgentClis'));
      setText('text-prepare-agent-automation', t('prepareAgentAutomation'));
      setText('text-open-agent-check', t('openAgentCheck'));
      setText('text-open-github-auth', t('openGithubAuth'));
      setText('text-test-cli', t('testCli'));
      setText('text-save-settings', t('save'));
      setText('progress-label', t('progress'));
      setText('text-open-strategy-pyramid', t('openStrategyPyramid'));
      renderProjects(currentProjects.projects, currentProjects.selectedProjectPath);
      renderPortfolioFilters();
      renderGlobalFocus(currentProjects.portfolio, currentProjects.selectedProjectPath);
      renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
      renderProAccount(currentSettings);
      renderAbilitiesAndEnhancements(currentSettings);
      if (!settingsDirtyKeys.has('automationTasks')) renderAutomationSettings(currentSettings);
      renderCollaborationPanel();
      renderIntelligenceRecent();
      renderIntelligenceThread();
      renderSidebar(currentNodes);
    }

    function renderIntelligenceRecent() {
      intelligenceRecent.innerHTML = intelligenceConversations.length
        ? intelligenceConversations.map(conversation => '<button class="intelligence-recent-item" type="button" data-intelligence-id="' + escapeHtml(conversation.id) + '">' + escapeHtml(conversation.title || '') + '<span>' + escapeHtml(new Date(conversation.updatedAt).toLocaleDateString(currentLanguage === 'zh' ? 'zh-CN' : 'en-US')) + '</span></button>').join('')
        : '<div class="intelligence-description">' + escapeHtml(t('intelligenceNoRecent')) + '</div>';
      intelligenceRecent.querySelectorAll('[data-intelligence-id]').forEach(button => {
        button.addEventListener('click', () => {
          const id = button.getAttribute('data-intelligence-id') || '';
          intelligenceDrafts.set(intelligenceConversationId, intelligenceInput.value);
          intelligenceConversationId = id;
          intelligenceConversation = null;
          intelligenceView = 'thread';
          intelligenceInput.value = intelligenceDrafts.get(id) || '';
          intelligenceSend.disabled = Boolean(intelligencePendingRequest) || !intelligenceInput.value.trim();
          renderIntelligenceThread();
          vscode.postMessage({ command: 'intelligence.get', conversationId: id });
        });
      });
    }

    function showIntelligenceHome(clearDraft) {
      intelligenceDrafts.set(intelligenceConversationId, intelligenceInput.value);
      intelligenceView = 'home';
      intelligenceConversationId = '';
      intelligenceConversation = null;
      intelligenceHome.style.display = 'block';
      intelligenceThread.style.display = 'none';
      btnIntelligenceBack.style.display = 'none';
      if (clearDraft) intelligenceDrafts.set('', '');
      intelligenceInput.value = intelligenceDrafts.get('') || '';
      intelligenceSend.disabled = Boolean(intelligencePendingRequest) || !intelligenceInput.value.trim();
      intelligenceError.style.display = 'none';
      vscode.postMessage({ command: 'intelligence.list' });
    }

    function renderIntelligenceThread() {
      if (intelligenceView !== 'thread') return;
      intelligenceHome.style.display = 'none';
      intelligenceThread.style.display = 'block';
      btnIntelligenceBack.style.display = '';
      const messages = intelligenceConversation && Array.isArray(intelligenceConversation.messages) ? intelligenceConversation.messages : [];
      intelligenceThread.innerHTML = messages.map(message => {
        const assistant = message.role !== 'user';
        const parser = assistant ? getIntelligenceMarkdown() : null;
        const content = parser ? parser.render(String(message.content || '')) : escapeHtml(message.content || '');
        return '<div class="intelligence-message ' + (assistant ? 'assistant' : 'user') + (parser ? ' markdown' : '') + '">' + content + '</div>';
      }).join('')
        + (intelligencePendingRequest && intelligenceConversationId === intelligencePendingConversationId ? '<div class="intelligence-message user">' + escapeHtml(intelligencePendingText) + '</div><div class="intelligence-message assistant pending">' + escapeHtml(t('intelligenceThinking')) + '</div>' : '');
      intelligenceThread.scrollTop = intelligenceThread.scrollHeight;
    }

    function getIntelligenceMarkdown() {
      if (intelligenceMarkdown) return intelligenceMarkdown;
      if (typeof window.markdownit !== 'function') return null;
      intelligenceMarkdown = window.markdownit({ html: false, linkify: true, breaks: true }).disable('image');
      intelligenceMarkdown.validateLink = url => /^(https?:|mailto:)/i.test(url);
      intelligenceMarkdown.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
        tokens[index].attrSet('target', '_blank');
        tokens[index].attrSet('rel', 'noopener noreferrer');
        return renderer.renderToken(tokens, index, options);
      };
      return intelligenceMarkdown;
    }

    function loadIntelligenceMarkdown() {
      if (getIntelligenceMarkdown()) return;
      if (intelligenceMarkdownLoading || !document.head) return;
      intelligenceMarkdownLoading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = intelligenceMarkdownScriptUri;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Intelligence Markdown could not load.'));
        document.head.appendChild(script);
      }).then(() => {
        if (!getIntelligenceMarkdown()) throw new Error('Intelligence Markdown is unavailable.');
        renderIntelligenceThread();
      }).catch(error => {
        intelligenceMarkdownLoading = null;
        console.error('SoloMap intelligence Markdown failed to load:', error);
      });
    }

    function sendIntelligenceMessage() {
      const text = String(intelligenceInput.value || '').trim();
      if (!text || intelligencePendingRequest) return;
      intelligenceView = 'thread';
      intelligencePendingText = text;
      intelligencePendingConversationId = intelligenceConversationId;
      intelligencePendingRequest = 'intelligence-' + Date.now() + '-' + (++intelligenceRequestSeq) + '-' + Math.random().toString(36).slice(2);
      intelligenceError.style.display = 'none';
      intelligenceDrafts.set(intelligenceConversationId, '');
      intelligenceInput.value = '';
      intelligenceSend.disabled = true;
      renderIntelligenceThread();
      vscode.postMessage({ command: 'intelligence.send', requestId: intelligencePendingRequest, conversationId: intelligenceConversationId, text });
    }

    btnToggleIntelligence.addEventListener('click', () => {
      if (intelligencePanel.style.display === 'flex') {
        intelligencePanel.style.display = 'none';
        return;
      }
      settingsPanel.style.display = 'none';
      focusTimerPanel.style.display = 'none';
      collaborationPanel.style.display = 'none';
      btnToggleCollaboration.classList.remove('is-active');
      intelligencePanel.style.display = 'flex';
      loadIntelligenceMarkdown();
      if (intelligenceView === 'home') vscode.postMessage({ command: 'intelligence.list' });
      intelligenceInput.focus();
    });
    btnCloseIntelligence.addEventListener('click', () => {
      intelligencePanel.style.display = 'none';
    });
    btnIntelligenceBack.addEventListener('click', () => showIntelligenceHome(false));
    btnIntelligenceNew.addEventListener('click', () => showIntelligenceHome(true));
    intelligencePanel.querySelectorAll('[data-intelligence-prompt]').forEach(button => {
      button.addEventListener('click', () => {
        const kind = button.getAttribute('data-intelligence-prompt');
        intelligenceInput.value = t(kind === 'priority' ? 'intelligencePromptPriority' : kind === 'idea' ? 'intelligencePromptIdea' : 'intelligencePromptBlocker');
        sendIntelligenceMessage();
      });
    });
    intelligenceInput.addEventListener('input', () => { intelligenceSend.disabled = Boolean(intelligencePendingRequest) || !intelligenceInput.value.trim(); });
    intelligenceInput.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        sendIntelligenceMessage();
      }
    });
    intelligenceSend.addEventListener('click', sendIntelligenceMessage);

    // Toggle settings panel
    if (btnToggleCollaboration) {
      btnToggleCollaboration.addEventListener('click', () => {
        if (collaborationPanel.style.display === 'block') {
          collaborationPanel.style.display = 'none';
          btnToggleCollaboration.classList.remove('is-active');
        } else {
          settingsPanel.style.display = 'none';
          focusTimerPanel.style.display = 'none';
          intelligencePanel.style.display = 'none';
          collaborationPanel.style.display = 'block';
          btnToggleCollaboration.classList.add('is-active');
          vscode.postMessage({ command: 'collaboration.getRooms' });
          vscode.postMessage({ command: 'account.refresh' });
          renderCollaborationPanel();
        }
      });
    }

    if (btnCloseCollaboration) {
      btnCloseCollaboration.addEventListener('click', () => {
        collaborationPanel.style.display = 'none';
        btnToggleCollaboration.classList.remove('is-active');
      });
    }

    if (btnToggleFocusTimer) {
      btnToggleFocusTimer.addEventListener('click', () => {
        if (focusTimerPanel.style.display === 'block') {
          focusTimerPanel.style.display = 'none';
        } else {
          settingsPanel.style.display = 'none';
          intelligencePanel.style.display = 'none';
          if (collaborationPanel) collaborationPanel.style.display = 'none';
          if (btnToggleCollaboration) btnToggleCollaboration.classList.remove('is-active');
          focusTimerPanel.style.display = 'block';
          updateScheduledTasksTarget();
          renderScheduledTasksView();
          updateFocusTimerView();
          vscode.postMessage({ command: 'timePlan.get', projectPath: currentProjects.selectedProjectPath || '' });
        }
      });
    }

    if (btnCloseFocusTimer) {
      btnCloseFocusTimer.addEventListener('click', () => {
        focusTimerPanel.style.display = 'none';
      });
    }

    if (btnStartFocusTimer) {
      btnStartFocusTimer.addEventListener('click', () => {
        setFocusTimerEnabled(true);
      });
    }

    if (btnStopFocusTimer) {
      btnStopFocusTimer.addEventListener('click', () => {
        setFocusTimerEnabled(false);
      });
    }

    if (focusTimerMinutesInput) {
      focusTimerMinutesInput.addEventListener('input', () => {
        if (!automationDraftSettings) automationDraftSettings = normalizeAutomationSettings(currentSettings || {});
        automationDraftSettings.focusMinutes = Math.max(1, Math.min(240, Number(focusTimerMinutesInput.value || 25) || 25));
        updateFocusTimerView();
      });
    }

    if (btnAddScheduledTask) {
      btnAddScheduledTask.addEventListener('click', addScheduledTaskFromPanel);
    }

    if (scheduledTaskKindInput) {
      scheduledTaskKindInput.addEventListener('click', () => {
        scheduledTaskKindInput.dataset.value = scheduledTaskKindInput.dataset.value === 'once' ? 'daily' : 'once';
        scheduledTaskKindInput.textContent = scheduledTaskKindInput.dataset.value === 'once' ? t('scheduledTaskRepeatOnce') : t('scheduledTaskRepeatDaily');
        if (scheduledTaskDateInput) {
          scheduledTaskDateInput.style.display = scheduledTaskKindInput.dataset.value === 'once' ? 'block' : 'none';
          if (scheduledTaskKindInput.dataset.value === 'once' && !scheduledTaskDateInput.value) {
            scheduledTaskDateInput.value = new Date().toLocaleDateString('en-CA');
          }
        }
      });
    }

    function askAgentToArrangeTime() {
      const projectPath = currentProjects.selectedProjectPath || '';
      if (!projectPath) return;
      const extraRequest = String(agentTimePlannerInput ? agentTimePlannerInput.value : '').trim();
      vscode.postMessage({
        command: 'timePlan.generate',
        ...conversationActionEnvelope(),
        projectPath,
        requirements: extraRequest,
        agentCli: getEffectiveSettingCliPath(),
        language: currentLanguage,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
        localTime: new Date().toString()
      });
      if (agentTimePlannerInput) agentTimePlannerInput.value = '';
      focusTimerPanel.style.display = 'none';
    }

    function renderTimePlanDrafts(plans) {
      if (!timePlanDraft) return;
      currentTimePlans = Array.isArray(plans) ? plans : [];
      if (!currentTimePlans.length) {
        timePlanDraft.style.display = 'none';
        timePlanDraft.innerHTML = '';
        return;
      }
      const locale = currentLanguage === 'zh' ? 'zh-CN' : 'en-US';
      const orderedPlans = [...currentTimePlans].sort((left, right) => Date.parse(left.plan && left.plan.items && left.plan.items[0] ? left.plan.items[0].startAt : '') - Date.parse(right.plan && right.plan.items && right.plan.items[0] ? right.plan.items[0].startAt : ''));
      timePlanDraft.innerHTML = '<div class="agent-time-planner-label">' + escapeHtml(t('timePlanDraftTitle')) + '</div>' + orderedPlans.map(entry => {
        const plan = entry.plan || {};
        const items = Array.isArray(plan.items) ? [...plan.items].sort((left, right) => Date.parse(left.startAt) - Date.parse(right.startAt)) : [];
        const stateControl = plan.status === 'confirmed'
          ? '<span class="time-plan-confirmed"><span class="codicon codicon-check"></span> ' + escapeHtml(t('timePlanConfirmed')) + '</span>'
          : '<button class="settings-action-btn save-btn" type="button" data-confirm-time-plan="' + escapeHtml(entry.projectPath || '') + '"><span class="codicon codicon-check"></span> ' + escapeHtml(t('timePlanConfirm')) + '</button>';
        const rows = items.map(item => {
          const start = new Date(item.startAt);
          const time = Number.isFinite(start.getTime()) ? start.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) : '';
          const owner = item.assignee === 'agent' ? t('timePlanOwnerAgent') : t('timePlanOwnerUser');
          return '<div class="time-plan-draft-item"><span class="time-plan-draft-time">' + escapeHtml(time) + '</span><span>' + escapeHtml(item.title || '') + '</span><span class="time-plan-draft-owner">' + escapeHtml(owner) + '</span></div>';
        }).join('');
        return '<div class="time-plan-project"><div class="time-plan-project-head"><span class="agent-time-planner-label">' + escapeHtml(entry.projectName || '') + '</span>' + stateControl + '</div>' + rows + '</div>';
      }).join('');
      timePlanDraft.querySelectorAll('[data-confirm-time-plan]').forEach(button => {
        button.addEventListener('click', () => {
          const projectPath = button.getAttribute('data-confirm-time-plan') || '';
          if (!projectPath) return;
          button.disabled = true;
          vscode.postMessage({ command: 'timePlan.confirm', projectPath });
        });
      });
      timePlanDraft.style.display = 'flex';
    }

    if (btnAgentTimePlanner) {
      btnAgentTimePlanner.addEventListener('click', askAgentToArrangeTime);
    }

    if (agentTimePlannerInput) {
      agentTimePlannerInput.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || event.isComposing) return;
        event.preventDefault();
        askAgentToArrangeTime();
      });
    }

    if (btnOpenScheduledTasks) {
      btnOpenScheduledTasks.addEventListener('click', () => {
        settingsPanel.style.display = 'none';
        intelligencePanel.style.display = 'none';
        focusTimerPanel.style.display = 'block';
        updateScheduledTasksTarget();
        renderScheduledTasksView();
        updateFocusTimerView();
        vscode.postMessage({ command: 'timePlan.get', projectPath: currentProjects.selectedProjectPath || '' });
      });
    }

    btnToggleSettings.addEventListener('click', () => {
      if (settingsPanel.style.display === 'block') {
        settingsPanel.style.display = 'none';
      } else {
        intelligencePanel.style.display = 'none';
        if (focusTimerPanel) focusTimerPanel.style.display = 'none';
        if (collaborationPanel) collaborationPanel.style.display = 'none';
        if (btnToggleCollaboration) btnToggleCollaboration.classList.remove('is-active');
        settingsPanel.style.display = 'block';
        requestSettings('full');
        requestAgentImpact();
      }
    });

    btnCloseSettings.addEventListener('click', () => {
      settingsPanel.style.display = 'none';
      cliTestBadge.style.display = 'none';
    });

    bindSoloSelect(settingLanguage, (value) => {
      currentLanguage = value;
      applyLanguage();
    });

    bindSoloSelect(settingCliSelect, () => {
      const selected = getSoloSelectValue(settingCliSelect);
      settingCliPathCustom.style.display = selected === 'custom' ? 'block' : 'none';
      currentCliPath = selected === 'custom' ? getEffectiveSettingCliPath() : selected || 'agy';
      ensureAgentModelsLoaded(currentCliPath, 'settings');
      syncOpenCodeSettings();
      syncSettingAgentModelSelect();
    });
    if (settingCliPathCustom) {
      const refreshCustomCliModels = () => {
        if (getSoloSelectValue(settingCliSelect) !== 'custom') return;
        currentCliPath = getEffectiveSettingCliPath();
        ensureAgentModelsLoaded(currentCliPath, 'settings');
        syncOpenCodeSettings();
        syncSettingAgentModelSelect();
      };
      settingCliPathCustom.addEventListener('input', refreshCustomCliModels);
      settingCliPathCustom.addEventListener('change', refreshCustomCliModels);
    }
    bindSoloSelect(settingAgentModelSelect, (value) => {
      const family = getAgentFamilyKey(getEffectiveSettingCliPath());
      if (!family) return;
      agentModelPreferenceMap[family] = value || 'auto';
    });
    bindSoloSelect(settingCognitiveEngineAgent, () => {});
    bindSoloSelect(settingTelegramEnabled, () => {});
    bindSoloSelect(settingOpenCodeProvider, (value) => {
      currentSettings.openCodeApiKeyConfigured = false;
      openCodeApiKeyRemovalRequested = false;
      if (settingOpenCodeApiKey) settingOpenCodeApiKey.value = '';
      syncSettingAgentModelSelect();
      renderOpenCodeApiKeyStatus();
      if (value) vscode.postMessage({ command: 'settings.openCodeKeyStatus', openCodeProvider: value });
    });
    if (btnToggleOpenCodeApiKey && settingOpenCodeApiKey) {
      btnToggleOpenCodeApiKey.addEventListener('click', () => {
        const reveal = settingOpenCodeApiKey.type === 'password';
        settingOpenCodeApiKey.type = reveal ? 'text' : 'password';
        btnToggleOpenCodeApiKey.setAttribute('aria-label', reveal ? 'Hide API key' : 'Show API key');
        btnToggleOpenCodeApiKey.setAttribute('title', reveal ? 'Hide API key' : 'Show API key');
        const icon = btnToggleOpenCodeApiKey.querySelector('.codicon');
        if (icon) icon.className = reveal ? 'codicon codicon-eye-closed' : 'codicon codicon-eye';
      });
      settingOpenCodeApiKey.addEventListener('input', () => {
        if (settingOpenCodeApiKey.value.trim()) openCodeApiKeyRemovalRequested = false;
        settingsDirtyKeys.add('openCodeSecret');
      });
    }
    if (btnRemoveOpenCodeApiKey) {
      btnRemoveOpenCodeApiKey.addEventListener('click', () => {
        openCodeApiKeyRemovalRequested = true;
        settingsDirtyKeys.add('openCodeSecret');
        currentSettings.openCodeApiKeyConfigured = false;
        if (settingOpenCodeApiKey) settingOpenCodeApiKey.value = '';
        renderOpenCodeApiKeyStatus();
        settingsFormDirty = true;
      });
    }
    bindSoloSelect(settingReviewerCliSelect, () => {
      const selected = getSoloSelectValue(settingReviewerCliSelect);
      if (settingReviewerCliPathCustom) {
        settingReviewerCliPathCustom.style.display = selected === 'custom' ? 'block' : 'none';
      }
    });
    bindSoloSelect(settingCollaborationReviewMode, () => {});
    bindSoloSelect(automationTriggerSelect, () => {
      syncAutomationControlsFromTrigger();
    });
    bindSoloSelect(automationActionSelect, () => {
      updateAutomationDraftFromControls();
    });
    if (automationPromptInput) {
      automationPromptInput.addEventListener('input', updateAutomationDraftFromControls);
      automationPromptInput.addEventListener('change', updateAutomationDraftFromControls);
    }
    if (automationFocusMinutesInput) {
      automationFocusMinutesInput.addEventListener('input', updateAutomationDraftFromControls);
      automationFocusMinutesInput.addEventListener('change', updateAutomationDraftFromControls);
    }
    if (automationTimeInput) {
      automationTimeInput.addEventListener('input', updateAutomationTimeDraftFromInput);
      automationTimeInput.addEventListener('change', updateAutomationTimeDraftFromInput);
    }

    if (btnOpenProAuthorization) {
      btnOpenProAuthorization.addEventListener('click', () => {
        const authenticated = SoloMapWebview.isAccountAuthenticated(currentSettings);
        vscode.postMessage({ command: authenticated ? 'entitlement.upgrade' : 'account.login' });
      });
    }

    if (btnAccountLogout) {
      btnAccountLogout.addEventListener('click', () => {
        vscode.postMessage({ command: 'account.logout' });
      });
    }

    function showAbilityActionMessage(message, isError = false) {
      if (!abilityActionBadge) return;
      abilityActionBadge.style.display = 'block';
      abilityActionBadge.className = isError ? 'cli-badge error' : 'cli-badge';
      abilityActionBadge.style.background = isError ? '' : 'rgba(255,255,255,0.05)';
      abilityActionBadge.style.color = isError ? '' : 'var(--text-muted)';
      abilityActionBadge.textContent = message;
    }

    const getCliPresetFromCliPath = SoloMapWebview.getCliPresetFromCliPath;
    const modelController = SoloMapWebview.createModelController({
      catalogs: agentModelCatalogs,
      preferences: agentModelPreferenceMap,
      selections: projectConversationModelSelections,
      getCurrentCliPath: () => currentCliPath,
      getEffectiveSettingCliPath: () => getEffectiveSettingCliPath(),
      nextRequestId: () => 'models-' + (++agentModelRequestSeq),
      postMessage: message => vscode.postMessage(message)
    });
    const {
      getAgentFamilyKey,
      getAutoOnlyModelCatalog,
      getAgentModelCatalog,
      getAgentModelOptions,
      sanitizeModelValue,
      getStoredModelPreference,
      getTargetModelValue,
      setTargetModelValue,
      ensureAgentModelsLoaded
    } = modelController;

    function syncSettingAgentModelSelect() {
      if (!settingAgentModelSelect) return;
      const agentCli = getEffectiveSettingCliPath();
      let options = getAgentModelOptions(agentCli);
      let selectedModel = getStoredModelPreference(agentCli);
      if (getAgentFamilyKey(agentCli) === 'opencode') {
        const provider = getSoloSelectValue(settingOpenCodeProvider);
        if (provider) {
          const providerModels = options.filter(option => option.value !== 'auto' && String(option.value || '').startsWith(provider + '/'));
          options = providerModels.length > 0 ? providerModels : options.filter(option => option.value === 'auto');
          if (selectedModel === 'auto' || !String(selectedModel).startsWith(provider + '/')) {
            selectedModel = (options[0] || { value: 'auto' }).value;
            agentModelPreferenceMap.opencode = selectedModel;
          }
        }
      }
      setSoloSelectOptions(settingAgentModelSelect, options, selectedModel);
    }

    function getOpenCodeProviderOptions() {
      const currentProvider = String((currentSettings && currentSettings.openCodeProvider) || getSoloSelectValue(settingOpenCodeProvider) || '').trim();
      const catalog = getAgentModelCatalog('opencode');
      const providers = new Map(${defaultOpenCodeProviders}.map(option => [option.value, option.label]));
      (catalog.models || []).forEach(option => {
        const value = String(option.value || '');
        const separator = value.indexOf('/');
        if (separator > 0) {
          const provider = value.slice(0, separator);
          if (!providers.has(provider)) providers.set(provider, provider);
        }
      });
      if (currentProvider && !providers.has(currentProvider)) providers.set(currentProvider, currentProvider);
      return [
        { value: '', label: currentLanguage === 'zh' ? '请选择供应商' : 'Select a provider' },
        ...Array.from(providers, ([value, label]) => ({ value, label }))
          .sort((a, b) => a.label.localeCompare(b.label))
      ];
    }

    function renderOpenCodeApiKeyStatus() {
      if (!openCodeApiKeyStatus || !btnRemoveOpenCodeApiKey) return;
      const provider = getSoloSelectValue(settingOpenCodeProvider);
      if (settingOpenCodeApiKey) settingOpenCodeApiKey.disabled = !provider;
      if (btnToggleOpenCodeApiKey) btnToggleOpenCodeApiKey.disabled = !provider;
      if (!provider) {
        openCodeApiKeyStatus.textContent = currentLanguage === 'zh' ? '先选择供应商，再填写 API Key。' : 'Select a provider before entering an API key.';
        btnRemoveOpenCodeApiKey.disabled = true;
        btnRemoveOpenCodeApiKey.textContent = currentLanguage === 'zh' ? '移除' : 'Remove';
        return;
      }
      const configured = Boolean(currentSettings && currentSettings.openCodeApiKeyConfigured) && !openCodeApiKeyRemovalRequested;
      openCodeApiKeyStatus.textContent = configured
        ? (currentLanguage === 'zh' ? '已安全保存。留空不会覆盖现有密钥。' : 'Saved securely. Leave blank to keep the current key.')
        : (currentLanguage === 'zh' ? '尚未保存密钥。' : 'No API key saved yet.');
      btnRemoveOpenCodeApiKey.disabled = !configured;
      btnRemoveOpenCodeApiKey.textContent = currentLanguage === 'zh' ? '移除' : 'Remove';
    }

    function syncOpenCodeSettings() {
      if (!settingOpenCodePanel || !settingOpenCodeProvider) return;
      const isOpenCode = getAgentFamilyKey(getEffectiveSettingCliPath()) === 'opencode';
      settingOpenCodePanel.style.display = isOpenCode ? 'block' : 'none';
      if (!isOpenCode) return;
      const storedModel = String(agentModelPreferenceMap.opencode || '');
      const modelProvider = storedModel.includes('/') ? storedModel.split('/')[0] : '';
      const selectedProvider = String(
        (settingsDirtyKeys.has('openCodeProvider') ? getSoloSelectValue(settingOpenCodeProvider) : '')
        || (currentSettings && currentSettings.openCodeProvider)
        || getSoloSelectValue(settingOpenCodeProvider)
        || modelProvider
        || ''
      );
      const providerOptions = getOpenCodeProviderOptions();
      setSoloSelectOptions(settingOpenCodeProvider, providerOptions, selectedProvider);
      const effectiveProvider = getSoloSelectValue(settingOpenCodeProvider);
      if (effectiveProvider) currentSettings.openCodeProvider = effectiveProvider;
      renderOpenCodeApiKeyStatus();
    }

    function getEffectiveSettingCliPath() {
      return SoloMapWebview.getEffectiveSettingCliPath(settingCliSelect, settingCliPathCustom, currentCliPath);
    }

    function getLoadedAgentCliPath() {
      return settingsDataLoaded ? getEffectiveSettingCliPath() : '';
    }

    function applySettingCliPath(cliPath) {
      currentCliPath = SoloMapWebview.applySettingCliPath(settingCliSelect, settingCliPathCustom, cliPath);
    }

    function getEffectiveReviewerCliPath() {
      return SoloMapWebview.getEffectiveReviewerCliPath(settingReviewerCliSelect, settingReviewerCliPathCustom);
    }

    function applyReviewerCliPath(cliPath) {
      SoloMapWebview.applyReviewerCliPath(settingReviewerCliSelect, settingReviewerCliPathCustom, cliPath);
    }

    function hasStrategyPyramidPro(settings) {
      return SoloMapWebview.hasProEntitlement(settings, 'strategy_pyramid');
    }

    function hasFlowPro(settings) {
      return SoloMapWebview.hasProEntitlement(settings, 'flow_mode');
    }

    function renderProAccount(settings) {
      SoloMapWebview.renderProAccount(proAccountPanel, settings, t, currentLanguage);
      if (!btnOpenProAuthorization) return;
      const authenticated = SoloMapWebview.isAccountAuthenticated(settings);
      const unlocked = hasStrategyPyramidPro(settings);
      btnOpenProAuthorization.style.display = unlocked ? 'none' : '';
      if (btnAccountLogout) btnAccountLogout.style.display = authenticated ? '' : 'none';
      const actionText = btnOpenProAuthorization.querySelector('span:last-child');
      if (actionText) actionText.textContent = authenticated ? t('proUpgrade') : t('accountLogin');
      const actionIcon = btnOpenProAuthorization.querySelector('.codicon');
      if (actionIcon) actionIcon.className = 'codicon ' + (authenticated ? 'codicon-rocket' : 'codicon-sign-in');
    }

    function dependencyBadge(ok) {
      return '<span class="dependency-status ' + (ok ? 'ready' : 'needs-action') + '">' + escapeHtml(ok ? t('dependencyReady') : t('dependencyAction')) + '</span>';
    }

    function agentReadinessMeta(agent) {
      if (!agent || !agent.installed) return t('agentNotInstalled');
      const parts = [t('agentInstalled')];
      parts.push(agent.automationPreconfigured ? t('agentAutomationReady') : (agent.automationReady ? t('agentAutomationAvailable') : t('agentAutomationUnavailable')));
      if (!agent.account || !['ready', 'signed_out'].includes(agent.account.state)) {
        parts.push(t('agentLoginTrialRequired'));
      }
      return parts.join(' · ');
    }

    function agentQuotaWindowLabel(minutes) {
      if (Number(minutes) === 300) return t('agentQuotaFiveHours');
      if (Number(minutes) === 10080) return t('agentQuotaWeek');
      const hours = Math.max(1, Math.round(Number(minutes || 0) / 60));
      return hours + (currentLanguage === 'zh' ? ' 小时' : 'h');
    }

    function agentAccountMeta(agent) {
      if (!agent || !agent.installed) return [];
      const account = agent.account;
      if (!account) return [t('agentAccountLoading')];
      if (account.state === 'signed_out') return [t('agentAccountSignedOut')];
      if (account.state === 'in_cli') {
        return [t('agentAccountInCli') + (account.usageHint ? ' · ' + account.usageHint : '')];
      }
      if (account.state === 'provider_managed') return [t('agentAccountProviderManaged')];
      if (account.state === 'unavailable') return [t('agentAccountUnavailable')];
      if (account.state === 'error') return [t('agentAccountError')];
      const lines = [account.plan ? t('agentAccountPlan') + ': ' + account.plan : t('agentAccountSignedIn')];
      const usage = Array.isArray(account.usage) ? account.usage : [];
      if (usage.length) {
        lines.push(usage.map(window => {
          const remaining = Math.max(0, Math.min(100, Math.round(100 - Number(window.usedPercent || 0))));
          const reset = Number(window.resetsAt || 0) > 0
            ? ' · ' + t('agentQuotaResets') + ' ' + new Date(Number(window.resetsAt) * 1000).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
            : '';
          const label = window.label === 'billing' ? (currentLanguage === 'zh' ? '本期' : 'This period')
            : (window.label ? window.label + ' · ' : '') + agentQuotaWindowLabel(window.windowMinutes);
          return label + ' ' + remaining + '% ' + t('agentQuotaRemaining') + reset;
        }).join(' · '));
      }
      if (account.credits && account.credits.unlimited) {
        lines.push(t('agentCreditsUnlimited'));
      } else if (account.credits && account.credits.hasCredits && account.credits.balance) {
        lines.push(t('agentCreditsBalance') + ': ' + account.credits.balance);
      }
      if (account.usageHint) lines.push(t('agentAccountInCli') + ' · ' + account.usageHint);
      if (account.usageState === 'error') lines.push(t('agentAccountError'));
      return lines;
    }

    function renderAgentReadinessRows(status, compact) {
      const agents = Array.isArray(status && status.supportedAgents) ? status.supportedAgents : [];
      if (!agents.length) {
        return '<div class="dependency-message">' + escapeHtml(t('dependencyNotChecked')) + '</div>';
      }
      return agents.map(agent => {
        const installed = Boolean(agent.installed);
        const selected = Boolean(agent.selected);
        const ready = installed && Boolean(agent.automationPreconfigured);
        const command = String(agent.command || '');
        const accountLines = agentAccountMeta(agent);
        const actions = [];
        if (installed && !selected) {
          actions.push('<button class="agent-readiness-action" data-agent-set-default="' + escapeHtml(command) + '">' + escapeHtml(t('agentUseDefault')) + '</button>');
        }
        if (installed && agent.automationCanPrepare) {
          actions.push('<button class="agent-readiness-action" data-agent-prepare="' + escapeHtml(command) + '">' + escapeHtml(t('prepareAgentAutomation')) + '</button>');
        }
        if (installed) {
          actions.push('<button class="agent-readiness-action secondary" data-agent-login-check="' + escapeHtml(command) + '">' + escapeHtml(t('agentLoginAction')) + '</button>');
        } else if (!compact) {
          actions.push('<button class="agent-readiness-action secondary" data-agent-install="' + escapeHtml(agent.family || '') + '">' + escapeHtml(t('openAgentInstall')) + '</button>');
        }
        return '<div class="agent-readiness-row ' + (selected ? 'selected' : '') + '">' +
          '<div class="agent-readiness-main">' +
          '<div class="agent-readiness-title">' +
          '<span class="codicon codicon-' + (installed ? 'check' : 'circle-slash') + '"></span>' +
          escapeHtml(agent.title || agent.family || '') +
          (selected ? ' · ' + escapeHtml(t('agentDefault')) : '') +
          '</div>' +
          '<div class="agent-readiness-meta">' + escapeHtml(agentReadinessMeta(agent)) + '</div>' +
          accountLines.map(line => '<div class="agent-readiness-meta agent-account-meta">' + escapeHtml(line) + '</div>').join('') +
          (command && !compact ? '<div class="agent-readiness-meta">' + escapeHtml(command) + '</div>' : '') +
          '</div>' +
          '<div class="agent-readiness-actions">' +
          dependencyBadge(ready) +
          actions.join('') +
          '</div>' +
          '</div>';
      }).join('');
    }

    function bindAgentReadinessActions(container) {
      if (!container) return;
      container.querySelectorAll('[data-agent-set-default]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          vscode.postMessage({ command: 'agent.setDefault', cliPath: button.getAttribute('data-agent-set-default') || '' });
        });
      });
      container.querySelectorAll('[data-agent-prepare]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          vscode.postMessage({ command: 'prepareAgentAutomation', cliPath: button.getAttribute('data-agent-prepare') || '' });
        });
      });
      container.querySelectorAll('[data-agent-login-check]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          vscode.postMessage({ command: 'openDependencyAction', action: 'agent-check', cliPath: button.getAttribute('data-agent-login-check') || '' });
        });
      });
      container.querySelectorAll('[data-agent-install]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          vscode.postMessage({ command: 'openDependencyAction', action: 'agent-install', cliPath: button.getAttribute('data-agent-install') || '' });
        });
      });
    }

    function renderDependencyStatus(status) {
      status = status || {};
      lastDependencyStatus = status;
      setText('dependency-agent-message', status.agentMessage || t('dependencyNotChecked'));
      setText('dependency-automation-message', status.agentAutomationMessage || t('dependencyNotChecked'));
      setText('dependency-github-message', status.githubMessage || t('dependencyNotChecked'));
      const agentStatus = document.getElementById('dependency-agent-status');
      const automationStatus = document.getElementById('dependency-automation-status');
      const githubStatus = document.getElementById('dependency-github-status');
      if (agentStatus) {
        agentStatus.className = 'dependency-status ' + (status.agentReady ? 'ready' : 'needs-action');
        agentStatus.textContent = status.agentReady ? t('dependencyReady') : t('dependencyAction');
      }
      if (automationStatus) {
        automationStatus.className = 'dependency-status ' + (status.agentAutomationReady ? 'ready' : 'needs-action');
        automationStatus.textContent = status.agentAutomationReady ? t('dependencyReady') : t('dependencyAction');
      }
      if (githubStatus) {
        githubStatus.className = 'dependency-status ' + (status.githubAuthReady ? 'ready' : 'needs-action');
        githubStatus.textContent = status.githubAuthReady ? t('dependencyReady') : t('dependencyAction');
      }
      if (agentReadinessPanel) {
        agentReadinessPanel.innerHTML = renderAgentReadinessRows(status, false);
        bindAgentReadinessActions(agentReadinessPanel);
      }
      renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
    }

    const abilityController = SoloMapWebview.createAbilityController({
      t,
      showMessage: showAbilityActionMessage,
      postMessage: message => vscode.postMessage(message),
      elements: {
        select: settingAbilitySelect,
        urlContainer: settingsAbilityUrlInputContainer,
        urlInput: settingAbilityUrlInput,
        urlHelp: helpAbilityUrlInput,
        detailCard: abilityDetailCard,
        detailTitle: abilityDetailTitle,
        detailDescription: abilityDetailDesc,
        detailStatus: abilityDetailStatus,
        detailMeta: abilityDetailMeta,
        installButton: btnInstallAbility,
        toggleButton: btnToggleAbility,
        uninstallButton: btnUninstallAbility
      }
    });

    function renderAbilitiesAndEnhancements(settings) {
      abilityController.render(settings);
    }

    const automationTriggers = [
      { key: 'completed', labelKey: 'automationTriggerCompleted' },
      { key: 'failed', labelKey: 'automationTriggerFailed' },
      { key: 'stopped', labelKey: 'automationTriggerStopped' },
      { key: 'focus_time', labelKey: 'automationTriggerFocus' }
    ];
    const automationActions = [
      { key: 'none', labelKey: 'automationActionNone' },
      { key: 'notify', labelKey: 'automationActionNotify' },
      { key: 'sound', labelKey: 'automationActionSound' },
      { key: 'pomodoro', labelKey: 'automationActionPomodoro' },
      { key: 'retry', labelKey: 'automationActionRetry' },
      { key: 'prompt', labelKey: 'automationActionPrompt' }
    ];
    let automationDraftSettings = null;

    function normalizeScheduledTask(task, index) {
      const source = task && typeof task === 'object' ? task : {};
      const prompt = String(source.prompt || '').trim();
      return {
        id: String(source.id || '').trim() || 'scheduled-' + (index + 1),
        title: String(source.title || '').trim(),
        enabled: Object.prototype.hasOwnProperty.call(source, 'enabled') ? Boolean(source.enabled) : Boolean(prompt),
        projectPath: String(source.projectPath || '').trim(),
        projectName: String(source.projectName || '').trim(),
        timeOfDay: /^([01]\\d|2[0-3]):[0-5]\\d$/.test(String(source.timeOfDay || '')) ? String(source.timeOfDay) : '09:00',
        scheduleKind: source.scheduleKind === 'once' && Number.isFinite(Date.parse(String(source.scheduledAt || ''))) ? 'once' : 'daily',
        scheduledAt: String(source.scheduledAt || '').trim(),
        assignee: source.assignee === 'user' ? 'user' : 'agent',
        sourceTimePlanProjectPath: String(source.sourceTimePlanProjectPath || '').trim(),
        sourceTimePlanGeneratedAt: String(source.sourceTimePlanGeneratedAt || '').trim(),
        prompt
      };
    }

    function normalizeScheduledTasks(automation, triggers) {
      if (Array.isArray(automation.scheduledTasks)) {
        return automation.scheduledTasks.map(normalizeScheduledTask);
      }
      const legacy = triggers && triggers.scheduled_time ? triggers.scheduled_time : {};
      const prompt = String(legacy.prompt || '').trim();
      if (!prompt) return [];
      return [normalizeScheduledTask({
        id: 'scheduled-default',
        title: '',
        enabled: true,
        timeOfDay: legacy.timeOfDay || '09:00',
        prompt
      }, 0)];
    }

    function syncFirstScheduledTaskTrigger(settings) {
      const first = settings.scheduledTasks && settings.scheduledTasks[0] ? settings.scheduledTasks[0] : null;
      settings.triggers.scheduled_time = {
        notify: false,
        sound: false,
        retry: false,
        prompt: first ? String(first.prompt || '').trim() : '',
        timeOfDay: first ? String(first.timeOfDay || '09:00') : '09:00'
      };
      return settings;
    }

    function normalizeAutomationSettings(settings) {
      const automation = settings && settings.automationTasks ? settings.automationTasks : {};
      const triggers = automation.triggers || {};
      const normalized = {
        focusMinutes: Math.max(1, Math.min(240, Number(automation.focusMinutes || 25) || 25)),
        nextFocusReminderAt: String(automation.nextFocusReminderAt || ''),
        nextScheduledTaskAt: String(automation.nextScheduledTaskAt || ''),
        scheduledTasks: normalizeScheduledTasks(automation, triggers),
        triggers: {}
      };
      automationTriggers.forEach(trigger => {
        const value = triggers[trigger.key] || {};
        normalized.triggers[trigger.key] = {
          notify: Boolean(value.notify),
          sound: Boolean(value.sound),
          retry: Boolean(value.retry),
          prompt: String(value.prompt || ''),
          timeOfDay: /^([01]\\d|2[0-3]):[0-5]\\d$/.test(String(value.timeOfDay || '')) ? String(value.timeOfDay) : '09:00'
        };
      });
      return syncFirstScheduledTaskTrigger(normalized);
    }

    function getAutomationTriggerLabel(triggerKey) {
      const trigger = automationTriggers.find(item => item.key === triggerKey) || automationTriggers[0];
      return t(trigger.labelKey);
    }

    function getAutomationActionLabel(actionKey) {
      const action = automationActions.find(item => item.key === actionKey) || automationActions[0];
      return t(action.labelKey);
    }

    function getAutomationActionsForTrigger(triggerKey) {
      return triggerKey === 'scheduled_time'
        ? automationActions.filter(action => action.key === 'none' || action.key === 'prompt')
        : automationActions;
    }

    function getAutomationActionFromRule(triggerKey, rule) {
      if (!rule) return 'none';
      if (String(rule.prompt || '').trim()) return 'prompt';
      if (rule.retry) return 'retry';
      if (rule.sound) return 'sound';
      if (rule.notify && triggerKey === 'focus_time') return 'pomodoro';
      if (rule.notify) return 'notify';
      return 'none';
    }

    function applyAutomationActionToRule(triggerKey, actionKey, promptValue) {
      const rule = { notify: false, sound: false, retry: false, prompt: '' };
      const existingRule = automationDraftSettings && automationDraftSettings.triggers
        ? automationDraftSettings.triggers[triggerKey] || {}
        : {};
      if (actionKey === 'notify') {
        rule.notify = true;
      } else if (actionKey === 'sound') {
        rule.sound = true;
      } else if (actionKey === 'pomodoro') {
        rule.notify = true;
      } else if (actionKey === 'retry') {
        rule.retry = true;
      } else if (actionKey === 'prompt') {
        rule.prompt = String(promptValue || '').trim();
      }
      if (triggerKey === 'scheduled_time') {
        const inputTime = automationTimeInput && /^([01]\\d|2[0-3]):[0-5]\\d$/.test(String(automationTimeInput.value || ''))
          ? String(automationTimeInput.value)
          : '';
        const existingTime = /^([01]\\d|2[0-3]):[0-5]\\d$/.test(String(existingRule.timeOfDay || ''))
          ? String(existingRule.timeOfDay)
          : '';
        rule.timeOfDay = inputTime || existingTime || '09:00';
      }
      if (!automationDraftSettings) automationDraftSettings = normalizeAutomationSettings(currentSettings || {});
      automationDraftSettings.triggers[triggerKey] = rule;
    }

    function updateAutomationTimeDraftFromInput() {
      if (!automationDraftSettings) automationDraftSettings = normalizeAutomationSettings(currentSettings || {});
      const triggerKey = getSoloSelectValue(automationTriggerSelect) || 'completed';
      if (triggerKey !== 'scheduled_time') return;
      const rule = automationDraftSettings.triggers[triggerKey] || {};
      automationDraftSettings.triggers[triggerKey] = {
        ...rule,
        timeOfDay: automationTimeInput && /^([01]\\d|2[0-3]):[0-5]\\d$/.test(String(automationTimeInput.value || ''))
          ? String(automationTimeInput.value)
          : '09:00'
      };
      syncAutomationSummary(triggerKey, getSoloSelectValue(automationActionSelect) || 'none');
    }

    function syncAutomationSummary(triggerKey, actionKey) {
      if (!automationCurrentSummary) return;
      automationCurrentSummary.textContent = t('automationSummaryPattern')
        .replace('{trigger}', getAutomationTriggerLabel(triggerKey))
        .replace('{action}', getAutomationActionLabel(actionKey));
    }

    function updateAutomationScheduledEntry() {
      if (!automationScheduledEntryCopy) return;
      const automation = automationDraftSettings || normalizeAutomationSettings(currentSettings || {});
      const count = (automation.scheduledTasks || []).length;
      automationScheduledEntryCopy.textContent = t('automationScheduledEntry').replace('{count}', String(count));
    }

    function syncAutomationControlsFromTrigger() {
      if (!automationTriggerSelect || !automationActionSelect) return;
      if (!automationDraftSettings) automationDraftSettings = normalizeAutomationSettings(currentSettings || {});
      const triggerKey = getSoloSelectValue(automationTriggerSelect) || 'completed';
      const rule = automationDraftSettings.triggers[triggerKey] || {};
      const allowedActions = getAutomationActionsForTrigger(triggerKey);
      const currentActionKey = getAutomationActionFromRule(triggerKey, rule);
      const actionKey = allowedActions.some(action => action.key === currentActionKey) ? currentActionKey : 'none';
      if (automationActionSelect) {
        setSoloSelectOptions(automationActionSelect, allowedActions.map(action => ({
          value: action.key,
          label: t(action.labelKey)
        })));
      }
      setSoloSelectValue(automationActionSelect, actionKey);
      if (automationPromptInput) {
        automationPromptInput.style.display = actionKey === 'prompt' ? 'block' : 'none';
        automationPromptInput.value = actionKey === 'prompt' ? String(rule.prompt || '') : '';
      }
      if (automationFocusRow) {
        automationFocusRow.style.display = triggerKey === 'focus_time' || actionKey === 'pomodoro' ? 'grid' : 'none';
      }
      if (automationTimeRow) {
        automationTimeRow.style.display = triggerKey === 'scheduled_time' ? 'grid' : 'none';
      }
      if (automationFocusMinutesInput) automationFocusMinutesInput.value = String(automationDraftSettings.focusMinutes || 25);
      if (automationTimeInput) automationTimeInput.value = /^([01]\\d|2[0-3]):[0-5]\\d$/.test(String(rule.timeOfDay || '')) ? String(rule.timeOfDay) : '09:00';
      syncAutomationSummary(triggerKey, actionKey);
      updateAutomationScheduledEntry();
    }

    function updateAutomationDraftFromControls() {
      if (!automationTriggerSelect || !automationActionSelect) return;
      if (!automationDraftSettings) automationDraftSettings = normalizeAutomationSettings(currentSettings || {});
      automationDraftSettings.focusMinutes = Math.max(1, Math.min(240, Number(automationFocusMinutesInput ? automationFocusMinutesInput.value : automationDraftSettings.focusMinutes || 25) || 25));
      const triggerKey = getSoloSelectValue(automationTriggerSelect) || 'completed';
      const actionKey = getSoloSelectValue(automationActionSelect) || 'none';
      applyAutomationActionToRule(triggerKey, actionKey, automationPromptInput ? automationPromptInput.value : '');
      if (automationPromptInput) automationPromptInput.style.display = actionKey === 'prompt' ? 'block' : 'none';
      if (automationFocusRow) automationFocusRow.style.display = triggerKey === 'focus_time' || actionKey === 'pomodoro' ? 'grid' : 'none';
      if (automationTimeRow) automationTimeRow.style.display = triggerKey === 'scheduled_time' ? 'grid' : 'none';
      syncAutomationSummary(triggerKey, actionKey);
    }

    function renderAutomationSettings(settings) {
      automationDraftSettings = normalizeAutomationSettings(settings || {});
      if (automationTriggerSelect) {
        setSoloSelectOptions(automationTriggerSelect, automationTriggers.map(trigger => ({
          value: trigger.key,
          label: t(trigger.labelKey)
        })));
        setSoloSelectValue(automationTriggerSelect, getSoloSelectValue(automationTriggerSelect) || 'completed');
      }
      if (automationActionSelect) {
        const triggerKey = getSoloSelectValue(automationTriggerSelect) || 'completed';
        setSoloSelectOptions(automationActionSelect, getAutomationActionsForTrigger(triggerKey).map(action => ({
          value: action.key,
          label: t(action.labelKey)
        })));
      }
      syncAutomationControlsFromTrigger();
    }

    function collectAutomationSettings() {
      if (!automationDraftSettings) automationDraftSettings = normalizeAutomationSettings(currentSettings || {});
      updateAutomationDraftFromControls();
      const triggerKey = getSoloSelectValue(automationTriggerSelect) || 'completed';
      if (triggerKey === 'scheduled_time' && automationTimeInput) {
        const timeOfDay = /^([01]\\d|2[0-3]):[0-5]\\d$/.test(String(automationTimeInput.value || ''))
          ? String(automationTimeInput.value)
          : '09:00';
        const prompt = String(automationPromptInput ? automationPromptInput.value : '').trim();
        const currentFirst = automationDraftSettings.scheduledTasks && automationDraftSettings.scheduledTasks[0]
          ? automationDraftSettings.scheduledTasks[0]
          : null;
        if (prompt) {
          automationDraftSettings.scheduledTasks = [
            {
              ...(currentFirst || { id: 'scheduled-default', title: '', enabled: true }),
              enabled: currentFirst ? currentFirst.enabled !== false : true,
              timeOfDay,
              prompt
            },
            ...((automationDraftSettings.scheduledTasks || []).slice(currentFirst ? 1 : 0))
          ];
        } else if (currentFirst) {
          automationDraftSettings.scheduledTasks = [
            { ...currentFirst, timeOfDay, prompt: '' },
            ...((automationDraftSettings.scheduledTasks || []).slice(1))
          ];
        }
        automationDraftSettings.triggers.scheduled_time = {
          ...(automationDraftSettings.triggers.scheduled_time || {}),
          timeOfDay,
          prompt
        };
      }
      return syncFirstScheduledTaskTrigger(automationDraftSettings);
    }

    function createScheduledTaskId() {
      return 'scheduled-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    }

    function getNextScheduledTask(tasks) {
      const now = new Date();
      return (tasks || [])
        .filter(task => task && task.enabled !== false && (task.assignee === 'user' || String(task.prompt || '').trim()))
        .map(task => {
          if (task.scheduleKind === 'once' && Number.isFinite(Date.parse(String(task.scheduledAt || '')))) {
            return { task, next: new Date(Math.max(Date.parse(String(task.scheduledAt)), now.getTime() + 1000)) };
          }
          const match = /^([01]\\d|2[0-3]):([0-5]\\d)$/.exec(String(task.timeOfDay || '09:00'));
          const next = new Date(now.getTime());
          next.setHours(match ? Number(match[1]) : 9, match ? Number(match[2]) : 0, 0, 0);
          if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
          return { task, next };
        })
        .sort((a, b) => a.next.getTime() - b.next.getTime())[0] || null;
    }

    function formatScheduledDate(date) {
      if (!date) return '';
      try {
        return date.toLocaleString(currentLanguage === 'zh' ? 'zh-CN' : 'en-US', {
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        });
      } catch {
        return String(date);
      }
    }

    function updateScheduledTasksNext() {
      const automation = automationDraftSettings || normalizeAutomationSettings(currentSettings || {});
      const tasks = automation.scheduledTasks || [];
      const next = getNextScheduledTask(tasks);
      if (scheduledTasksNext) {
        scheduledTasksNext.textContent = next ? t('scheduledTasksNext').replace('{time}', formatScheduledDate(next.next)) : '';
      }
    }

    function getSelectedProjectDisplayName() {
      const projectPath = currentProjects.selectedProjectPath || activeProjectPath || '';
      if (!projectPath) return '';
      const project = (currentProjects.projects || []).find(item => item.path === projectPath)
        || (currentProjects.portfolio || []).find(item => item.path === projectPath);
      if (project && (project.name || project.path)) {
        return project.name || project.path;
      }
      const normalized = String(projectPath).replace(/[\\/]+$/, '');
      const parts = normalized.split(/[\\/]/).filter(Boolean);
      return parts[parts.length - 1] || projectPath;
    }

    function getScheduledTaskProjectName(task) {
      const projectPath = String(task && task.projectPath || '').trim();
      const project = projectPath
        ? (currentProjects.projects || []).find(item => item.path === projectPath)
          || (currentProjects.portfolio || []).find(item => item.path === projectPath)
        : null;
      if (project && (project.name || project.path)) {
        return project.name || project.path;
      }
      if (task && task.projectName) {
        return String(task.projectName);
      }
      if (!projectPath) {
        return getSelectedProjectDisplayName();
      }
      const normalized = projectPath.replace(/[\\/]+$/, '');
      const parts = normalized.split(/[\\/]/).filter(Boolean);
      return parts[parts.length - 1] || projectPath;
    }

    function updateScheduledTasksTarget() {
      if (!scheduledTasksTarget) return;
      const projectName = getSelectedProjectDisplayName();
      scheduledTasksTarget.textContent = projectName
        ? t('scheduledTasksTarget').replace('{project}', projectName)
        : t('scheduledTasksNoProject');
    }

    function renderScheduledTasksView() {
      const automation = automationDraftSettings || normalizeAutomationSettings(currentSettings || {});
      const tasks = automation.scheduledTasks || [];
      updateScheduledTasksTarget();
      updateScheduledTasksNext();
      if (!scheduledTasksList) return;
      if (tasks.length === 0) {
        scheduledTasksList.innerHTML = '<div class="scheduled-task-empty">' + escapeHtml(t('scheduledTasksEmpty')) + '</div>';
        return;
      }
      scheduledTasksList.innerHTML = tasks.map((task) => {
        const enabled = task.enabled !== false;
        const taskProjectName = getScheduledTaskProjectName(task);
        const scheduledDate = task.scheduleKind === 'once' && Number.isFinite(Date.parse(String(task.scheduledAt || '')))
          ? new Date(task.scheduledAt).toLocaleDateString('en-CA')
          : '';
        const oneTimeLabel = task.scheduleKind === 'once' && task.scheduledAt
          ? t('scheduledTaskOneTime').replace('{time}', formatScheduledDate(new Date(task.scheduledAt)))
          : '';
        return [
          '<div class="scheduled-task-card" data-scheduled-task-id="' + escapeHtml(task.id) + '">',
            '<div class="scheduled-task-top">',
              '<input type="text" class="settings-input" data-scheduled-title value="' + escapeHtml(task.title || '') + '" placeholder="' + escapeHtml(t('scheduledTaskNamePlaceholder')) + '">',
              '<button type="button" class="settings-action-btn test-btn" data-scheduled-kind data-value="' + (task.scheduleKind === 'once' ? 'once' : 'daily') + '" aria-label="' + escapeHtml(t('scheduledTaskRepeatLabel')) + '">' + escapeHtml(task.scheduleKind === 'once' ? t('scheduledTaskRepeatOnce') : t('scheduledTaskRepeatDaily')) + '</button>',
              '<input type="time" class="settings-input" data-scheduled-time value="' + escapeHtml(task.timeOfDay || '09:00') + '">',
              '<button type="button" class="settings-action-btn test-btn" data-scheduled-toggle>' + escapeHtml(enabled ? t('scheduledTaskEnabled') : t('scheduledTaskDisabled')) + '</button>',
              '<button type="button" class="settings-action-btn test-btn" data-scheduled-delete><span class="codicon codicon-trash"></span></button>',
            '</div>',
            taskProjectName ? '<div class="scheduled-task-card-target">' + escapeHtml(t('scheduledTaskTarget').replace('{project}', taskProjectName)) + '</div>' : '',
            oneTimeLabel ? '<div class="scheduled-task-card-target">' + escapeHtml(oneTimeLabel) + '</div>' : '',
            task.scheduleKind === 'once' ? '<input type="date" class="settings-input" data-scheduled-date aria-label="' + escapeHtml(t('scheduledTaskDateLabel')) + '" value="' + escapeHtml(scheduledDate) + '">' : '',
            task.assignee === 'user'
              ? '<div class="scheduled-task-card-target">' + escapeHtml(t('scheduledTaskReminder')) + '</div>'
              : '<textarea class="settings-input settings-textarea" rows="2" data-scheduled-prompt placeholder="' + escapeHtml(t('scheduledTaskPromptPlaceholder')) + '">' + escapeHtml(task.prompt || '') + '</textarea>',
          '</div>'
        ].join('');
      }).join('');
      bindScheduledTaskList();
    }

    function updateScheduledTask(taskId, updates, shouldRender, shouldPersist) {
      if (!automationDraftSettings) automationDraftSettings = normalizeAutomationSettings(currentSettings || {});
      automationDraftSettings.scheduledTasks = (automationDraftSettings.scheduledTasks || []).map(task => (
        task.id === taskId ? { ...task, ...updates } : task
      ));
      syncFirstScheduledTaskTrigger(automationDraftSettings);
      if (shouldRender) {
        renderScheduledTasksView();
      } else {
        updateScheduledTasksNext();
      }
      updateAutomationScheduledEntry();
      if (shouldPersist) {
        vscode.postMessage({ command: 'settings.update', automationTasks: {
          scheduledTaskMutations: [{ operation: 'patch', taskId, patch: updates }]
        } });
      }
    }

    function bindScheduledTaskList() {
      if (!scheduledTasksList || typeof scheduledTasksList.querySelectorAll !== 'function') return;
      scheduledTasksList.querySelectorAll('[data-scheduled-task-id]').forEach(card => {
        const taskId = card.getAttribute('data-scheduled-task-id') || '';
        const titleInput = card.querySelector('[data-scheduled-title]');
        const kindInput = card.querySelector('[data-scheduled-kind]');
        const timeInput = card.querySelector('[data-scheduled-time]');
        const dateInput = card.querySelector('[data-scheduled-date]');
        const promptInput = card.querySelector('[data-scheduled-prompt]');
        const toggleButton = card.querySelector('[data-scheduled-toggle]');
        const deleteButton = card.querySelector('[data-scheduled-delete]');
        if (titleInput) {
          titleInput.addEventListener('input', () => updateScheduledTask(taskId, { title: String(titleInput.value || '').trim() }, false, false));
          titleInput.addEventListener('change', () => updateScheduledTask(taskId, { title: String(titleInput.value || '').trim() }, false, true));
        }
        if (timeInput) {
          const updateTime = (persist) => {
            const timeOfDay = /^([01]\\d|2[0-3]):[0-5]\\d$/.test(String(timeInput.value || '')) ? String(timeInput.value) : '09:00';
            const task = (automationDraftSettings.scheduledTasks || []).find(item => item.id === taskId);
            const updates = { timeOfDay };
            if (task && task.scheduleKind === 'once') {
              const date = dateInput && dateInput.value ? String(dateInput.value) : new Date().toLocaleDateString('en-CA');
              updates.scheduledAt = new Date(date + 'T' + timeOfDay + ':00').toISOString();
            }
            updateScheduledTask(taskId, updates, false, persist);
          };
          timeInput.addEventListener('input', () => updateTime(false));
          timeInput.addEventListener('change', () => updateTime(true));
        }
        if (kindInput) {
          kindInput.addEventListener('click', () => {
            const scheduleKind = kindInput.dataset.value === 'once' ? 'daily' : 'once';
            const timeOfDay = timeInput && timeInput.value ? String(timeInput.value) : '09:00';
            const date = new Date().toLocaleDateString('en-CA');
            updateScheduledTask(taskId, {
              scheduleKind,
              scheduledAt: scheduleKind === 'once' ? new Date(date + 'T' + timeOfDay + ':00').toISOString() : ''
            }, true, true);
          });
        }
        if (dateInput) {
          dateInput.addEventListener('change', () => {
            const timeOfDay = timeInput && timeInput.value ? String(timeInput.value) : '09:00';
            if (!dateInput.value) return;
            updateScheduledTask(taskId, { scheduledAt: new Date(String(dateInput.value) + 'T' + timeOfDay + ':00').toISOString() }, true, true);
          });
        }
        if (promptInput) {
          promptInput.addEventListener('input', () => updateScheduledTask(taskId, { prompt: String(promptInput.value || '').trim() }, false, false));
          promptInput.addEventListener('change', () => updateScheduledTask(taskId, { prompt: String(promptInput.value || '').trim() }, false, true));
        }
        if (toggleButton) {
          toggleButton.addEventListener('click', () => {
            const task = (automationDraftSettings.scheduledTasks || []).find(item => item.id === taskId);
            updateScheduledTask(taskId, { enabled: !(task && task.enabled !== false) }, true, true);
          });
        }
        if (deleteButton) {
          deleteButton.addEventListener('click', () => {
            if (!automationDraftSettings) automationDraftSettings = normalizeAutomationSettings(currentSettings || {});
            automationDraftSettings.scheduledTasks = (automationDraftSettings.scheduledTasks || []).filter(task => task.id !== taskId);
            syncFirstScheduledTaskTrigger(automationDraftSettings);
            renderScheduledTasksView();
            updateAutomationScheduledEntry();
            vscode.postMessage({ command: 'settings.update', automationTasks: {
              scheduledTaskMutations: [{ operation: 'delete', taskId }]
            } });
          });
        }
      });
    }

    function addScheduledTaskFromPanel() {
      const prompt = String(scheduledTaskPromptInput ? scheduledTaskPromptInput.value : '').trim();
      if (!prompt) return;
      if (!automationDraftSettings) automationDraftSettings = normalizeAutomationSettings(currentSettings || {});
      const timeOfDay = scheduledTaskTimeInput && /^([01]\\d|2[0-3]):[0-5]\\d$/.test(String(scheduledTaskTimeInput.value || ''))
        ? String(scheduledTaskTimeInput.value)
        : '09:00';
      const projectPath = currentProjects.selectedProjectPath || activeProjectPath || '';
      const scheduleKind = scheduledTaskKindInput && scheduledTaskKindInput.dataset.value === 'once' ? 'once' : 'daily';
      const scheduledDate = scheduledTaskDateInput && scheduledTaskDateInput.value
        ? String(scheduledTaskDateInput.value)
        : new Date().toLocaleDateString('en-CA');
      const addedTask = {
          id: createScheduledTaskId(),
          title: String(scheduledTaskTitleInput ? scheduledTaskTitleInput.value : '').trim(),
          enabled: true,
          projectPath,
          projectName: getSelectedProjectDisplayName(),
          timeOfDay,
          scheduleKind,
          scheduledAt: scheduleKind === 'once' ? new Date(scheduledDate + 'T' + timeOfDay + ':00').toISOString() : '',
          prompt
        };
      automationDraftSettings.scheduledTasks = [...(automationDraftSettings.scheduledTasks || []), addedTask];
      syncFirstScheduledTaskTrigger(automationDraftSettings);
      if (scheduledTaskTitleInput) scheduledTaskTitleInput.value = '';
      if (scheduledTaskPromptInput) scheduledTaskPromptInput.value = '';
      renderScheduledTasksView();
      updateAutomationScheduledEntry();
      vscode.postMessage({ command: 'settings.update', automationTasks: {
        scheduledTaskMutations: [{ operation: 'add', taskId: addedTask.id, task: addedTask }]
      } });
    }

    function isFocusTimerEnabled(settings) {
      const rule = settings && settings.triggers && settings.triggers.focus_time ? settings.triggers.focus_time : {};
      return Boolean(rule.notify || rule.sound);
    }

    function formatFocusRemaining(milliseconds) {
      const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
    }

    function updateFocusTimerView() {
      const automation = automationDraftSettings || normalizeAutomationSettings(currentSettings || {});
      const enabled = isFocusTimerEnabled(automation);
      const minutes = Math.max(1, Math.min(240, Number(automation.focusMinutes || 25) || 25));
      const nextAt = automation.nextFocusReminderAt ? Date.parse(automation.nextFocusReminderAt) : 0;
      const now = Date.now();
      const totalMs = minutes * 60 * 1000;
      const remainingMs = enabled && nextAt ? nextAt - now : 0;
      const progress = enabled && nextAt ? Math.max(0, Math.min(1, 1 - (remainingMs / totalMs))) : 0;
      if (focusTimerMinutesInput && document.activeElement !== focusTimerMinutesInput) {
        focusTimerMinutesInput.value = String(minutes);
      }
      if (focusTimerCountdown) {
        focusTimerCountdown.textContent = enabled ? formatFocusRemaining(remainingMs) : '--:--';
      }
      if (focusTimerState) {
        focusTimerState.textContent = enabled
          ? (remainingMs <= 0 ? t('focusTimerDue') : t('focusTimerRunning'))
          : t('focusTimerIdle');
      }
      if (btnToggleFocusTimer) {
        btnToggleFocusTimer.classList.toggle('is-active', enabled);
        if (typeof btnToggleFocusTimer.style.setProperty === 'function') {
          btnToggleFocusTimer.style.setProperty('--focus-progress', Math.round(progress * 360) + 'deg');
        } else {
          btnToggleFocusTimer.style['--focus-progress'] = Math.round(progress * 360) + 'deg';
        }
      }
      if (btnStopFocusTimer) {
        btnStopFocusTimer.disabled = !enabled;
      }
      updateScheduledTasksNext();
    }

    function restartFocusTimerTick() {
      if (focusTimerTick) {
        clearTimeout(focusTimerTick);
        focusTimerTick = null;
      }
      const tick = () => {
        updateFocusTimerView();
        focusTimerTick = setTimeout(tick, 1000);
        if (focusTimerTick && typeof focusTimerTick.unref === 'function') {
          focusTimerTick.unref();
        }
      };
      tick();
    }

    function buildSettingsUpdatePayload(automationTasks) {
      const payload = { command: 'settings.update' };
      const currentAutomation = normalizeAutomationSettings({ automationTasks: currentSettings && currentSettings.automationTasks });
      const automationPatch = {};
      if (automationDirtyKeys.has('focusMinutes') && automationTasks.focusMinutes !== currentAutomation.focusMinutes) automationPatch.focusMinutes = automationTasks.focusMinutes;
      if (automationDirtyKeys.has('scheduledTasks') && JSON.stringify(automationTasks.scheduledTasks || []) !== JSON.stringify(currentAutomation.scheduledTasks || [])) automationPatch.scheduledTasks = automationTasks.scheduledTasks || [];
      Object.keys(automationTasks.triggers || {}).forEach(key => {
        if (!automationDirtyKeys.has('trigger:' + key)) return;
        const nextRule = automationTasks.triggers[key] || {};
        const currentRule = currentAutomation.triggers[key] || {};
        const leafPatch = {};
        ['notify', 'sound', 'retry', 'prompt', 'timeOfDay'].forEach(leaf => {
          if (JSON.stringify(nextRule[leaf]) !== JSON.stringify(currentRule[leaf])) leafPatch[leaf] = nextRule[leaf];
        });
        if (Object.keys(leafPatch).length) {
          if (!automationPatch.triggerPatches) automationPatch.triggerPatches = {};
          automationPatch.triggerPatches[key] = leafPatch;
        }
      });
      const preferencePatch = {};
      agentModelDirtyKeys.forEach(key => {
        if (agentModelPreferenceMap[key] !== ((currentSettings && currentSettings.agentModelPreferences) || {})[key]) preferencePatch[key] = agentModelPreferenceMap[key];
      });
      const candidates = {
        cliPath: getEffectiveSettingCliPath(),
        agentModelPreferences: preferencePatch,
        cognitiveEngineAgent: settingCognitiveEngineAgent ? getSoloSelectValue(settingCognitiveEngineAgent) : 'follow_main',
        openCodeProvider: getSoloSelectValue(settingOpenCodeProvider) || (currentSettings && currentSettings.openCodeProvider) || '',
        language: getSoloSelectValue(settingLanguage),
        globalPrompt: settingGlobalPrompt.value.trim(),
        globalDataPath: settingGlobalDataPath ? settingGlobalDataPath.value.trim() : '',
        reviewerCliPath: getEffectiveReviewerCliPath(),
        collaborationReviewMode: settingCollaborationReviewMode ? getSoloSelectValue(settingCollaborationReviewMode) : 'high_risk',
        automationTasks: automationPatch
      };
      Object.keys(candidates).forEach(key => {
        if (!settingsDirtyKeys.has(key)) return;
        if (key === 'automationTasks' || key === 'agentModelPreferences') {
          if (Object.keys(candidates[key]).length) payload[key] = candidates[key];
          return;
        }
        if (JSON.stringify(candidates[key]) !== JSON.stringify(currentSettings && currentSettings[key])) payload[key] = candidates[key];
      });
      if (settingsDirtyKeys.has('openCodeSecret') && settingOpenCodeApiKey && settingOpenCodeApiKey.value.trim()) {
        payload.openCodeApiKey = settingOpenCodeApiKey.value.trim();
      }
      if (settingsDirtyKeys.has('openCodeSecret') && openCodeApiKeyRemovalRequested) {
        payload.openCodeRemoveApiKey = true;
      }
      return payload;
    }

    function renderTelegramSettingsStatus() {
      if (!telegramBindingStatus) return;
      telegramBindingStatus.textContent = !currentSettings || !currentSettings.telegramEnabled ? t('telegramOff')
        : currentSettings.telegramChatId ? t('telegramBound') : t('telegramWaiting');
      if (btnTelegramUnbind) btnTelegramUnbind.style.display = currentSettings && currentSettings.telegramChatId ? '' : 'none';
    }

    function setFocusTimerEnabled(enabled) {
      const automation = normalizeAutomationSettings({ automationTasks: automationDraftSettings || (currentSettings && currentSettings.automationTasks) || {} });
      const minutes = Math.max(1, Math.min(240, Number(focusTimerMinutesInput ? focusTimerMinutesInput.value : automation.focusMinutes || 25) || 25));
      automation.focusMinutes = minutes;
      automation.nextFocusReminderAt = enabled ? new Date(Date.now() + minutes * 60 * 1000).toISOString() : '';
      automation.triggers.focus_time = {
        notify: Boolean(enabled),
        sound: false,
        retry: false,
        prompt: ''
      };
      automationDraftSettings = automation;
      syncAutomationControlsFromTrigger();
      updateFocusTimerView();
      vscode.postMessage({
        command: 'settings.update',
        automationTasks: {
          focusMinutes: minutes,
          triggerPatches: {
            focus_time: { notify: Boolean(enabled), sound: false, retry: false, prompt: '' }
          }
        }
      });
    }

    async function playAutomationTone() {
      return SoloMapWebview.playAutomationTone();
    }

    renderGlobalFocus(currentProjects.portfolio, currentProjects.selectedProjectPath);

    function requestSettings(mode = 'full') {
      latestSettingsRequestId = 'sidebar-settings-' + (++settingsRequestSeq);
      latestSettingsRequestMode = mode;
      vscode.postMessage({
        command: 'settings.get',
        requestId: latestSettingsRequestId,
        mode
      });
    }

    function markSettingsDirty(target) {
      const control = target && target.closest ? (target.closest('[data-solo-select]') || target) : target;
      const id = String(control && control.id || target && target.id || '');
      let key = '';
      if (id === 'setting-cli-select' || id === 'setting-clipath-custom') key = 'cliPath';
      else if (id === 'setting-agent-model-select') {
        key = 'agentModelPreferences';
        const family = getAgentFamilyKey(getEffectiveSettingCliPath());
        if (family) agentModelDirtyKeys.add(family);
      }
      else if (id === 'setting-cognitive-engine-agent') key = 'cognitiveEngineAgent';
      else if (id === 'setting-opencode-provider') key = 'openCodeProvider';
      else if (id === 'setting-opencode-api-key') key = 'openCodeSecret';
      else if (id === 'setting-language') key = 'language';
      else if (id === 'setting-global-prompt') key = 'globalPrompt';
      else if (id === 'setting-global-data-path') key = 'globalDataPath';
      else if (id === 'setting-reviewer-cli-select' || id === 'setting-reviewer-clipath-custom') key = 'reviewerCliPath';
      else if (id === 'setting-collaboration-review-mode') key = 'collaborationReviewMode';
      else if (id === 'setting-telegram-enabled') key = 'telegramEnabled';
      else if (id === 'setting-telegram-token') key = 'telegramBotToken';
      else if (id.startsWith('automation-')) {
        key = 'automationTasks';
        if (id === 'automation-focus-minutes') automationDirtyKeys.add('focusMinutes');
        else automationDirtyKeys.add('trigger:' + (getSoloSelectValue(automationTriggerSelect) || 'completed'));
      }
      if (key) settingsDirtyKeys.add(key);
    }

    if (settingsPanel) {
      settingsPanel.addEventListener('input', event => {
        if (event && event.target && event.target.closest && event.target.closest('#feedback-panel')) return;
        settingsEditRevision += 1;
        settingsFormDirty = true;
        markSettingsDirty(event.target);
      });
      settingsPanel.addEventListener('change', event => {
        if (event && event.target && event.target.closest && event.target.closest('#feedback-panel')) return;
        settingsEditRevision += 1;
        settingsFormDirty = true;
        markSettingsDirty(event.target);
      });
      settingsPanel.addEventListener('click', event => {
        if (event.target && event.target.closest && event.target.closest('[data-solo-option-value]')) {
          settingsFormDirty = true;
          settingsEditRevision += 1;
          markSettingsDirty(event.target);
        }
      });
    }

    // Request configurations and nodes on load
    renderPortfolioFilters();
    vscode.postMessage({ command: 'getNodes' });
    requestSettings('snapshot');
    vscode.postMessage({ command: 'project.getAll' });
    vscode.postMessage({ command: 'collaboration.getRooms' });
    vscode.postMessage({ command: 'getDailyReview' });
    loadSidebarUiState('global');

    // Handle messages
    window.addEventListener('message', event => {
      const message = event.data;
      const isSourceMessage = message.command === 'sourceSnapshotResolved' || message.command === 'sourceStatusResolved' || message.command === 'sourceActionSettled';
      if (!isSourceMessage && Number(message.projectGeneration ?? message.projects?.projectGeneration) < projectGeneration) return;
      if (pendingProjectSelectionPath && ['nodesUpdated', 'sidebarSoloConversationLoaded', 'sidebarStepConversationLoaded',
        'sidebarProjectConversationLoaded', 'sidebarProjectConversationSnapshotLoaded'].includes(message.command)) return;
      switch (message.command) {
        case 'sourceSnapshotResolved': {
          const projectPath = String(message.projectPath || '');
          const state = projectSourceState(projectPath);
          if (!projectPath || message.requestId !== state.requestId || Number(message.sourceEpoch || 0) !== state.sourceEpoch
            || Number(message.projectGeneration || 0) !== state.requestGeneration || state.requestGeneration !== projectGeneration) break;
          state.loading = false;
          state.error = String(message.error || '');
          if (message.snapshot) state.snapshot = message.snapshot;
          updateProjectSourcePanel(projectPath);
          break;
        }
        case 'sourceStatusResolved': {
          const projectPath = String(message.projectPath || '');
          const state = projectSourceState(projectPath);
          if (!projectPath || message.requestId !== state.requestId || Number(message.sourceEpoch || 0) !== state.sourceEpoch
            || Number(message.projectGeneration || 0) !== state.requestGeneration || state.requestGeneration !== projectGeneration
            || !state.snapshot || !message.status) break;
          state.snapshot = { ...state.snapshot, ...message.status };
          updateProjectSourcePanel(projectPath, true);
          break;
        }
        case 'sourceActionSettled': {
          const projectPath = String(message.projectPath || '');
          const state = projectSourceState(projectPath);
          if (!projectPath || message.requestId !== state.requestId || Number(message.sourceEpoch || 0) !== state.sourceEpoch
            || Number(message.projectGeneration || 0) !== state.requestGeneration || state.requestGeneration !== projectGeneration) break;
          state.actionPending = false;
          state.error = message.success ? '' : String(message.error || 'action_failed');
          if (message.snapshot) state.snapshot = message.snapshot;
          if (message.success && message.snapshot) {
            state.createOpen = false;
            state.createDraft = '';
            const branch = message.snapshot.currentBranch || (message.snapshot.detachedHead ? 'HEAD ' + message.snapshot.detachedHead : '');
            state.actionMessage = branch
              ? (currentLanguage === 'zh' ? '已切换到 ' + branch : 'Switched to ' + branch)
              : (currentLanguage === 'zh' ? '分支操作已完成。' : 'Branch action completed.');
            saveSidebarInteractionState();
          }
          updateProjectSourcePanel(projectPath);
          break;
        }
        case 'uiStateLoaded': {
          if (message.view !== 'sidebar') break;
          if (!message.loadRequestId || uiStateLoadRequestIds.get(message.scopeKey) !== message.loadRequestId) break;
          const observedRevision = uiStateLoadRevisions.get(message.scopeKey) || 0;
          if (message.scopeKey === 'global') {
            uiStateLoadRequestIds.delete('global');
            uiStateLoadRevisions.delete('global');
            if ((uiStateLeafEditRevisions.get('global\\nportfolioFilter') || 0) > observedRevision) break;
            const savedFilter = message.state?.portfolioFilter;
            const filter = typeof savedFilter === 'string' && Object.hasOwn(portfolioFilterLabels, savedFilter) ? savedFilter : 'all';
            if (filter === activePortfolioFilter) break;
            activePortfolioFilter = filter;
            renderPortfolioFilters();
            renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
            break;
          }
          if (message.scopeKey !== currentProjects.selectedProjectPath) break;
          const state = Object.fromEntries(Object.entries(message.state || {}).filter(([key]) => (uiStateLeafEditRevisions.get(message.scopeKey + '\\n' + key) || 0) <= observedRevision));
          const composerStateKeys = ['soloDraft', 'flowDraft', 'continueDraft', 'conversationMode'];
          const hasNewerLocalComposerState = composerStateKeys.some(key => (uiStateLeafEditRevisions.get(message.scopeKey + '\\n' + key) || 0) > observedRevision);
          const localComposerInput = hasNewerLocalComposerState && portfolioList && portfolioList.querySelectorAll
            ? Array.from(portfolioList.querySelectorAll('[data-project-conversation-input]')).find(input => input.getAttribute('data-project-path') === String(message.scopeKey || '')) || null
            : null;
          const storedInteraction = sidebarInteractionFromState(state);
          const remoteInteraction = Object.keys(storedInteraction).length ? storedInteraction : (state.interactionState && typeof state.interactionState === 'object' ? state.interactionState : {});
          const mergedFlat = flattenSidebarInteraction(remoteInteraction);
          // Older releases also stored the global filter in project snapshots.
          mergedFlat.delete('activePortfolioFilter');
          flattenSidebarInteraction(currentSidebarInteractionState()).forEach((value, key) => {
            if ((uiStateLeafEditRevisions.get(message.scopeKey + '\\ninteraction.' + key) || 0) > observedRevision) mergedFlat.set(key, value);
          });
          const interaction = sidebarInteractionFromState(Object.fromEntries([...mergedFlat].map(([key, value]) => ['interaction.' + key, value])));
          issueDraftTitle = typeof interaction.issueDraftTitle === 'string' ? interaction.issueDraftTitle : '';
          issueDraftBody = typeof interaction.issueDraftBody === 'string' ? interaction.issueDraftBody : '';
          issueDraftCategory = typeof interaction.issueDraftCategory === 'string' ? interaction.issueDraftCategory : '';
          issueDraftPriority = typeof interaction.issueDraftPriority === 'string' ? interaction.issueDraftPriority : '';
          quickIssueDraftTitle = typeof interaction.quickIssueDraftTitle === 'string' ? interaction.quickIssueDraftTitle : '';
          expandedIssueNumber = Number.isFinite(Number(interaction.expandedIssueNumber)) ? Number(interaction.expandedIssueNumber) : 0;
          issuePanelExpanded = interaction.issuePanelExpanded === true;
          deliveryActionPanelExpanded = interaction.deliveryActionPanelExpanded === true;
          issueFormOpen = interaction.issueFormOpen === true;
          const source = projectSourceState(String(message.scopeKey || ''));
          source.expanded = interaction.sourcePanelExpanded === true;
          source.search = typeof interaction.sourceSearch === 'string' ? interaction.sourceSearch : '';
          source.createOpen = interaction.sourceCreateOpen === true;
          source.createDraft = typeof interaction.sourceCreateDraft === 'string' ? interaction.sourceCreateDraft : '';
          for (const value of [roadmapRevisionDrafts, projectContinueNodeSelections, projectConversationModes,
            projectConversationAgentSelections, projectConversationModelSelections, projectContinueFiles, projectSoloFiles,
            projectSoloDrafts, projectContinueDrafts, sidebarExpandedConversations, sidebarLogsExpandedConversations]) Object.keys(value).forEach(key => delete value[key]);
          intelligenceDrafts.clear();
          Object.assign(roadmapRevisionDrafts, interaction.roadmapRevisionDrafts || {});
          Object.assign(projectContinueNodeSelections, interaction.projectContinueNodeSelections || {});
          Object.assign(projectConversationModes, interaction.projectConversationModes || {});
          Object.assign(projectConversationAgentSelections, interaction.projectConversationAgentSelections || {});
          Object.assign(projectConversationModelSelections, interaction.projectConversationModelSelections || {});
          Object.assign(projectContinueFiles, interaction.projectContinueFiles || {});
          Object.assign(projectSoloFiles, interaction.projectSoloFiles || {});
          Object.assign(projectSoloDrafts, interaction.projectSoloDrafts || {});
          Object.assign(projectContinueDrafts, interaction.projectContinueDrafts || {});
          Object.entries(interaction.intelligenceDrafts || {}).forEach(([key, value]) => intelligenceDrafts.set(key, String(value || '')));
          Object.assign(sidebarExpandedConversations, interaction.sidebarExpandedConversations || {});
          Object.assign(sidebarLogsExpandedConversations, interaction.sidebarLogsExpandedConversations || {});
          collaborationExpandedMessageIds.clear();
          Object.entries(interaction.collaborationExpandedMessageIds || {}).forEach(([id, expanded]) => { if (expanded) collaborationExpandedMessageIds.add(id); });
          intelligenceView = typeof interaction.intelligenceView === 'string' ? interaction.intelligenceView : intelligenceView;
          intelligenceConversationId = typeof interaction.intelligenceConversationId === 'string' ? interaction.intelligenceConversationId : intelligenceConversationId;
          lastSidebarInteractionFlat = flattenSidebarInteraction(interaction);
          const projectPath = String(message.scopeKey || '');
          if (projectPath && projectPath !== 'global') {
            if (typeof state.soloDraft === 'string') projectSoloDrafts[projectPath] = state.soloDraft;
            if (typeof state.flowDraft === 'string') projectContinueDrafts['flow:' + projectPath] = state.flowDraft;
            if (typeof state.continueDraft === 'string') projectContinueDrafts[getProjectContinueDraftKey(projectPath)] = state.continueDraft;
            if (typeof state.conversationMode === 'string') projectConversationModes[projectPath] = state.conversationMode;
          }
          if (localComposerInput) {
            projectConversationModes[projectPath] = localComposerInput.getAttribute('data-conversation-mode') || 'continue';
            rememberProjectConversationInput(localComposerInput, false, false);
            if (pendingAsyncPortfolioRender) pendingAsyncPortfolioRender.preserveComposerInput = true;
          }
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath, '', Boolean(localComposerInput));
          break;
        }
        case 'intelligenceConversationsLoaded':
          intelligenceConversations = Array.isArray(message.conversations) ? message.conversations : [];
          renderIntelligenceRecent();
          break;
        case 'intelligenceConversationLoaded':
          if (message.conversationId !== intelligenceConversationId || intelligenceView !== 'thread') break;
          if (!message.conversation) {
            intelligenceError.textContent = t('intelligenceError');
            intelligenceError.style.display = 'block';
            break;
          }
          intelligenceConversation = message.conversation;
          renderIntelligenceThread();
          break;
        case 'intelligenceReplyLoaded':
          if (message.requestId !== intelligencePendingRequest) break;
          intelligencePendingRequest = '';
          intelligenceSend.disabled = !intelligenceInput.value.trim();
          if (intelligenceView === 'thread' && intelligenceConversationId === intelligencePendingConversationId) {
            intelligenceConversation = message.conversation;
            intelligenceConversationId = message.conversation.id;
            renderIntelligenceThread();
          }
          intelligencePendingText = '';
          intelligencePendingConversationId = '';
          break;
        case 'intelligenceReplyAccepted':
          if (message.requestId !== intelligencePendingRequest) break;
          renderIntelligenceThread();
          break;
        case 'intelligenceReplyFailed':
          if (message.requestId !== intelligencePendingRequest) break;
          intelligencePendingRequest = '';
          const failedConversationId = intelligencePendingConversationId;
          const savedDraft = intelligenceDrafts.get(failedConversationId) || '';
          intelligenceDrafts.set(failedConversationId, intelligencePendingText + (savedDraft ? '\\n\\n' + savedDraft : ''));
          const showingFailedConversation = intelligenceConversationId === failedConversationId
            && (intelligenceView === 'thread' || (intelligenceView === 'home' && !failedConversationId));
          if (showingFailedConversation) {
            const currentDraft = intelligenceInput.value;
            intelligenceInput.value = intelligencePendingText + (currentDraft ? '\\n\\n' + currentDraft : '');
            intelligenceDrafts.set(failedConversationId, intelligenceInput.value);
          }
          intelligencePendingText = '';
          intelligencePendingConversationId = '';
          intelligenceSend.disabled = !intelligenceInput.value.trim();
          renderIntelligenceThread();
          if (showingFailedConversation) {
            intelligenceError.textContent = t('intelligenceError');
            intelligenceError.style.display = 'block';
          }
          break;
        case 'intelligenceLoadFailed':
          intelligenceError.textContent = t('intelligenceError');
          intelligenceError.style.display = 'block';
          break;
        case 'projectSelectionChanged':
          if (pendingProjectSelectionInteractionId && message.interactionId !== pendingProjectSelectionInteractionId) break;
          if (Number(message.generation) < projectGeneration) break;
          projectGeneration = Number(message.generation) || 0;
          projectSourceStates.forEach(state => {
            if (state.requestGeneration >= projectGeneration) return;
            state.loading = false;
            state.actionPending = false;
            state.requestId = '';
            state.actionMessage = '';
          });
          pendingProjectSelectionPath = '';
          pendingProjectSelectionInteractionId = '';
          if (message.projectRoot !== activeProjectPath) {
            if (message.projectRoot) activateProjectInSidebar(message.projectRoot);
            else {
              resetProjectScopedState('', true);
              currentProjects.selectedProjectPath = '';
              renderProjects(currentProjects.projects, '');
              renderPortfolioFromAsyncUpdate(currentProjects.portfolio, '');
            }
            renderSidebar(currentNodes);
          }
          scheduleSelectedProjectSourceRead();
          break;
        case 'nodesUpdated':
          if (Number(message.projectGeneration) < projectGeneration) break;
          if (message.projectPath && activeProjectPath && message.projectPath !== activeProjectPath) {
            return;
          }
          if (message.projectPath && !activeProjectPath) {
            activeProjectPath = message.projectPath;
          }
          const nodesGeneration = Number(message.projectGeneration ?? projectGeneration);
          const nodesMessage = JSON.stringify([activeProjectPath, nodesGeneration, message.nodes || []]);
          if (nodesMessage === lastNodesMessage) break;
          lastNodesMessage = nodesMessage;
          currentNodes = message.nodes || [];
          renderSidebar(message.nodes);
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          coreNodesProjectPath = message.projectPath || activeProjectPath;
          coreNodesGeneration = nodesGeneration;
          reportSidebarCoreReady();
          break;

        case 'navigationReady': {
          const startedAt = navigationStartedAt.get(message.interactionId);
          if (startedAt !== undefined) {
            navigationStartedAt.delete(message.interactionId);
            vscode.postMessage({ command: 'interactionCompleted', interactionId: message.interactionId, elapsedMs: performance.now() - startedAt });
          }
          break;
        }
        case 'settingsLoaded':
          if (message.requestId && message.requestId !== latestSettingsRequestId) break;
          const firstSettings = !settingsDataLoaded && message.hydrated !== false;
          if (message.hydrated !== false) settingsDataLoaded = true;
          reportSidebarCoreReady();
          const loadedSettings = message.settings || {};
          const authoritativeHydration = message.hydrated === true
            || (message.hydrated === undefined && latestSettingsRequestMode === 'full');
          const defaultAgentChanged = (loadedSettings.cliPath || 'agy') !== (currentSettings.cliPath || 'agy');
          currentSettings = loadedSettings;
          if (!settingsFormDirty && !settingsSavePending) {
            settingsDirtyKeys.clear();
            automationDirtyKeys.clear();
            agentModelDirtyKeys.clear();
          }
          if (settingTelegramEnabled && !settingsDirtyKeys.has('telegramEnabled')) {
            setSoloSelectValue(settingTelegramEnabled, currentSettings.telegramEnabled ? 'on' : 'off');
          }
          if (settingTelegramToken && !settingsDirtyKeys.has('telegramBotToken')) settingTelegramToken.value = '';
          const loadedPreferences = loadedSettings.agentModelPreferences || {};
          if (!settingsDirtyKeys.has('agentModelPreferences')) {
            Object.keys(agentModelPreferenceMap).forEach(key => delete agentModelPreferenceMap[key]);
            Object.assign(agentModelPreferenceMap, loadedPreferences);
          } else {
            new Set([...Object.keys(agentModelPreferenceMap), ...Object.keys(loadedPreferences)]).forEach(key => {
              if (agentModelDirtyKeys.has(key)) return;
              if (Object.prototype.hasOwnProperty.call(loadedPreferences, key)) agentModelPreferenceMap[key] = loadedPreferences[key];
              else delete agentModelPreferenceMap[key];
            });
          }
          if (!settingsDirtyKeys.has('cliPath')) applySettingCliPath(loadedSettings.cliPath || 'agy');
          if (firstSettings || defaultAgentChanged) syncComposerAgentDefaults();
          if (settingCognitiveEngineAgent && !settingsDirtyKeys.has('cognitiveEngineAgent')) {
            setSoloSelectValue(settingCognitiveEngineAgent, loadedSettings.cognitiveEngineAgent && loadedSettings.cognitiveEngineAgent !== 'local_only' ? loadedSettings.cognitiveEngineAgent : 'follow_main');
          }
          if (!settingsDirtyKeys.has('globalPrompt')) settingGlobalPrompt.value = loadedSettings.globalPrompt || '';
          if (settingGlobalDataPath && !settingsDirtyKeys.has('globalDataPath')) settingGlobalDataPath.value = loadedSettings.globalDataPath || '';
          if (!settingsDirtyKeys.has('reviewerCliPath')) applyReviewerCliPath(loadedSettings.reviewerCliPath || '');
          if (settingCollaborationReviewMode && !settingsDirtyKeys.has('collaborationReviewMode')) {
            setSoloSelectValue(settingCollaborationReviewMode, loadedSettings.collaborationReviewMode || 'high_risk');
          }
          syncOpenCodeSettings();
          syncSettingAgentModelSelect();
          ensureAgentModelsLoaded(getEffectiveSettingCliPath(), 'settings');
          renderProAccount(currentSettings);
          renderAbilitiesAndEnhancements(loadedSettings);
          if (!settingsDirtyKeys.has('automationTasks')) renderAutomationSettings(loadedSettings);
          if (!settingsDirtyKeys.has('language')) setSoloSelectValue(settingLanguage, loadedSettings.language || 'zh');
          currentLanguage = getSoloSelectValue(settingLanguage);
          applyLanguage();
          restartFocusTimerTick();
          renderCollaborationPanel();
          syncAgentImpactSettings(loadedSettings);
          if (((message.requestId && authoritativeHydration && message.enriched !== true) || defaultAgentChanged)
            && settingsPanel && settingsPanel.style.display === 'block') {
            requestDependencyCheck();
          }
          break;

        case 'settingsSaved':
          if (!pendingSettingsSave || pendingSettingsSave.requestId !== message.requestId) break;
          settingsSavePending = false;
          settingsFormDirty = settingsEditRevision !== pendingSettingsSave.revision;
          if (!settingsFormDirty) {
            settingsDirtyKeys.clear();
            automationDirtyKeys.clear();
            agentModelDirtyKeys.clear();
          }
          pendingSettingsSave = null;
          latestSettingsRequestId = '';
          syncAgentImpactSettings(message.settings || currentSettings);
          if (settingsFormDirty) break;
          currentSettings = message.settings || currentSettings;
          if (settingTelegramToken) settingTelegramToken.value = '';
          if (settingTelegramToken) settingTelegramToken.placeholder = currentSettings.telegramBotTokenConfigured ? t('telegramTokenSaved') : t('telegramTokenPlaceholder');
          renderTelegramSettingsStatus();
          openCodeApiKeyRemovalRequested = false;
          if (settingOpenCodeApiKey) {
            settingOpenCodeApiKey.value = '';
            settingOpenCodeApiKey.type = 'password';
          }
          syncOpenCodeSettings();
          break;

        case 'openCodeApiKeyStatusLoaded':
          if (message.openCodeProvider === getSoloSelectValue(settingOpenCodeProvider)) {
            currentSettings.openCodeApiKeyConfigured = Boolean(message.configured);
            openCodeApiKeyRemovalRequested = false;
            renderOpenCodeApiKeyStatus();
          }
          break;

        case 'globalPromptReviewStarted':
          if (btnReviewGlobalPrompt) btnReviewGlobalPrompt.disabled = true;
          if (cliTestBadge) {
            cliTestBadge.style.display = 'block';
            cliTestBadge.textContent = t('reviewGlobalPromptStarted');
          }
          break;

        case 'globalPromptReviewCompleted':
          if (btnReviewGlobalPrompt) btnReviewGlobalPrompt.disabled = false;
          if (message.success && typeof message.globalPrompt === 'string' && settingGlobalPrompt.value === globalPromptReviewDraft) {
            settingGlobalPrompt.value = message.globalPrompt;
          }
          globalPromptReviewDraft = null;
          if (cliTestBadge) {
            cliTestBadge.style.display = 'block';
            cliTestBadge.textContent = message.message || (message.success ? t('reviewGlobalPromptUpdated') : '');
          }
          break;

        case 'automationPlaySound':
          if (message.pageId !== automationSoundPageId) break;
          void playAutomationTone().then(played => vscode.postMessage({ command: 'automationSoundPlayed', pageId: automationSoundPageId, deliveryId: message.deliveryId, token: message.token, played }));
          break;

        case 'timePlansLoaded':
          renderTimePlanDrafts(message.plans || []);
          break;

        case 'agentModelsLoaded': {
          const catalog = message.catalog || getAutoOnlyModelCatalog(message.targetId || '');
          agentModelCatalogs[String(catalog.family || getAgentFamilyKey(message.agentCli || currentCliPath || 'agy')).toLowerCase()] = catalog;
          syncOpenCodeSettings();
          syncSettingAgentModelSelect();
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          break;
        }

        case 'projectsLoaded':
          if (Number(message.projects.projectGeneration) < projectGeneration) break;
          projectGeneration = Number(message.projects.projectGeneration) || projectGeneration;
          projectDataLoaded = true;
          const previousSelectedProjectPath = currentProjects.selectedProjectPath;
          const previousProjectDataRoot = String(currentProjects.globalStore && currentProjects.globalStore.dataPath || '');
          const incomingProjectDataRoot = String(message.projects.globalStore && message.projects.globalStore.dataPath || previousProjectDataRoot);
          const projectDataRootChanged = Boolean(previousProjectDataRoot && incomingProjectDataRoot && previousProjectDataRoot !== incomingProjectDataRoot);
          const incomingSelectedProjectPath = message.projects.selectedProjectPath || '';
          const selectedProjectPath = projectDataRootChanged
            ? incomingSelectedProjectPath
            : activeProjectPath && incomingSelectedProjectPath && incomingSelectedProjectPath !== activeProjectPath
              ? activeProjectPath
              : incomingSelectedProjectPath;
          if (projectDataRootChanged) {
            pendingProjectSelectionPath = '';
            pendingProjectSelectionInteractionId = '';
            coreConversationProjects.clear();
            for (const action of pendingSidebarAgentActions.values()) SoloMapWebview.acknowledgeMessage(action.id);
            pendingSidebarAgentActions.clear();
            pendingConversationContinuations.clear();
            for (const timer of uiStateSaveTimers.values()) clearTimeout(timer);
            uiStateSaveTimers.clear();
            uiStateLoadRevisions.clear();
            uiStateLoadRequestIds.clear();
            uiStateLeafEditRevisions.clear();
            sidebarProjectInteractionStates.clear();
            projectSourceStates.clear();
            activeProjectPath = '';
            resetProjectScopedState(selectedProjectPath, true);
            loadSidebarUiState('global');
            renderSidebar(currentNodes);
          } else if (
            selectedProjectPath &&
            activeProjectPath &&
            selectedProjectPath !== activeProjectPath
          ) {
            resetProjectScopedState(selectedProjectPath, true);
            renderSidebar(currentNodes);
          } else if (selectedProjectPath && !activeProjectPath) {
            activeProjectPath = selectedProjectPath;
          }
          currentProjects.projects = message.projects.projects || [];
          currentProjects.selectedProjectPath = selectedProjectPath || '';
          if (currentProjects.selectedProjectPath && (projectDataRootChanged || previousSelectedProjectPath !== currentProjects.selectedProjectPath)) {
            loadSidebarUiState(currentProjects.selectedProjectPath);
          }
          currentProjects.portfolio = normalizePortfolioDerivedSignals(mergePortfolioUpdate(
            currentProjects.portfolio,
            message.projects.portfolio || [],
            currentProjects.projects,
            message.projects.updatedProjectPaths
          ));
          if (message.projects.globalStore) {
            currentProjects.globalStore = message.projects.globalStore;
          }
          if (message.projects.recentConversationSnapshot && currentProjects.selectedProjectPath) {
            const recentSnapshot = message.projects.recentConversationSnapshot;
            sidebarSoloConversationsByProject[currentProjects.selectedProjectPath] = recentSnapshot.solo || [];
            sidebarSoloConversations = sidebarSoloConversationsByProject[currentProjects.selectedProjectPath];
            sidebarProjectConversations[currentProjects.selectedProjectPath] = recentSnapshot.project || [];
            sidebarFlowConversations[currentProjects.selectedProjectPath] = recentSnapshot.flow || [];
            reconcileRoadmapRevisionConversations(currentProjects.selectedProjectPath, recentSnapshot.revision || []);
            sidebarProjectConversationRequested[currentProjects.selectedProjectPath] = true;
          }
          renderProjects(message.projects.projects, currentProjects.selectedProjectPath);
          updateScheduledTasksTarget();
          renderGlobalFocus(currentProjects.portfolio, currentProjects.selectedProjectPath);
          if (!(previousSelectedProjectPath === currentProjects.selectedProjectPath
            && Array.isArray(message.projects.updatedProjectPaths)
            && message.projects.updatedProjectPaths.length === 0)) {
            renderPortfolioFromAsyncUpdate(
              currentProjects.portfolio,
              currentProjects.selectedProjectPath || '',
              previousSelectedProjectPath === currentProjects.selectedProjectPath && message.projects.updatedProjectPaths?.length === 1
                ? message.projects.updatedProjectPaths[0] : ''
            );
          }
          if (!initialDataReadyReported) {
            initialDataReadyReported = true;
            let reported = false;
            const reportInitialDataReady = () => {
              if (reported) return;
              reported = true;
              clearTimeout(readyTimer);
              vscode.postMessage({ command: 'sidebarInitialDataReady' });
            };
            const readyTimer = setTimeout(reportInitialDataReady, 1000);
            if (typeof requestAnimationFrame === 'function') {
              requestAnimationFrame(() => requestAnimationFrame(reportInitialDataReady));
            }
          }
          if (message.projects.coreLoaded && message.projects.diagnosticTraceId) {
            coreDiagnosticTraceId = message.projects.diagnosticTraceId;
            reportSidebarCoreReady();
          }
          scheduleSelectedProjectSourceRead();
          break;

        case 'projectIssuesLoaded':
          currentProjects.portfolio = (currentProjects.portfolio || []).map(project => (
            project.path === message.projectPath ? normalizeProjectDerivedSignals({ ...project, issues: message.issues }) : project
          ));
          renderGlobalFocus(currentProjects.portfolio, currentProjects.selectedProjectPath);
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath, message.projectPath);
          break;

        case 'projectPullRequestsLoaded':
          currentProjects.portfolio = (currentProjects.portfolio || []).map(project => (
            project.path === message.projectPath ? normalizeProjectDerivedSignals({ ...project, pullRequests: message.pullRequests }) : project
          ));
          if (message.projectPath === currentProjects.selectedProjectPath) {
            deliveryActionMessage = '';
          }
          renderGlobalFocus(currentProjects.portfolio, currentProjects.selectedProjectPath);
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath, message.projectPath);
          break;

        case 'projectDeliveryLoaded':
          currentProjects.portfolio = (currentProjects.portfolio || []).map(project => (
            project.path === message.projectPath ? normalizeProjectDerivedSignals({ ...project, delivery: message.delivery }) : project
          ));
          if (message.projectPath === currentProjects.selectedProjectPath) {
            deliveryActionMessage = '';
          }
          renderGlobalFocus(currentProjects.portfolio, currentProjects.selectedProjectPath);
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath, message.projectPath);
          break;

        case 'projectSecurityLoaded':
          currentProjects.portfolio = (currentProjects.portfolio || []).map(project => (
            project.path === message.projectPath ? normalizeProjectDerivedSignals({ ...project, security: message.security }) : project
          ));
          if (message.projectPath === currentProjects.selectedProjectPath) {
            deliveryActionMessage = '';
          }
          renderGlobalFocus(currentProjects.portfolio, currentProjects.selectedProjectPath);
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath, message.projectPath);
          break;

        case 'projectRefreshCompleted':
          projectRefreshPaths.delete(message.projectPath || '');
          if (message.projectPath === currentProjects.selectedProjectPath) {
            deliveryActionMessage = message.success ? t('refreshProjectDataDone') : (message.message || '');
          }
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath, message.projectPath);
          break;

        case 'cliTestResult':
          cliTestBadge.style.display = 'block';
          if (message.success) {
            cliTestBadge.className = 'cli-badge success';
            cliTestBadge.textContent = t('connectionOk') + message.message;
          } else {
            cliTestBadge.className = 'cli-badge error';
            cliTestBadge.textContent = t('connectionFailed') + message.message;
          }
          break;

        case 'dependenciesChecked':
          renderDependencyStatus(message.status || {});
          break;

        case 'agentCliUpgradeResult':
          cliTestBadge.style.display = 'block';
          cliTestBadge.className = message.pending ? 'cli-badge' : (message.success ? 'cli-badge success' : 'cli-badge error');
          cliTestBadge.textContent = message.message || '';
          if (message.success && !message.pending) requestDependencyCheck();
          break;

        case 'agentImpactLoaded':
          if (!latestAgentImpactRequestId || message.requestId !== latestAgentImpactRequestId) break;
          if (message.error) renderAgentImpactFailure(message.error);
          else renderAgentImpact(message.status || {});
          break;

        case 'collaborationRoomCreated': {
          if (!collaborationPendingRoom) break;
          const room = {
            ...collaborationPendingRoom,
            expiresAt: Number(message.expiresAt || collaborationPendingRoom.expiresAt),
            creatorTier: String(message.tier || 'anonymous'),
            quota: message.quota || undefined
          };
          collaborationPendingRoom = null;
          collaborationRooms = [room, ...collaborationRooms.filter(item => item.roomId !== room.roomId)];
          collaborationPendingCopyRoomId = room.roomId;
          vscode.postMessage({ command: 'collaboration.saveRoom', ...room });
          void collaborationConnect(room);
          break;
        }

        case 'collaborationLobbyJoined':
          if (String(message.interactionId || '') !== collaborationLobbyJoinAttemptId) break;
          collaborationConnectionState = 'idle';
          collaborationErrorCode = '';
          collaborationConnectLobby(message);
          break;

        case 'collaborationLobbyLoginRequired':
          if (String(message.interactionId || '') !== collaborationLobbyJoinAttemptId) break;
          clearCollaborationLobbyJoinTimer();
          collaborationLobbyJoinAttemptId = '';
          collaborationConnectionState = 'idle';
          collaborationErrorCode = 'login_required';
          collaborationError = t('collaborationLobbySignedOut');
          renderCollaborationPanel();
          break;

        case 'collaborationLobbyJoinFailed':
          if (String(message.interactionId || '') !== collaborationLobbyJoinAttemptId) break;
          clearCollaborationLobbyJoinTimer();
          collaborationLobbyJoinAttemptId = '';
          collaborationConnectionState = 'idle';
          collaborationErrorCode = String(message.error || '');
          collaborationError = message.error === 'nickname_taken'
            ? t('collaborationNicknameTaken')
            : message.error === 'lobby_join_limited' ? t('collaborationRateLimited') : t('collaborationLobbyJoinFailed');
          renderCollaborationPanel();
          if (message.error === 'nickname_taken') {
            const nicknameInput = collaborationContent.querySelector('[data-collaboration-nickname]');
            if (nicknameInput) nicknameInput.focus();
          }
          break;

        case 'collaborationRoomCreateFailed':
          collaborationPendingRoom = null;
          collaborationConnectionState = 'idle';
          collaborationError = collaborationCreateErrorLabel(message.error);
          renderCollaborationPanel();
          break;

        case 'collaborationRoomJoined': {
          collaborationConnectionState = 'idle';
          collaborationRooms = Array.isArray(message.rooms) ? message.rooms : collaborationRooms;
          const room = collaborationRooms.find(item => item.roomId === message.roomId);
          if (room) void collaborationConnect(room);
          else {
            collaborationError = t('collaborationInvalidInviteCode');
            renderCollaborationPanel();
          }
          break;
        }

        case 'collaborationRoomJoinFailed':
          collaborationConnectionState = 'idle';
          collaborationError = t('collaborationInvalidInviteCode');
          renderCollaborationPanel();
          break;

        case 'collaborationRoomsLoaded': {
          collaborationRooms = Array.isArray(message.rooms) ? message.rooms : [];
          if (collaborationActiveRoom) {
            const refreshedRoom = collaborationRooms.find(room => room.roomId === collaborationActiveRoom.roomId);
            if (refreshedRoom) collaborationActiveRoom = { ...collaborationActiveRoom, ...refreshedRoom };
          }
          if (collaborationPendingCopyRoomId) {
            const pendingRoomId = collaborationPendingCopyRoomId;
            collaborationPendingCopyRoomId = '';
            vscode.postMessage({ command: 'collaboration.copyInviteCode', roomId: pendingRoomId });
          }
          renderCollaborationPanel();
          break;
        }

        case 'collaborationInviteCodeCopied':
          collaborationNotice = t('collaborationInviteCodeCopied');
          renderCollaborationPanel();
          break;

        case 'sidebarActionFailed':
          if (message.action === 'conversation.runRoadmapRevision' && message.projectPath) {
            startingRoadmapRevisionPaths.delete(message.projectPath);
            pendingRoadmapRevisionPaths.delete(message.projectPath);
            delete roadmapRevisionPendingAfterIds[message.projectPath];
            roadmapRevisionResults[message.projectPath] = 'Failed';
            if (message.projectPath === currentProjects.selectedProjectPath) {
              renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
            }
            break;
          }
          if (message.action === 'conversation.continue' && message.projectPath && message.conversationId) {
            pendingConversationContinuations.delete(conversationContinuationKey(message.projectPath, message.conversationId));
          }
          if (message.projectPath && message.projectPath !== currentProjects.selectedProjectPath) break;
          settingsSavePending = false;
          deliveryActionMessage = message.message || '';
          if (collaborationPanel && collaborationPanel.style.display === 'block') {
            collaborationError = message.message || t('collaborationCreateFailed');
            renderCollaborationPanel();
          }
          if (cliTestBadge && settingsPanel && settingsPanel.style.display === 'block') {
            cliTestBadge.style.display = 'block';
            cliTestBadge.className = 'cli-badge error';
            cliTestBadge.textContent = message.message || '';
          }
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          break;

        case 'roadmapRevisionLaunchRegistered':
          startingRoadmapRevisionPaths.delete(message.projectPath);
          pendingRoadmapRevisionPaths.add(message.projectPath);
          if (message.projectPath === currentProjects.selectedProjectPath) {
            renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          }
          break;

        case 'conversationActionAccepted':
          // Accepted is only an in-memory Host receipt. Retransmission stops
          // after Runtime durability, not inside the Host crash window.
          break;

        case 'conversationActionDurable': {
          if (message.launchActionId) SoloMapWebview.acknowledgeMessage(message.launchActionId);
          const pending = pendingConversationDraftClears.get(message.launchActionId);
          if (!pending) break;
          pendingConversationDraftClears.delete(message.launchActionId);
          clearSubmittedSidebarDraft(pending.mode, pending.projectPath, pending.targetId, pending.draft);
          if (clearSubmittedAttachments(pending.targetId, pending.projectPath, pending.files)) {
            refreshSubmittedAttachments(portfolioList.querySelector('[data-project-continue-composer]'), pending.projectPath);
          }
          break;
        }

        case 'conversationActionSettled':
          if (message.launchActionId) SoloMapWebview.acknowledgeMessage(message.launchActionId);
          pendingConversationDraftClears.delete(message.launchActionId);
          if (message.action === 'continue') {
            const conversationId = String(message.conversationId || '');
            if (!pendingConversationContinuations.delete(conversationContinuationKey(message.projectPath, conversationId))) break;
            if (message.projectPath !== currentProjects.selectedProjectPath) break;
            updateContinuationButtons(message.projectPath, conversationId, false);
            flushPendingAsyncPortfolioRender();
          } else if (message.action === 'runSolo') {
            pendingConversationDraftClears.delete(message.launchActionId);
            for (const [key, action] of pendingSidebarAgentActions) {
              if (action.id !== message.launchActionId || action.projectPath !== message.projectPath) continue;
              pendingSidebarAgentActions.delete(key);
              if (message.projectPath === currentProjects.selectedProjectPath) {
                updateSidebarAgentActionButtons();
                flushPendingAsyncPortfolioRender();
              }
              break;
            }
          }
          break;

        case 'dailyReviewLoaded':
          currentDailyReview = message.review || null;
          if (currentDailyReview && currentDailyReview.feedbackOutcome === 'ignored' && currentDailyReview.decisionId) {
            ignoredTodayDecisionIds.add(String(currentDailyReview.decisionId));
          }
          renderGlobalFocus(currentProjects.portfolio, currentProjects.selectedProjectPath);
          break;

        case 'skillInstallResult':
          if (abilityActionBadge) {
            abilityActionBadge.style.display = 'block';
            abilityActionBadge.className = message.success ? 'cli-badge success' : 'cli-badge error';
            abilityActionBadge.textContent = message.message || '';
          }
          if (message.settings) renderAbilitiesAndEnhancements(message.settings);
          break;
        case 'mcpInstallResult':
          if (abilityActionBadge) {
            abilityActionBadge.style.display = 'block';
            abilityActionBadge.className = message.success ? 'cli-badge success' : 'cli-badge error';
            abilityActionBadge.textContent = message.message || '';
          }
          if (message.settings) renderAbilitiesAndEnhancements(message.settings);
          break;
        case 'soloSupplementFilesSelected':
          if (message.targetId) {
            if (String(message.targetId).startsWith('solo:')) {
              projectSoloFiles[message.targetId] = mergeAttachmentFiles(projectSoloFiles[message.targetId] || [], message.files || []);
            } else {
              const input = portfolioList.querySelector('[data-project-conversation-input]');
              if (input?.getAttribute('data-conversation-target-id') === String(message.targetId)) {
                projectContinueDrafts[message.targetId] = input.value;
              }
              projectContinueFiles[message.targetId] = mergeAttachmentFiles(projectContinueFiles[message.targetId] || [], message.files || []);
            }
            renderPortfolioAfterAttachmentUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          }
          break;

        case 'pastedAttachmentsAccepted':
          SoloMapWebview.acceptPastedImageAttachments(message.requestId);
          break;

        case 'pastedAttachmentsSaved':
          SoloMapWebview.acknowledgePastedImageAttachments(message.requestId);
          const savedProjectPath = String(message.projectPath || currentProjects.selectedProjectPath || '');
          const savedAttachmentKey = sidebarAttachmentKey(message.targetId, savedProjectPath);
          if (Number(message.attachmentEpoch || 0) !== Number(pastedAttachmentEpochs[savedAttachmentKey] || 0)) break;
          if (message.targetId && pendingPastedAttachments[savedAttachmentKey]) {
            pendingPastedAttachments[savedAttachmentKey].delete(String(message.requestId || ''));
          }
          delete pastedAttachmentErrors[savedAttachmentKey];
          if (savedProjectPath === currentProjects.selectedProjectPath && message.targetId && !String(message.targetId).startsWith('solo:')) {
            const input = portfolioList.querySelector('[data-project-conversation-input]');
            if (input?.getAttribute('data-conversation-target-id') === String(message.targetId)) {
              projectContinueDrafts[message.targetId] = input.value;
            }
          }
          setSidebarProjectFiles(savedProjectPath, message.targetId, mergeAttachmentFiles(
            getSidebarProjectFiles(savedProjectPath, message.targetId),
            message.files || []
          ));
          saveSidebarProjectFiles(savedProjectPath, message.targetId);
          if (savedProjectPath === currentProjects.selectedProjectPath) saveSidebarInteractionState();
          if (!flushQueuedPastedAttachmentAction(message.targetId, savedProjectPath) && savedProjectPath === currentProjects.selectedProjectPath) {
            renderPortfolioAfterAttachmentUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          }
          break;

        case 'pastedAttachmentsFailed':
          SoloMapWebview.acknowledgePastedImageAttachments(message.requestId);
          const failedProjectPath = String(message.projectPath || currentProjects.selectedProjectPath || '');
          const failedAttachmentKey = sidebarAttachmentKey(message.targetId, failedProjectPath);
          if (Number(message.attachmentEpoch || 0) !== Number(pastedAttachmentEpochs[failedAttachmentKey] || 0)) break;
          if (message.targetId && pendingPastedAttachments[failedAttachmentKey]) {
            pendingPastedAttachments[failedAttachmentKey].delete(String(message.requestId || ''));
          }
          delete queuedPastedAttachmentActions[failedAttachmentKey];
          pastedAttachmentErrors[failedAttachmentKey] = message.message || t('screenshotReadFailed');
          deliveryActionMessage = message.message || '';
          if (failedProjectPath === currentProjects.selectedProjectPath) renderPortfolioAfterAttachmentUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          break;

        case 'sidebarSoloConversationLoaded':
          sidebarSoloConversationsByProject[message.projectPath] = message.conversations || [];
          if (message.projectPath !== currentProjects.selectedProjectPath) return;
          if (sameConversations(sidebarSoloConversations, message.conversations || [])) return;
          sidebarSoloConversations = sidebarSoloConversationsByProject[message.projectPath];
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          break;

        case 'sidebarStepConversationLoaded': {
          if (message.projectPath !== currentProjects.selectedProjectPath) return;
          const key = stepConversationKey(message.projectPath, message.nodeId);
          sidebarStepConversationProjects[key] = message.projectPath;
          if (sameConversations(sidebarStepConversations[key], message.conversations || [])) {
            sidebarStepConversationRequested[key] = true;
            return;
          }
          sidebarStepConversations[key] = message.conversations || [];
          sidebarStepConversationRequested[key] = true;
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          break;
        }

        case 'sidebarProjectConversationLoaded':
          if (message.projectPath !== currentProjects.selectedProjectPath) {
            sidebarProjectConversations[message.projectPath] = message.conversations || [];
            sidebarProjectConversationRequested[message.projectPath] = true;
            return;
          }
          if (sameConversations(sidebarProjectConversations[message.projectPath], message.conversations || [])) {
            sidebarProjectConversationRequested[message.projectPath] = true;
            return;
          }
          sidebarProjectConversations[message.projectPath] = message.conversations || [];
          sidebarProjectConversationRequested[message.projectPath] = true;
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          break;

        case 'sidebarProjectConversationSnapshotLoaded':
          coreConversationProjects.set(message.projectPath, Number(message.projectGeneration ?? projectGeneration));
          reportSidebarCoreReady();
          if (sidebarProjectConversationRequested[message.projectPath]
            && sameConversations(sidebarSoloConversationsByProject[message.projectPath], message.soloConversations)
            && sameConversations(sidebarProjectConversations[message.projectPath], message.projectConversations)
            && sameConversations(sidebarFlowConversations[message.projectPath], message.flowConversations)
            && sameConversations(sidebarRoadmapRevisionConversations[message.projectPath], message.revisionConversations)) break;
          sidebarSoloConversationsByProject[message.projectPath] = message.soloConversations || [];
          sidebarProjectConversations[message.projectPath] = message.projectConversations || [];
          sidebarFlowConversations[message.projectPath] = message.flowConversations || [];
          reconcileRoadmapRevisionConversations(message.projectPath, message.revisionConversations || []);
          sidebarProjectConversationRequested[message.projectPath] = true;
          if (message.projectPath !== currentProjects.selectedProjectPath) {
            return;
          }
          sidebarSoloConversations = sidebarSoloConversationsByProject[message.projectPath];
          // Only this complete project snapshot owns deletion. Partial source
          // responses cannot prove that another source's conversation vanished.
          pruneSidebarConversationExpansionState([
            ...sidebarSoloConversations,
            ...sidebarProjectConversations[message.projectPath],
            ...sidebarFlowConversations[message.projectPath],
            ...sidebarRoadmapRevisionConversations[message.projectPath],
            ...Object.entries(sidebarStepConversations)
              .filter(([key]) => sidebarStepConversationProjects[key] === message.projectPath)
              .flatMap(([, conversations]) => conversations)
          ]);
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          break;

        case 'conversationLogsLoaded': {
          const key = message.projectPath + ':' + message.nodeId + ':' + message.conversationId;
          const pending = sidebarConversationLogRequests[key];
          if (!pending || pending.requestId !== message.requestId) return;
          delete sidebarConversationLogRequests[key];
          sidebarConversationLogSnapshots[key] = message.error
            ? { sourceKey: pending.sourceKey, error: message.error }
            : { sourceKey: pending.sourceKey, stdout: message.stdout || '', stderr: message.stderr || '' };
          if (message.projectPath !== currentProjects.selectedProjectPath) return;
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          break;
        }

        case 'issueDetailsLoaded':
          if (message.projectPath !== currentProjects.selectedProjectPath
            || Number(message.issueNumber || 0) !== expandedIssueNumber
            || !message.requestId || message.requestId !== issueDetailsRequestId) return;
          issueDetails = message.ok ? { issue: message.issue, comments: message.comments || [], stale: !!message.stale } : { error: message.message || '' };
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          break;

        case 'issueActionCompleted':
          if (message.sourceMessageId) {
            if (message.success) {
              collaborationCreatedQuickNoteIds.add(String(message.sourceMessageId));
              collaborationNotice = t('collaborationIdeaSaved');
              collaborationError = '';
            } else {
              collaborationError = message.message || t('collaborationCreateFailed');
            }
            renderCollaborationPanel();
            break;
          }
          if (message.projectPath !== currentProjects.selectedProjectPath) return;
          issueActionMessage = message.message || '';
          if (message.success) {
            issueFormOpen = false;
            issueDraftTitle = '';
            quickIssueDraftTitle = '';
            issueDraftBody = '';
            issueDraftCategory = 'bug';
            issueDraftPriority = '';
            expandedIssueNumber = 0;
            issueDetails = null;
            issueDetailsRequestId = '';
          }
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath, message.projectPath);
          break;

        case 'pullRequestActionCompleted':
          if (message.projectPath !== currentProjects.selectedProjectPath) return;
          deliveryActionMessage = message.success ? (message.message || t('pullRequestActionClosed')) : (message.message || '');
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath, message.projectPath);
          break;
      }
    });

    // Save Settings
    btnSaveSettings.addEventListener('click', () => {
      if (settingTelegramEnabled && getSoloSelectValue(settingTelegramEnabled) === 'on' && !settingTelegramToken.value.trim() && !(currentSettings && currentSettings.telegramBotTokenConfigured)) {
        telegramBindingStatus.textContent = t('telegramTokenRequired');
        settingTelegramToken.focus();
        return;
      }
      const payload = buildSettingsUpdatePayload(collectAutomationSettings());
      const telegramEnabled = getSoloSelectValue(settingTelegramEnabled) === 'on';
      if (settingsDirtyKeys.has('telegramEnabled')) payload.telegramEnabled = telegramEnabled;
      if (settingsDirtyKeys.has('telegramBotToken') && settingTelegramToken.value.trim()) payload.telegramBotToken = settingTelegramToken.value.trim();
      payload.requestId = 'sidebar-settings-save-' + (++settingsRequestSeq);
      settingsSavePending = true;
      pendingSettingsSave = { requestId: payload.requestId, revision: settingsEditRevision };
      vscode.postMessage(payload);
      settingsPanel.style.display = 'none';
      cliTestBadge.style.display = 'none';
    });
    if (btnTelegramUnbind) btnTelegramUnbind.addEventListener('click', () => {
      vscode.postMessage({ command: 'telegram.unbind' });
    });

    if (btnReviewGlobalPrompt) {
      btnReviewGlobalPrompt.addEventListener('click', () => {
        btnReviewGlobalPrompt.disabled = true;
        globalPromptReviewDraft = settingGlobalPrompt.value;
        vscode.postMessage({
          command: 'settings.reviewGlobalPrompt',
          ...conversationActionEnvelope(),
          globalPrompt: settingGlobalPrompt.value.trim()
        });
      });
    }

    // Test CLI connection
    btnTestCli.addEventListener('click', () => {
      cliTestBadge.style.display = 'block';
      cliTestBadge.className = 'cli-badge';
      cliTestBadge.style.background = 'rgba(255,255,255,0.05)';
      cliTestBadge.style.color = 'var(--text-muted)';
      cliTestBadge.textContent = t('testing');

      vscode.postMessage({
        command: 'agent.testCli',
        cliPath: getEffectiveSettingCliPath()
      });
    });

    if (btnRefreshAgentImpact) {
      btnRefreshAgentImpact.addEventListener('click', () => {
        requestAgentImpact();
      });
    }


    if (btnOpenFeedback) {
      btnOpenFeedback.addEventListener('click', () => {
        vscode.postMessage({
          command: 'feedback.open',
          title: settingFeedbackTitle ? settingFeedbackTitle.value.trim() : '',
          body: settingFeedbackBody ? settingFeedbackBody.value.trim() : '',
          category: currentFeedbackType
        });
      });
    }

    const btnRateExtension = document.getElementById('btn-rate-extension');
    if (btnRateExtension) {
      btnRateExtension.addEventListener('click', () => {
        vscode.postMessage({
          command: 'external.open',
          url: 'https://marketplace.visualstudio.com/items?itemName=SZLK.solopreneur-roadmap'
        });
      });
    }

    document.querySelectorAll('[data-feedback-type]').forEach(button => {
      button.addEventListener('click', () => {
        currentFeedbackType = button.getAttribute('data-feedback-type') || 'not_working';
        document.querySelectorAll('[data-feedback-type]').forEach(item => {
          item.classList.toggle('active', item === button);
        });
      });
    });

    btnCheckDependencies.addEventListener('click', () => {
      const expanded = btnCheckDependencies.getAttribute('aria-expanded') === 'true';
      btnCheckDependencies.setAttribute('aria-expanded', String(!expanded));
      if (dependencyPanel) dependencyPanel.style.display = expanded ? 'none' : 'block';
      if (!expanded) requestDependencyCheck();
    });

    btnOpenAgentCheck.addEventListener('click', () => {
      vscode.postMessage({
        command: 'openDependencyAction',
        action: 'agent-check',
        cliPath: getEffectiveSettingCliPath()
      });
    });

    btnOpenAgentInstall.addEventListener('click', () => {
      vscode.postMessage({
        command: 'openDependencyAction',
        action: 'agent-install',
        cliPath: getEffectiveSettingCliPath()
      });
    });

    if (btnUpgradeAgentClis) {
      btnUpgradeAgentClis.addEventListener('click', () => {
        cliTestBadge.style.display = 'block';
        cliTestBadge.className = 'cli-badge';
        cliTestBadge.textContent = t('upgradingAgentClis');
        vscode.postMessage({ command: 'agent.upgradeAll', ...conversationActionEnvelope() });
      });
    }

    if (btnPrepareAgentAutomation) {
      btnPrepareAgentAutomation.addEventListener('click', () => {
        vscode.postMessage({
          command: 'prepareAgentAutomation',
          cliPath: getEffectiveSettingCliPath()
        });
      });
    }

    btnOpenGithubAuth.addEventListener('click', () => {
      vscode.postMessage({
        command: 'openDependencyAction',
        action: 'github-auth',
        cliPath: getEffectiveSettingCliPath()
      });
    });

    btnOpenStrategyPyramid.addEventListener('click', () => {
      const interactionId = 'strategy-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      navigationStartedAt.set(interactionId, performance.now());
      if (navigationStartedAt.size > 16) navigationStartedAt.delete(navigationStartedAt.keys().next().value);
      vscode.postMessage({ command: 'showStrategyPyramid', interactionId });
    });

    bindSoloSelect(projectSelect, (value) => {
      const searchInput = projectSelect.querySelector('[data-project-search]');
      if (searchInput && searchInput.value) {
        searchInput.value = '';
        searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      selectProjectInSidebar(value);
    });

    projectSelect.addEventListener('input', (event) => {
      const input = event.target.closest('[data-project-search]');
      if (!input) return;
      const query = input.value.trim().toLocaleLowerCase();
      let visibleCount = 0;
      projectSelect.querySelectorAll('[data-solo-option-value]').forEach(option => {
        const searchableText = ((option.textContent || '') + ' ' + (option.getAttribute('title') || '')).toLocaleLowerCase();
        const visible = !query || searchableText.includes(query);
        option.style.display = visible ? '' : 'none';
        if (visible) visibleCount += 1;
      });
      const empty = projectSelect.querySelector('[data-project-search-empty]');
      if (empty) empty.style.display = visibleCount === 0 ? 'block' : 'none';
    });

    const projectSelectTrigger = projectSelect.querySelector('[data-solo-trigger]');
    if (projectSelectTrigger) {
      projectSelectTrigger.addEventListener('click', () => {
        setTimeout(() => {
          const input = projectSelect.querySelector('[data-project-search]');
          if (input && projectSelect.classList.contains('open')) input.focus();
        }, 0);
      });
    }

    btnAddProject.addEventListener('click', () => {
      vscode.postMessage({ command: 'project.add' });
    });

    function setDependencyPending() {
      setText('dependency-agent-message', t('testing'));
      setText('dependency-automation-message', t('testing'));
      setText('dependency-github-message', t('testing'));
      const agentStatus = document.getElementById('dependency-agent-status');
      const automationStatus = document.getElementById('dependency-automation-status');
      const githubStatus = document.getElementById('dependency-github-status');
      [agentStatus, automationStatus, githubStatus].forEach(item => {
        if (!item) return;
        item.className = 'dependency-status';
        item.textContent = t('checkDependencies');
      });
    }

    function requestDependencyCheck() {
      setDependencyPending();
      vscode.postMessage({
        command: 'checkDependencies',
        cliPath: getEffectiveSettingCliPath()
      });
    }

    function requestAgentImpact() {
      latestAgentImpactRequestId = 'impact-' + (++agentImpactRequestSeq);
      setAgentImpactPending();
      vscode.postMessage({
        command: 'agentImpact.get',
        requestId: latestAgentImpactRequestId,
        cliPath: getEffectiveSettingCliPath()
      });
    }

    function syncAgentImpactSettings(settings, refreshWhenVisible = true) {
      const dataPath = String(settings.globalDataPath || '');
      if (dataPath === agentImpactDataPath) return false;
      agentImpactDataPath = dataPath;
      latestAgentImpactRequestId = '';
      if (refreshWhenVisible && settingsPanel && settingsPanel.style.display === 'block') requestAgentImpact();
      return true;
    }

    function renderAgentImpactFailure(message) {
      setText('impact-tokens-label', t('impactTokens'));
      setText('impact-minutes', '—');
      setText('impact-tokens', '—');
      setText('impact-files', '—');
      setText('impact-progress', '—');
      if (agentImpactList) agentImpactList.innerHTML = '<div class="impact-agent-detail">' + escapeHtml(message) + '</div>';
    }

    function setAgentImpactPending() {
      setText('impact-tokens-label', t('impactTokens'));
      setText('impact-minutes', '...');
      setText('impact-tokens', '...');
      setText('impact-files', '...');
      setText('impact-progress', '...');
      if (agentImpactList) {
        agentImpactList.innerHTML = '<div class="impact-agent-detail">' + escapeHtml(t('impactLoading')) + '</div>';
      }
    }

    function sidebarAttachmentKey(targetId, projectPath = activeProjectPath || currentProjects.selectedProjectPath) {
      return String(projectPath || 'global') + '\\n' + String(targetId || '');
    }

    function getSidebarProjectFiles(projectPath, targetId) {
      const active = projectPath === (activeProjectPath || currentProjects.selectedProjectPath);
      const state = active ? null : (sidebarProjectInteractionStates.get(projectPath) || {});
      if (String(targetId).startsWith('solo:')) return active
        ? (projectSoloFiles[targetId] || [])
        : (state.projectSoloFiles?.[targetId] || []);
      return active ? (projectContinueFiles[targetId] || []) : (state.projectContinueFiles?.[targetId] || []);
    }

    function setSidebarProjectFiles(projectPath, targetId, files) {
      const active = projectPath === (activeProjectPath || currentProjects.selectedProjectPath);
      const solo = String(targetId).startsWith('solo:');
      if (active) {
        if (solo) projectSoloFiles[targetId] = files;
        else projectContinueFiles[targetId] = files;
        return;
      }
      const remembered = sidebarProjectInteractionStates.get(projectPath) || {};
      const field = solo ? 'projectSoloFiles' : 'projectContinueFiles';
      sidebarProjectInteractionStates.set(projectPath, {
        ...remembered,
        [field]: { ...(remembered[field] || {}), [targetId]: files }
      });
    }

    function saveSidebarProjectFiles(projectPath, targetId) {
      const collection = String(targetId).startsWith('solo:') ? 'projectSoloFiles' : 'projectContinueFiles';
      const encodedTargetId = encodeURIComponent(targetId).replace(/\\./g, '%2E');
      saveSidebarUiStateBatch([{
        key: 'interaction.' + collection + '.' + encodedTargetId,
        value: getSidebarProjectFiles(projectPath, targetId)
      }], projectPath || 'global');
    }

    function bindPastedImageAttachments(input, targetId, getProjectPath, scope) {
      const projectPath = typeof getProjectPath === 'function' ? getProjectPath() : currentProjects.selectedProjectPath;
      const attachmentKey = sidebarAttachmentKey(targetId, projectPath);
      SoloMapWebview.bindPastedImageAttachments(
        input,
        message => vscode.postMessage(message),
        () => ({
          command: 'attachment.save',
          projectPath,
          targetId,
          scope: scope || targetId || 'conversation',
          attachmentEpoch: Number(pastedAttachmentEpochs[attachmentKey] || 0),
        }),
        state => {
          if (!pendingPastedAttachments[attachmentKey]) pendingPastedAttachments[attachmentKey] = new Map();
          if (state.phase === 'started') {
            delete pastedAttachmentErrors[attachmentKey];
            pendingPastedAttachments[attachmentKey].set(state.requestId, { count: state.count, names: state.names || [] });
          } else {
            pendingPastedAttachments[attachmentKey].delete(state.requestId);
            delete queuedPastedAttachmentActions[attachmentKey];
            pastedAttachmentErrors[attachmentKey] = t(state.reason === 'too_many' ? 'screenshotTooMany' : 'screenshotReadFailed');
          }
          if (projectPath === currentProjects.selectedProjectPath) renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
        }
      );
    }

    function queuePastedAttachmentAction(targetId, action, projectPath = currentProjects.selectedProjectPath) {
      const attachmentKey = sidebarAttachmentKey(targetId, projectPath);
      if (!pendingPastedAttachments[attachmentKey]?.size) {
        action();
        return false;
      }
      if (!queuedPastedAttachmentActions[attachmentKey]) queuedPastedAttachmentActions[attachmentKey] = action;
      renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
      return true;
    }

    function flushQueuedPastedAttachmentAction(targetId, projectPath = currentProjects.selectedProjectPath) {
      const attachmentKey = sidebarAttachmentKey(targetId, projectPath);
      if (!targetId || pendingPastedAttachments[attachmentKey]?.size || !queuedPastedAttachmentActions[attachmentKey]) return false;
      const action = queuedPastedAttachmentActions[attachmentKey];
      delete queuedPastedAttachmentActions[attachmentKey];
      delete pastedAttachmentErrors[attachmentKey];
      action();
      if (projectPath === currentProjects.selectedProjectPath) {
        renderPortfolioAfterAttachmentUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
      }
      return true;
    }

    function mergeAttachmentFiles(existing, incoming) {
      const seen = new Set();
      return [...(existing || []), ...(incoming || [])]
        .map(file => String(file || '').trim())
        .filter(file => {
          if (!file || seen.has(file)) return false;
          seen.add(file);
          return true;
        });
    }

    function clearSubmittedAttachments(targetId, projectPath = currentProjects.selectedProjectPath, submittedFiles) {
      const attachmentKey = sidebarAttachmentKey(targetId, projectPath);
      if (pendingPastedAttachments[attachmentKey] && pendingPastedAttachments[attachmentKey].size > 0) return false;
      const currentFiles = getSidebarProjectFiles(projectPath, targetId);
      if (Array.isArray(submittedFiles) && JSON.stringify(currentFiles) !== JSON.stringify(submittedFiles)) return false;
      const hadAttachments = currentFiles.length > 0
        || Boolean(queuedPastedAttachmentActions[attachmentKey])
        || Boolean(pastedAttachmentErrors[attachmentKey]);
      delete queuedPastedAttachmentActions[attachmentKey];
      delete pastedAttachmentErrors[attachmentKey];
      pastedAttachmentEpochs[attachmentKey] = Number(pastedAttachmentEpochs[attachmentKey] || 0) + 1;
      if (pendingPastedAttachments[attachmentKey]) pendingPastedAttachments[attachmentKey].clear();
      setSidebarProjectFiles(projectPath, targetId, []);
      saveSidebarProjectFiles(projectPath, targetId);
      return hadAttachments;
    }

    function refreshSubmittedAttachments(panel, projectPath) {
      const attachments = panel?.querySelector('.sidebar-solo-attachments');
      if (attachments) {
        attachments.replaceChildren();
        return;
      }
      Promise.resolve().then(() => {
        if (projectPath === currentProjects.selectedProjectPath) {
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath, true);
        }
      });
    }

    function extractPreGitHash(conversation) {
      const directHash = String(conversation && conversation.rollbackGitHash || '');
      if (directHash) return directHash;
      const match = String(conversation && conversation.output || '').match(/SoloMapPreGitHash:\s*([a-f0-9]+)/i);
      return match ? match[1] : '';
    }

    function formatDurationMs(durationMs) {
      return SoloMapWebview.formatDurationMs(durationMs, { minimumOneSecond: true });
    }

    function formatTokenCount(value) {
      const tokens = Math.max(0, Number(value || 0));
      if (tokens >= 1000000) return (tokens / 1000000).toFixed(tokens >= 10000000 ? 0 : 1).replace(/\\.0$/, '') + 'M';
      if (tokens >= 1000) return (tokens / 1000).toFixed(tokens >= 100000 ? 0 : 1).replace(/\\.0$/, '') + 'K';
      return String(Math.round(tokens));
    }

    function formatSoloDuration(conversation) {
      if (Number.isFinite(conversation && conversation.durationMs)) {
        return formatDurationMs(Number(conversation.durationMs));
      }
      if (conversationStatusKey(conversation.status) !== 'Running' || !conversation.timestamp) {
        return '';
      }
      return formatDurationMs(Date.now() - new Date(conversation.timestamp).getTime());
    }

    function soloConclusion(conversation) {
      return String(conversation && conversation.conclusion || '');
    }

    function countSoloChangedFiles(conversation) {
      return Array.isArray(conversation && conversation.changedFiles) ? conversation.changedFiles.length : 0;
    }

    function summarizeSoloConversation(conversation) {
      return String(conversation && conversation.summary || '') || statusText(conversationStatusKey(conversation.status));
    }

    function renderAgentImpact(status) {
      const impact = status.impact || {};
      setText('impact-minutes', String(impact.totalMinutes || 0));
      const totalRuns = Number(impact.totalRuns || 0);
      const tokenRuns = Number(impact.tokenRuns || 0);
      setText('impact-tokens', formatTokenCount(impact.totalTokens || 0));
      setText('impact-tokens-label', t('impactTokens') + (totalRuns > 0 ? ' · ' + tokenRuns + '/' + totalRuns + ' ' + t('impactRunUnit') : ''));
      setText('impact-files', String(impact.changedFiles || 0));
      setText('impact-progress', String(impact.projectProgressPercent || 0) + '%');
      if (!agentImpactList) return;
      const agents = Array.isArray(impact.byAgent) ? impact.byAgent : [];
      if (!agents.length) {
        agentImpactList.innerHTML = '<div class="impact-agent-detail">' + escapeHtml(t('impactEmpty')) + '</div>';
        return;
      }
      agentImpactList.innerHTML = agents.map((agent) => {
        const detail = [
          (agent.runs || 0) + ' ' + t('impactRunUnit'),
          (agent.minutes || 0) + ' ' + t('impactMinuteUnit'),
          (agent.changedFiles || 0) + ' ' + t('impactFileUnit'),
          agent.tokenRuns > 0 ? formatTokenCount(agent.tokens || 0) + ' ' + t('impactTokenUnit') : ''
        ].filter(Boolean).join(' · ');
        return \`
          <div class="impact-agent-row">
            <div class="impact-agent-main">
              <div class="impact-agent-name">\${escapeHtml(agent.agent || '')}</div>
              <div class="impact-agent-detail">\${escapeHtml(detail)}</div>
            </div>
            <span class="impact-status ready">\${escapeHtml(String(agent.changedFiles || 0))}</span>
          </div>
        \`;
      }).join('');
    }

    function sidebarConversationLogSourceKey(conversation) {
      const state = conversation && conversation.dataState || {};
      return [state.runId || '', state.turnId || '', state.runRevision || 0].join(':');
    }

    function stepConversationKey(projectPath, nodeId) {
      return String(projectPath || '') + ':' + String(nodeId || '');
    }

    function requestSidebarConversationLogs(projectPath, nodeId, conversation) {
      const state = conversation && conversation.dataState || {};
      if (!state.hasExecutionLogs) return;
      const key = projectPath + ':' + nodeId + ':' + conversation.id;
      const sourceKey = sidebarConversationLogSourceKey(conversation);
      if (sidebarConversationLogRequests[key] || (conversation.status !== 'Running' && sidebarConversationLogSnapshots[key]?.sourceKey === sourceKey && !sidebarConversationLogSnapshots[key]?.error)) return;
      const requestId = key + ':' + Date.now() + ':' + Math.random().toString(36).slice(2);
      sidebarConversationLogRequests[key] = { requestId, sourceKey };
      vscode.postMessage({ command: 'conversation.getLogs', requestId, projectPath, nodeId,
        conversationId: conversation.id, runId: state.runId, turnId: state.turnId });
    }

    function renderSidebarConversationCard(projectPath, nodeId, conversation, isSolo) {
      const convId = String(conversation.id || '');
      const statusKey = conversationStatusKey(conversation.status);
      const detailExpanded = !!sidebarExpandedConversations[convId];
      const logsExpanded = !!sidebarLogsExpandedConversations[convId];
      const logKey = projectPath + ':' + nodeId + ':' + convId;
      const logSourceKey = sidebarConversationLogSourceKey(conversation);
      const loadedLogs = sidebarConversationLogSnapshots[logKey]?.sourceKey === logSourceKey ? sidebarConversationLogSnapshots[logKey] : null;
      const logsLoading = sidebarConversationLogRequests[logKey]?.sourceKey === logSourceKey;
      const when = conversation.timestamp ? new Date(conversation.timestamp).toLocaleString() : '';
      const duration = formatSoloDuration(conversation);
      const outcomeText = statusKey === 'Running' ? (isSolo ? t('stillWorking') : t('continueWorking'))
        : statusKey === 'Failed' ? (String(conversation.failureReason || '').trim() || statusText(statusKey))
        : statusKey === 'Linked' ? t('linkedFromSolo')
        : statusKey === 'Recorded' ? t('continuationRecorded')
        : (isSolo ? t('soloCompleted') : t('continueCompleted'));
        
      const conclusion = statusKey === 'Running' ? '' : soloConclusion(conversation);
      const changedCount = statusKey === 'Running' ? 0 : countSoloChangedFiles(conversation);
      const resultMsg = outcomeText + (changedCount ? ' ' + t('changedCount') + ': ' + changedCount + '.' : '');
      const preGitHash = statusKey === 'Running' ? '' : extractPreGitHash(conversation);
      const hasLogs = !!(conversation.command || conversation.output);
      const conversationNodeId = String(conversation.nodeId || nodeId || '');
      
      const rollbackBtn = preGitHash && statusKey !== 'Running'
        ? '<button class="sidebar-conv-action-btn rollback" data-rollback-hash="' + escapeHtml(preGitHash) + '" data-rollback-node-id="' + escapeHtml(conversationNodeId) + '" data-is-solo="' + isSolo + '" data-rollback-sidebar-solo-hash="' + escapeHtml(preGitHash) + '" data-rollback-sidebar-step-hash="' + escapeHtml(preGitHash) + '" title="撤销本次修改"><span class="codicon codicon-discard"></span> 撤销修改</button>'
        : '';
        
      const continuationPending = pendingConversationContinuations.has(conversationContinuationKey(projectPath, convId));
      const continueBtn = conversation.capabilities && conversation.capabilities.canContinue
        ? '<button class="sidebar-conv-action-btn continue' + (continuationPending ? ' is-pending' : '') + '" data-continue-id="' + escapeHtml(convId) + '" data-continue-node-id="' + escapeHtml(conversationNodeId) + '" data-is-solo="' + isSolo + '" data-continue-sidebar-solo-id="' + escapeHtml(convId) + '" data-continue-sidebar-step-id="' + escapeHtml(convId) + '" data-continue-sidebar-step-node-id="' + escapeHtml(conversationNodeId) + '" title="' + escapeHtml(continuationPending ? t('continuingNative') : t('continueNative')) + '"' + (continuationPending ? ' disabled' : '') + '><span class="codicon ' + (continuationPending ? 'codicon-loading loading-spin' : 'codicon-play') + '"></span> ' + escapeHtml(continuationPending ? t('continuingNative') : t('continueNative')) + '</button>'
        : '';
        
      const stopBtn = conversation.capabilities && conversation.capabilities.canStop
        ? '<button class="sidebar-conv-action-btn stop" data-stop-id="' + escapeHtml(convId) + '" data-stop-node-id="' + escapeHtml(conversationNodeId) + '" data-is-solo="' + isSolo + '" data-stop-sidebar-solo-id="' + escapeHtml(convId) + '" data-stop-sidebar-step-id="' + escapeHtml(convId) + '" data-stop-sidebar-step-node-id="' + escapeHtml(conversationNodeId) + '" title="' + escapeHtml(t('stopRun')) + '"><span class="codicon codicon-debug-stop"></span> ' + escapeHtml(t('stopRun')) + '</button>'
        : '';

      const fullSummary = summarizeSoloConversation(conversation);
      const shortSummary = fullSummary.length > 28 ? fullSummary.substring(0, 26) + '...' : fullSummary;
      
      const displayStatus = conversation.displayStatus || statusKey;
      const statusClassName = statusClass(displayStatus).toLowerCase();
      let statusDotClass = 'status-dot-' + statusClassName;
      if (statusKey === 'Running') {
        statusDotClass += ' status-dot-running-glow';
      }

      let miniActions = '<div class="sidebar-conversation-mini-actions">';
      if (stopBtn) {
        miniActions += '<span class="mini-btn-stop" data-stop-id="' + escapeHtml(convId) + '" data-stop-node-id="' + escapeHtml(conversationNodeId) + '" data-is-solo="' + isSolo + '" title="停止运行"><span class="codicon codicon-debug-stop"></span></span>';
      }
      if (!detailExpanded && rollbackBtn) {
        miniActions += '<span class="mini-btn-rollback" data-rollback-hash="' + escapeHtml(preGitHash) + '" data-rollback-node-id="' + escapeHtml(conversationNodeId) + '" data-is-solo="' + isSolo + '" title="撤销修改"><span class="codicon codicon-discard"></span></span>';
      }
      if (!detailExpanded && continueBtn) {
        miniActions += '<span class="mini-btn-continue' + (continuationPending ? ' is-pending' : '') + '" data-continue-id="' + escapeHtml(convId) + '" data-continue-node-id="' + escapeHtml(conversationNodeId) + '" data-is-solo="' + isSolo + '" data-continue-sidebar-solo-id="' + escapeHtml(convId) + '" data-continue-sidebar-step-id="' + escapeHtml(convId) + '" data-continue-sidebar-step-node-id="' + escapeHtml(conversationNodeId) + '" title="' + escapeHtml(continuationPending ? t('continuingNative') : t('continueNative')) + '"><span class="codicon ' + (continuationPending ? 'codicon-loading loading-spin' : 'codicon-play') + '"></span></span>';
      }
      miniActions += '</div>';

      return \`
        <div class="sidebar-conversation-node-wrap" data-conv-id="\${escapeHtml(convId)}" data-is-solo="\${isSolo}">
          <div class="sidebar-conversation-card \${detailExpanded ? 'expanded' : ''}" data-card-trigger-id="\${escapeHtml(convId)}" data-is-solo="\${isSolo}">
            
            <div class="sidebar-conversation-bullet-col">
              <span class="tree-bullet \${statusDotClass}"></span>
            </div>

            <div class="sidebar-conversation-body">
              <div class="sidebar-conversation-header-row">
                <div class="sidebar-conversation-agent-tag">\${escapeHtml(conversation.agentCli || '')}</div>
                <div class="sidebar-conversation-time-meta">\${escapeHtml(when)}</div>
                \${duration ? \`<div class="sidebar-conversation-duration-meta"><span class="codicon codicon-history"></span> \${escapeHtml(duration)}</div>\` : ''}
              </div>
              <div class="sidebar-conversation-summary-row" title="\${escapeHtml(fullSummary)}">
                \${escapeHtml(shortSummary)}
              </div>
            </div>

            <div class="sidebar-conversation-right-col">
              \${miniActions}
              <span class="status-badge-new \${statusClassName}">\${escapeHtml(conversationStatusText(displayStatus))}</span>
              <button type="button" class="delivery-toggle-btn" data-conversation-expand-id="\${escapeHtml(convId)}" data-is-solo="\${isSolo}" aria-expanded="\${detailExpanded ? 'true' : 'false'}" title="\${escapeHtml(detailExpanded ? t('issueCollapse') : t('issueExpand'))}">
                <span class="expand-arrow-icon codicon \${detailExpanded ? 'codicon-chevron-up' : 'codicon-chevron-down'}"></span>
              </button>
            </div>

          </div>

          \${detailExpanded ? \`
            <div class="sidebar-conversation-detail-panel animate-fade-in">
              <div class="detail-item-outcome \${statusClassName}">
                <strong>\${escapeHtml(statusKey === 'Failed' ? t('failureLabel') : t('runResult'))}:</strong>
                <span>\${escapeHtml(resultMsg)}</span>
              </div>

              \${conclusion ? \`
                <div class="detail-item-conclusion">
                  <span class="codicon codicon-quote"></span>
                  <div class="conclusion-content">
                    <strong>\${escapeHtml(t('agentConclusion'))}:</strong>
                    <p>\${escapeHtml(conclusion)}</p>
                  </div>
                </div>
              \` : ''}

              \${rollbackBtn || continueBtn || stopBtn ? \`
                <div class="sidebar-conversation-large-actions">
                  \${stopBtn}
                  \${rollbackBtn}
                  \${continueBtn}
                </div>
              \` : ''}

              \${hasLogs ? \`
                <div class="sidebar-conversation-logs-toggle-row">
                  <button class="logs-toggle-btn \${logsExpanded ? 'active' : ''}" data-logs-toggle-id="\${escapeHtml(convId)}" data-is-solo="\${isSolo}">
                    <span class="codicon \${logsExpanded ? 'codicon-eye-closed' : 'codicon-eye'}"></span>
                    <span>\${logsExpanded ? '隐藏执行明细日志' : '查看执行明细日志 (Command & Output)'}</span>
                  </button>
                </div>
                \${logsExpanded ? \`
                  <div class="sidebar-conversation-logs-container animate-slide-down">
                    \${conversation.command ? \`
                      <div class="log-block-title">执行命令</div>
                      <pre class="log-pre command-pre">\${escapeHtml(conversation.command)}</pre>
                    \` : ''}
                    \${conversation.output || loadedLogs || logsLoading ? \`
                      <div class="log-block-title">控制台输出</div>
                      <pre class="log-pre output-pre">\${escapeHtml(loadedLogs ? (loadedLogs.error || loadedLogs.stdout || '') : logsLoading ? '正在读取完整运行记录…' : conversation.output)}</pre>
                    \` : ''}
                    \${loadedLogs && loadedLogs.stderr ? \`<div class="log-block-title">错误输出</div><pre class="log-pre output-pre">\${escapeHtml(loadedLogs.stderr)}</pre>\` : ''}
                  </div>
                \` : ''}
              \` : ''}
            </div>
          \` : ''}

        </div>
      \`;
    }

    function renderSidebarSoloHistoryContent() {
      if (!sidebarSoloConversations || sidebarSoloConversations.length === 0) {
        return '<div class="sidebar-solo-history-title">' + escapeHtml(t('soloHistory')) + '</div><div class="sidebar-solo-empty">' + escapeHtml(t('noSoloConversations')) + '</div>';
      }
      const latest = sidebarSoloConversations[0];
      if (!latest) {
        return '<div class="sidebar-solo-history-title">' + escapeHtml(t('soloHistory')) + '</div><div class="sidebar-solo-empty">' + escapeHtml(t('noSoloConversations')) + '</div>';
      }
      
      const projectPath = currentProjects.selectedProjectPath || '';
      const cardHtml = renderSidebarConversationCard(projectPath, '__solo__', latest, true);
      
      return \`
        <div class="sidebar-solo-history-title">\${escapeHtml(t('soloHistory'))}</div>
        <div class="sidebar-conversation-latest-container">
          \${cardHtml}
        </div>
      \`;
    }

    function renderSidebarStepHistoryContent(projectPath, node) {
      const key = String(projectPath || '');
      const conversations = [
        ...(sidebarProjectConversations[key] || []),
        ...(sidebarFlowConversations[key] || [])
      ].filter(conversation => !projectContinueNodeSelections[key] || String(conversation.nodeId) === String(node?.id));
      if (!conversations || conversations.length === 0) {
        return '<div class="sidebar-solo-history-title">' + escapeHtml(t('continueHistory')) + '</div><div class="sidebar-solo-empty">' + escapeHtml(t('noContinueConversations')) + '</div>';
      }
      const latest = latestSidebarProjectConversation(conversations);
      if (!latest) {
        return '<div class="sidebar-solo-history-title">' + escapeHtml(t('continueHistory')) + '</div><div class="sidebar-solo-empty">' + escapeHtml(t('noContinueConversations')) + '</div>';
      }

      const nodeId = String(node?.id || '');
      const cardHtml = renderSidebarConversationCard(projectPath, nodeId, latest, false);

      return \`
        <div class="sidebar-solo-history-title">\${escapeHtml(t('continueHistory'))}</div>
        <div class="sidebar-conversation-latest-container">
          \${cardHtml}
        </div>
      \`;
    }

    function latestSidebarProjectConversation(conversations) {
      return (conversations || [])
        .filter(conversation => {
          const nodeId = String(conversation.nodeId || '');
          return nodeId && nodeId !== '__solo__' && nodeId !== '__roadmap_revision__';
        })
        .sort((a, b) => {
          const idDiff = Number(b.id || 0) - Number(a.id || 0);
          if (idDiff) return idDiff;
          return Date.parse(String(b.timestamp || '')) - Date.parse(String(a.timestamp || ''));
        })[0] || null;
    }

    function pruneSidebarConversationExpansionState(conversations) {
      const activeIds = new Set((conversations || [])
        .map(conversation => String(conversation && conversation.id || ''))
        .filter(Boolean));
      Object.keys(sidebarExpandedConversations).forEach(id => {
        if (!activeIds.has(id)) delete sidebarExpandedConversations[id];
      });
      Object.keys(sidebarLogsExpandedConversations).forEach(id => {
        if (!activeIds.has(id)) delete sidebarLogsExpandedConversations[id];
      });
    }

    function findSidebarConversation(projectPath, nodeId, conversationId) {
      const step = sidebarStepConversations[stepConversationKey(projectPath, nodeId)] || [];
      return [
        ...(sidebarSoloConversationsByProject[projectPath] || []),
        ...(sidebarProjectConversations[projectPath] || []),
        ...(sidebarFlowConversations[projectPath] || []),
        ...(sidebarRoadmapRevisionConversations[projectPath] || []),
        ...step
      ].find(conversation => String(conversation.id || '') === String(conversationId)
        && String(conversation.nodeId || nodeId) === String(nodeId));
    }

    function bindConversationsTree(container, projectPath, nodeId, isSolo) {
      function isConversationActionForTree(item) {
        return String(item.getAttribute('data-is-solo') || 'false') === String(!!isSolo);
      }

      container.querySelectorAll('[data-card-trigger-id]').forEach(card => {
        if (!isConversationActionForTree(card)) return;
        card.addEventListener('click', (event) => {
          if (event.target.closest('button') || event.target.closest('.sidebar-conversation-mini-actions')) {
            return;
          }
          const convId = card.getAttribute('data-card-trigger-id');
          sidebarExpandedConversations[convId] = !sidebarExpandedConversations[convId];
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
        });
      });

      container.querySelectorAll('[data-conversation-expand-id]').forEach(button => {
        if (!isConversationActionForTree(button)) return;
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const convId = button.getAttribute('data-conversation-expand-id');
          sidebarExpandedConversations[convId] = !sidebarExpandedConversations[convId];
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
        });
      });

      container.querySelectorAll('[data-logs-toggle-id]').forEach(btn => {
        if (!isConversationActionForTree(btn)) return;
        btn.addEventListener('click', (event) => {
          event.stopPropagation();
          const convId = btn.getAttribute('data-logs-toggle-id');
          sidebarLogsExpandedConversations[convId] = !sidebarLogsExpandedConversations[convId];
          if (sidebarLogsExpandedConversations[convId]) {
            const conversation = findSidebarConversation(projectPath, nodeId, convId);
            if (conversation) requestSidebarConversationLogs(projectPath, nodeId, conversation);
          }
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
        });
      });

      container.querySelectorAll('[data-continue-id]').forEach(item => {
        if (!isConversationActionForTree(item)) return;
        item.addEventListener('click', (event) => {
          event.stopPropagation();
          const conversationId = item.getAttribute('data-continue-id');
          const continuationKey = conversationContinuationKey(projectPath, conversationId);
          if (!conversationId || pendingConversationContinuations.has(continuationKey)) return;
          const targetNodeId = item.getAttribute('data-continue-node-id') || nodeId;
          pendingConversationContinuations.add(continuationKey);
          updateContinuationButtons(projectPath, conversationId, true);
          if (isSolo) {
            vscode.postMessage({
              command: 'conversation.continue',
              ...conversationActionEnvelope(),
              projectPath,
              nodeId: '__solo__',
              conversationId
            });
          } else {
            vscode.postMessage({
              command: 'conversation.continue',
              ...conversationActionEnvelope(),
              projectPath,
              nodeId: targetNodeId,
              conversationId
            });
          }
        });
      });

      container.querySelectorAll('[data-stop-id]').forEach(item => {
        if (!isConversationActionForTree(item)) return;
        item.addEventListener('click', (event) => {
          event.stopPropagation();
          const conversationId = item.getAttribute('data-stop-id');
          const targetNodeId = item.getAttribute('data-stop-node-id') || nodeId;
          vscode.postMessage({
            command: 'conversation.stop',
            projectPath,
            nodeId: isSolo ? '__solo__' : targetNodeId,
            conversationId
          });
        });
      });

      container.querySelectorAll('[data-rollback-hash]').forEach(item => {
        if (!isConversationActionForTree(item)) return;
        item.addEventListener('click', (event) => {
          event.stopPropagation();
          const gitHash = item.getAttribute('data-rollback-hash');
          const targetNodeId = item.getAttribute('data-rollback-node-id') || nodeId;
          vscode.postMessage({
            command: 'conversation.rollback',
            projectPath,
            nodeId: isSolo ? '__solo__' : targetNodeId,
            gitHash
          });
        });
      });
    }

    function formatRelativeTime(value) {
      if (!value) return '';
      const time = new Date(value).getTime();
      if (Number.isNaN(time)) return '';
      const diffMinutes = Math.max(0, Math.round((Date.now() - time) / 60000));
      if (diffMinutes < 1) return currentLanguage === 'zh' ? '刚刚' : 'just now';
      if (diffMinutes < 60) return currentLanguage === 'zh' ? (diffMinutes + ' 分钟前') : (diffMinutes + 'm');
      const diffHours = Math.round(diffMinutes / 60);
      if (diffHours < 24) return currentLanguage === 'zh' ? (diffHours + ' 小时前') : (diffHours + 'h');
      const diffDays = Math.round(diffHours / 24);
      return currentLanguage === 'zh' ? (diffDays + ' 天前') : (diffDays + 'd');
    }

    function shouldShowPortfolioProject(project) {
      if (activePortfolioFilter === 'frozen') {
        return project.globalPriority === 'P99';
      }
      if (project.globalPriority === 'P99') {
        return false;
      }
      if (activePortfolioFilter === 'failed') {
        return Number(project.failedNodes || 0) > 0;
      }
      if (activePortfolioFilter === 'completed') {
        return Number(project.totalNodes || 0) > 0 && project.overallStatus === 'Completed';
      }
      if (activePortfolioFilter === 'active') {
        return project.overallStatus === 'Running' || project.overallStatus === 'In Progress' || Number(project.failedNodes || 0) > 0;
      }
      return true;
    }

    function dependenciesSatisfied(node, nodes) {
      const completedIds = new Set((nodes || []).filter(candidate => candidate.status === 'Completed').map(candidate => String(candidate.id)));
      const dependencies = String(node.dependencies || '')
        .split(',')
        .map(dependency => dependency.trim())
        .filter(Boolean);
      return dependencies.every(dependency => completedIds.has(dependency));
    }

    function getNextActionNode(nodes) {
      if (!nodes || nodes.length === 0) return null;
      const byStatus = status => nodes.find(node => node.status === status);
      return byStatus('Running')
        || byStatus('Failed')
        || byStatus('In Progress')
        || nodes.find(node => node.status === 'Pending' && dependenciesSatisfied(node, nodes))
        || byStatus('Pending')
        || nodes.find(node => node.status !== 'Completed')
        || nodes[0];
    }

    function getNextActionReason(node, nodes) {
      if (!node) return '';
      if (node.status === 'Running') return t('nextActionReasonRunning');
      if (node.status === 'Failed') return t('nextActionReasonFailed');
      if (node.status === 'In Progress') return t('nextActionReasonInProgress');
      if (node.status === 'Pending') return t('nextActionReasonPending');
      if ((nodes || []).every(candidate => candidate.status === 'Completed')) return t('nextActionReasonComplete');
      return t('nextActionReasonPending');
    }

    function projectTypeLabel(value) {
      const labels = currentLanguage === 'zh'
        ? {
          core_product: '核心产品',
          infra: '基础设施',
          content: '内容产品',
          experiment: '试验研究',
          tool: '工具脚手架',
          daily_work: '日常工作处理',
          archive: '归档维护'
        }
        : {
          core_product: 'Core product',
          infra: 'Infrastructure',
          content: 'Content product',
          experiment: 'Experiment',
          tool: 'Tooling',
          daily_work: 'Daily work',
          archive: 'Maintenance'
        };
      return labels[String(value || '')] || value || '-';
    }

    function renderProjects(projects, selectedProjectPath) {
      const options = (projects || []).map(project => ({
        value: project.path || '',
        label: project.name || project.path || t('project'),
        title: project.path || project.name || ''
      })).filter(option => option.value);
      const menu = projectSelect.querySelector('[data-solo-menu]');
      const existingSearch = projectSelect.querySelector('[data-project-search]');
      const searchValue = existingSearch ? existingSearch.value : '';
      if (menu) {
        menu.innerHTML =
          '<div class="project-search-wrap"><input class="project-search-input" data-project-search type="search" autocomplete="off" aria-label="' + escapeHtml(t('projectSearchPlaceholder')) + '" placeholder="' + escapeHtml(t('projectSearchPlaceholder')) + '" value="' + escapeHtml(searchValue) + '"></div>' +
          options.map(option => '<button type="button" class="solo-select-option" data-solo-option-value="' + escapeHtml(option.value) + '" title="' + escapeHtml(option.title || option.label) + '" aria-selected="false">' + escapeHtml(option.label) + '</button>').join('') +
          '<div class="project-search-empty" data-project-search-empty>' + escapeHtml(t('projectSearchEmpty')) + '</div>';
        setSoloSelectValue(projectSelect, selectedProjectPath || (options[0] ? options[0].value : ''));
        const input = projectSelect.querySelector('[data-project-search]');
        if (input && searchValue) input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      updateScheduledTasksTarget();
    }

    function renderPortfolioFilters() {
      if (!portfolioFilters) return;
      if (!portfolioFilters.firstElementChild) {
        portfolioFilters.innerHTML = Object.keys(portfolioFilterLabels).map(key => (
          '<button type="button" class="portfolio-filter-btn" data-portfolio-filter="' + key + '"></button>'
        )).join('');
        portfolioFilters.querySelectorAll('[data-portfolio-filter]').forEach(button => {
          button.addEventListener('click', () => {
            const filter = button.getAttribute('data-portfolio-filter');
            saveSidebarUiState('portfolioFilter', filter, 'global');
            if (activePortfolioFilter === filter && !pendingAsyncPortfolioRender) return;
            activePortfolioFilter = filter;
            renderPortfolioFilters();
            const preserveComposerInput = pendingAsyncPortfolioRender?.preserveComposerInput ?? true;
            pendingAsyncPortfolioRender = null;
            renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath, preserveComposerInput);
          });
        });
      }
      portfolioFilters.querySelectorAll('[data-portfolio-filter]').forEach(button => {
        const key = button.getAttribute('data-portfolio-filter');
        const active = activePortfolioFilter === key;
        const label = t(portfolioFilterLabels[key]);
        if (button.textContent !== label) button.textContent = label;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
    }

    document.addEventListener('click', () => closeSoloSelects());

    function composerAgent(targetId) {
      return projectConversationAgentSelections[targetId] || getLoadedAgentCliPath();
    }

    function composerAgentOptions(node, selected) {
      const options = SoloMapWebview.getAgentOptions(selected || getLoadedAgentCliPath(), node && node.agentCli);
      if (!selected) options.unshift({ value: '', label: currentLanguage === 'zh' ? '默认' : 'Default' });
      return options;
    }

    function syncComposerAgentDefaults() {
      portfolioList.querySelectorAll('[data-project-continue-agent]').forEach(select => {
        const targetId = select.getAttribute('data-conversation-target-id') || '';
        if (projectConversationAgentSelections[targetId]) return;
        const cli = composerAgent(targetId);
        const panel = select.closest('[data-project-continue-composer]');
        setSoloSelectOptions(select, composerAgentOptions(null, cli), cli);
        if (panel) setSoloSelectOptions(panel.querySelector('[data-project-continue-model]'),
          getAgentModelOptions(cli), getTargetModelValue(targetId, cli));
      });
    }

    function projectSoloTargetId(projectPath) {
      return 'solo:' + String(projectPath || '');
    }

    function getProjectContinueNode(projectPath, nodes) {
      return (nodes || []).find(node => String(node.id) === projectContinueNodeSelections[projectPath])
        || getNextActionNode(nodes);
    }

    function renderProjectConversationComposer(project, nodes) {
      const projectPath = project.path || '';
      const localNodes = Array.isArray(project.nodes) ? project.nodes : [];
      const availableNodes = Array.isArray(nodes) && nodes.length > 0 ? nodes : localNodes;
      const node = getProjectContinueNode(projectPath, availableNodes);
      const mode = projectConversationModes[projectPath] || (projectSoloDrafts[projectPath] ? 'solo' : 'continue');
      const soloTargetId = projectSoloTargetId(projectPath);
      const activeMode = mode === 'flow'
        ? 'flow'
        : (mode === 'solo' || !node ? 'solo' : 'continue');
      const flowUnlocked = hasFlowPro(currentSettings || {});
      const targetId = activeMode === 'solo' ? soloTargetId : activeMode === 'flow' ? ('flow:' + projectPath) : (node ? node.id : '');
      const composerDisabled = activeMode === 'continue' && (!node || node.status === 'Completed');
      const sendDisabled = composerDisabled || Boolean(queuedPastedAttachmentActions[sidebarAttachmentKey(targetId, projectPath)]);
      const files = activeMode === 'solo' ? (projectSoloFiles[soloTargetId] || []) : (projectContinueFiles[targetId] || []);
      const draft = activeMode === 'solo'
        ? (projectSoloDrafts[projectPath] || '')
        : activeMode === 'flow'
          ? (projectContinueDrafts['flow:' + projectPath] || '')
          : (projectContinueDrafts[targetId] ?? (projectContinueNodeSelections[projectPath] ? '' : projectContinueDrafts[getProjectContinueDraftKey(projectPath)]) ?? '');
      const modelTargetId = targetId;
      const selectedAgentCli = composerAgent(modelTargetId);
      const agentOptions = composerAgentOptions(activeMode === 'continue' ? node : null, selectedAgentCli);
      return \`
        <div class="portfolio-compose" data-project-continue-composer>
          <div class="portfolio-mode-toggle">
            <button class="portfolio-mode-btn \${activeMode === 'continue' ? 'active' : ''}" data-project-conversation-mode="continue" data-project-path="\${escapeHtml(projectPath)}" aria-pressed="\${activeMode === 'continue'}" \${node ? '' : 'disabled'}>\${escapeHtml(t('projectModeContinue'))}</button>
            <button class="portfolio-mode-btn \${activeMode === 'solo' ? 'active' : ''}" data-project-conversation-mode="solo" data-project-path="\${escapeHtml(projectPath)}" aria-pressed="\${activeMode === 'solo'}">\${escapeHtml(t('projectModeSolo'))}</button>
            <button class="portfolio-mode-btn \${activeMode === 'flow' ? 'active' : ''}" data-project-conversation-mode="flow" data-project-path="\${escapeHtml(projectPath)}" aria-pressed="\${activeMode === 'flow'}">\${escapeHtml(t('projectModeFlow'))}</button>
          </div>
          \${activeMode === 'flow' && !flowUnlocked ? \`
            <div class="sidebar-solo-history">
              <div class="sidebar-solo-empty">\${escapeHtml(t('flowLocked'))}</div>
              <div class="portfolio-card-actions" style="margin-top: 10px;">
                <button class="portfolio-action-btn primary" data-open-pro-upgrade>\${escapeHtml(t('flowUnlock'))}</button>
                <button class="portfolio-action-btn" data-open-flow-view>\${escapeHtml(t('flowOpen'))}</button>
              </div>
            </div>
          \` : \`
          \${activeMode === 'continue' ? \`
          <div class="portfolio-compose-step-row">
            \${renderSoloSelect('portfolio-compose-step', 'data-project-continue-step data-project-path="' + escapeHtml(projectPath) + '"', availableNodes.map(candidate => ({ value: String(candidate.id), label: candidate.id + ' · ' + candidate.title + ' · ' + (t('status')[candidate.status] || candidate.status) })), false, node?.id)}
          </div>
          \` : ''}
          <div class="portfolio-compose-agent-row">
            \${renderSoloSelect('portfolio-compose-agent', 'data-project-continue-agent data-conversation-target-id="' + escapeHtml(modelTargetId) + '"', agentOptions, composerDisabled, selectedAgentCli)}
            \${renderSoloSelect('portfolio-compose-model', 'data-project-continue-model data-conversation-target-id="' + escapeHtml(modelTargetId) + '"', getAgentModelOptions(selectedAgentCli), composerDisabled, getTargetModelValue(modelTargetId, selectedAgentCli))}
          </div>
          <div class="portfolio-compose-row">
            <button class="portfolio-compose-tool" data-project-attach-files data-project-path="\${escapeHtml(projectPath)}" data-conversation-target-id="\${escapeHtml(targetId)}" data-conversation-mode="\${escapeHtml(activeMode)}" title="\${escapeHtml(t('soloAttach'))}"><span class="codicon codicon-attach"></span></button>
            <textarea class="portfolio-compose-input" data-project-conversation-input data-conversation-target-id="\${escapeHtml(activeMode === 'flow' ? ('flow:' + projectPath) : targetId)}" data-conversation-mode="\${escapeHtml(activeMode)}" data-project-path="\${escapeHtml(projectPath)}" placeholder="\${escapeHtml(activeMode === 'solo' ? t('soloPlaceholder') : activeMode === 'flow' ? t('flowPlaceholder') : t('continuePlaceholder'))}" \${composerDisabled ? 'disabled' : ''}>\${escapeHtml(draft)}</textarea>
            <button class="portfolio-compose-send" data-project-continue-send data-next-node-id="\${escapeHtml(node?.id || '')}" data-project-path="\${escapeHtml(projectPath)}" data-conversation-target-id="\${escapeHtml(activeMode === 'flow' ? ('flow:' + projectPath) : targetId)}" data-conversation-mode="\${escapeHtml(activeMode)}" \${sendDisabled ? 'disabled' : ''}>
              <span class="codicon codicon-send"></span><span>\${escapeHtml(t('continueSend'))}</span>
            </button>
          </div>
          \${renderProjectConversationFiles(targetId, files, projectPath)}
          \${activeMode === 'solo' ? \`<div class="sidebar-solo-history" data-sidebar-solo-history>\${renderSidebarSoloHistoryContent()}</div>\` : ''}
          \${activeMode === 'continue' && node ? \`<div class="sidebar-solo-history" data-sidebar-step-history>\${renderSidebarStepHistoryContent(projectPath, node)}</div>\` : ''}
          \`}
        </div>
      \`;
    }

    function renderProjectConversationFiles(targetId, files, projectPath = currentProjects.selectedProjectPath) {
      const attachmentKey = sidebarAttachmentKey(targetId, projectPath);
      const pending = pendingPastedAttachments[attachmentKey] ? [...pendingPastedAttachments[attachmentKey].values()] : [];
      if ((!files || files.length === 0) && pending.length === 0 && !queuedPastedAttachmentActions[attachmentKey] && !pastedAttachmentErrors[attachmentKey]) return '';
      return \`
        <div class="sidebar-solo-attachments">
          \${(files || []).map((file, index) => \`
            <span class="sidebar-solo-file" title="\${escapeHtml(String(file).startsWith('solomap://asset/') ? t('screenshotLabel') : file)}">
              <span class="sidebar-solo-file-name">\${escapeHtml(String(file).startsWith('solomap://asset/') ? t('screenshotLabel') : file)}</span>
              <button class="sidebar-solo-file-remove" data-remove-project-file="\${escapeHtml(targetId)}::\${index}" title="Remove">&times;</button>
            </span>
          \`).join('')}
          \${pending.map(item => \`<span class="sidebar-solo-file"><span class="codicon codicon-check"></span><span class="sidebar-solo-file-name">\${escapeHtml(item.count > 1 ? (currentLanguage === 'zh' ? item.count + ' 张截图已添加' : item.count + ' screenshots added') : t('screenshotAdded'))}</span></span>\`).join('')}
          \${queuedPastedAttachmentActions[attachmentKey] ? \`<span class="sidebar-solo-file"><span class="codicon codicon-clock"></span><span class="sidebar-solo-file-name">\${escapeHtml(t('screenshotSendQueued'))}</span></span>\` : ''}
          \${pastedAttachmentErrors[attachmentKey] ? \`<span class="sidebar-solo-file"><span class="codicon codicon-warning"></span><span class="sidebar-solo-file-name">\${escapeHtml(pastedAttachmentErrors[attachmentKey])}</span></span>\` : ''}
        </div>
      \`;
    }

    function clearSubmittedSidebarDraft(mode, projectPath, targetId, submittedDraft) {
      const currentInput = portfolioList.querySelector('[data-project-conversation-input]');
      const renderedTargetId = currentInput?.getAttribute('data-conversation-target-id') || '';
      const renderedProjectPath = currentInput?.getAttribute('data-project-path') || '';
      const active = projectPath === (activeProjectPath || currentProjects.selectedProjectPath);
      const remembered = active ? null : (sidebarProjectInteractionStates.get(projectPath) || {});
      const soloDrafts = active ? projectSoloDrafts : (remembered.projectSoloDrafts || {});
      const continueDrafts = active ? projectContinueDrafts : (remembered.projectContinueDrafts || {});
      const currentDraft = renderedTargetId === targetId && renderedProjectPath === projectPath
        ? currentInput.value
        : mode === 'solo'
          ? (soloDrafts[projectPath] || '')
          : (continueDrafts[targetId] ?? (mode === 'continue' ? continueDrafts[getProjectContinueDraftKey(projectPath)] : '') ?? '');
      if (String(currentDraft) !== String(submittedDraft)) return false;
      if (mode === 'solo') {
        soloDrafts[projectPath] = '';
        saveSidebarUiState('soloDraft', '', projectPath);
        saveSidebarUiStateBatch([{
          key: 'interaction.projectSoloDrafts.' + encodeURIComponent(projectPath).replace(/\\./g, '%2E'), value: ''
        }], projectPath);
      } else if (mode === 'flow') {
        continueDrafts[targetId] = '';
        saveSidebarUiState('flowDraft', '', projectPath);
        saveSidebarUiStateBatch([{
          key: 'interaction.projectContinueDrafts.' + encodeURIComponent(targetId).replace(/\\./g, '%2E'), value: ''
        }], projectPath);
      } else {
        continueDrafts[targetId] = '';
        const fallbackKey = getProjectContinueDraftKey(projectPath);
        continueDrafts[fallbackKey] = '';
        saveSidebarUiState('continueDraft', '', projectPath);
        saveSidebarUiStateBatch([targetId, fallbackKey].map(key => ({
          key: 'interaction.projectContinueDrafts.' + encodeURIComponent(key).replace(/\\./g, '%2E'), value: ''
        })), projectPath);
      }
      if (!active) sidebarProjectInteractionStates.set(projectPath, {
        ...remembered,
        projectSoloDrafts: { ...soloDrafts },
        projectContinueDrafts: { ...continueDrafts }
      });
      if (renderedTargetId === targetId && renderedProjectPath === projectPath) currentInput.value = '';
      return true;
    }

    function bindProjectContinueComposer(container) {
      container.querySelectorAll('[data-project-continue-step]').forEach(select => {
        const projectPath = select.getAttribute('data-project-path') || '';
        const trigger = select.querySelector('[data-solo-trigger]');
        if (trigger) {
          const label = select.querySelector('[data-solo-label]');
          label?.setAttribute('id', 'portfolio-compose-step-value');
          trigger.setAttribute('aria-labelledby', 'portfolio-compose-step-value');
          trigger.setAttribute('title', select.querySelector('[data-solo-label]')?.textContent || '');
        }
        const positionMenu = () => {
          if (!select.classList.contains('open')) return;
          const menu = select.querySelector('[data-solo-menu]');
          if (!menu) return;
          const rect = select.getBoundingClientRect();
          const below = window.innerHeight - rect.bottom - 64;
          const above = rect.top - 12;
          const openAbove = below < Math.min(190, menu.scrollHeight) && above > below;
          select.classList.toggle('open-above', openAbove);
          menu.style.maxHeight = Math.max(24, Math.min(190, openAbove ? above : below)) + 'px';
        };
        select.querySelectorAll('[data-solo-option-value]').forEach(option => option.setAttribute('role', 'option'));
        bindSoloSelect(select, value => {
          projectContinueNodeSelections[projectPath] = value;
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath, false);
          container.querySelector('[data-project-continue-step] [data-solo-trigger]')?.focus();
        });
        select.addEventListener('click', positionMenu);
        select.addEventListener('keydown', event => {
          const options = Array.from(select.querySelectorAll('[data-solo-option-value]'));
          const index = options.indexOf(document.activeElement);
          if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
            event.preventDefault();
            select.classList.add('open');
            trigger?.setAttribute('aria-expanded', 'true');
            positionMenu();
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
              : event.key === 'ArrowUp' ? (index <= 0 ? options.length - 1 : index - 1) : (index + 1) % options.length;
            options[next]?.focus();
          } else if (event.key === 'Escape') {
            trigger?.focus();
          } else if (event.key === 'Tab') {
            closeSoloSelects();
          }
        });
      });
      container.querySelectorAll('[data-project-conversation-mode]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const projectPath = button.getAttribute('data-project-path') || '';
          const input = container.querySelector('[data-project-conversation-input]');
          if (input) {
            rememberProjectConversationInput(input);
          }
          projectConversationModes[projectPath] = button.getAttribute('data-project-conversation-mode') || 'continue';
          saveSidebarUiState('conversationMode', projectConversationModes[projectPath], projectPath || 'global');
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
        });
      });
      container.querySelectorAll('[data-project-attach-files]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const projectPath = button.getAttribute('data-project-path') || currentProjects.selectedProjectPath;
          const targetId = button.getAttribute('data-conversation-target-id') || '';
          if (!projectPath || !targetId) return;
          vscode.postMessage({ command: 'attachment.choose', projectPath, targetId });
        });
      });
      container.querySelectorAll('[data-project-continue-send]').forEach(sendButton => {
        sendButton.addEventListener('click', (event) => {
          event.stopPropagation();
          const panel = sendButton.closest('[data-project-continue-composer]');
          const input = panel ? panel.querySelector('[data-project-conversation-input]') : null;
          const modelSelect = panel ? panel.querySelector('[data-project-continue-model]') : null;
          const mode = sendButton.getAttribute('data-conversation-mode') || 'continue';
          const projectPath = sendButton.getAttribute('data-project-path') || currentProjects.selectedProjectPath;
          const targetId = sendButton.getAttribute('data-conversation-target-id') || '';
          const userMessage = input ? input.value : '';
          const selectedAgentCli = composerAgent(targetId);
          const selectedModel = getSoloSelectValue(modelSelect);
          const nodeId = sendButton.getAttribute('data-next-node-id');
          const send = () => {
            if (mode === 'solo') {
              if (!projectPath || !userMessage.trim()) return;
              const launchActionId = 'launch-' + Date.now() + '-' + Math.random().toString(36).slice(2);
              const submittedFiles = getSidebarProjectFiles(projectPath, targetId);
              pendingConversationDraftClears.set(launchActionId, {
                mode, projectPath, targetId, draft: userMessage, files: [...submittedFiles]
              });
              SoloMapWebview.postAcknowledgedMessage(message => vscode.postMessage(message), {
                command: 'conversation.runSolo',
                ...conversationActionEnvelope(),
                launchActionId,
                projectPath,
                userMessage,
                agentCli: selectedAgentCli,
                model: selectedModel,
                supplementFiles: submittedFiles
              }, launchActionId);
              return;
            }
            if (mode === 'flow') {
              if (!projectPath || !userMessage.trim()) return;
              const launchActionId = 'launch-' + Date.now() + '-' + Math.random().toString(36).slice(2);
              const submittedFiles = getSidebarProjectFiles(projectPath, targetId);
              pendingConversationDraftClears.set(launchActionId, {
                mode, projectPath, targetId, draft: userMessage, files: [...submittedFiles]
              });
              SoloMapWebview.postAcknowledgedMessage(message => vscode.postMessage(message), {
                command: 'flow.run',
                ...conversationActionEnvelope(),
                launchActionId,
                projectPath,
                goal: userMessage,
                agentCli: selectedAgentCli,
                model: selectedModel,
                supplementFiles: submittedFiles
              }, launchActionId);
              return;
            }
            runNodeAgent(projectPath, nodeId, userMessage, selectedAgentCli, selectedModel, getSidebarProjectFiles(projectPath, targetId), targetId);
          };
          if (!userMessage.trim()) return;
          queuePastedAttachmentAction(targetId, send, projectPath);
        });
      });
      container.querySelectorAll('[data-project-conversation-input], [data-project-continue-agent]').forEach(item => {
        item.addEventListener('click', (event) => event.stopPropagation());
      });
      container.querySelectorAll('[data-project-continue-agent]').forEach(select => {
        const targetId = select.getAttribute('data-conversation-target-id') || '';
        bindSoloSelect(select, (value) => {
          projectConversationAgentSelections[targetId] = value || getEffectiveSettingCliPath() || 'agy';
          setTargetModelValue(targetId, projectConversationAgentSelections[targetId], getTargetModelValue(targetId, projectConversationAgentSelections[targetId]), false);
          ensureAgentModelsLoaded(projectConversationAgentSelections[targetId], targetId);
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
        });
      });
      container.querySelectorAll('[data-project-continue-model]').forEach(select => {
        const targetId = select.getAttribute('data-conversation-target-id') || '';
        bindSoloSelect(select, (value) => {
          const cli = composerAgent(targetId);
          setTargetModelValue(targetId, cli, value, true);
        });
      });
      bindSoloSelects(container);
      container.querySelectorAll('[data-project-conversation-input]').forEach(input => {
        input.addEventListener('input', () => {
          rememberProjectConversationInput(input);
        });
        const targetId = input.getAttribute('data-conversation-target-id') || '';
        bindPastedImageAttachments(input, targetId, () => currentProjects.selectedProjectPath, targetId);
        input.addEventListener('keydown', (event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
            event.preventDefault();
            const composer = input.closest('[data-project-continue-composer]');
            const sendButton = composer ? composer.querySelector('[data-project-continue-send]') : null;
            if (sendButton) sendButton.click();
          }
        });
      });
      container.querySelectorAll('[data-remove-project-file]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const value = button.getAttribute('data-remove-project-file') || '';
          const parts = value.split('::');
          const targetId = parts[0] || '';
          const index = Number(parts[1] || 0);
          if (targetId.startsWith('solo:')) {
            projectSoloFiles[targetId] = (projectSoloFiles[targetId] || []).filter((_, fileIndex) => fileIndex !== index);
          } else {
            projectContinueFiles[targetId] = (projectContinueFiles[targetId] || []).filter((_, fileIndex) => fileIndex !== index);
          }
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
        });
      });
      container.querySelectorAll('[data-open-pro-upgrade]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          vscode.postMessage({ command: 'entitlement.upgrade' });
        });
      });
      container.querySelectorAll('[data-open-flow-view]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          vscode.postMessage({ command: 'showFlowView' });
        });
      });

      const projectPath = currentProjects.selectedProjectPath;
      if (projectPath) {
        bindConversationsTree(container, projectPath, '__solo__', true);
        const portfolioProjects = Array.isArray(currentProjects.portfolio) ? currentProjects.portfolio : [];
        const project = portfolioProjects.length > 0
          ? portfolioProjects.find(p => p.path === projectPath)
          : null;
        const node = project ? getProjectContinueNode(projectPath, currentNodes.length ? currentNodes : project.nodes || []) : null;
        if (node) {
          bindConversationsTree(container, projectPath, node.id, false);
        }
      }
    }

    function issueCategoryLabel(category) {
      if (category === 'bug') return t('issueBug');
      if (category === 'feature-request') return t('issueFeature');
      if (category === 'tech-debt') return t('issueDebt');
      if (category === 'documentation') return t('issueDocs');
      if (category === 'quick-note') return t('issueQuickNote');
      return t('issueDiscussion');
    }

    function getIssueCategories() {
      return [
        { value: 'bug', label: t('issueBug') },
        { value: 'feature-request', label: t('issueFeature') },
        { value: 'tech-debt', label: t('issueDebt') },
        { value: 'discussion', label: t('issueDiscussion') },
        { value: 'documentation', label: t('issueDocs') },
        { value: 'quick-note', label: t('issueQuickNote') }
      ];
    }

    function getIssuePriorities() {
      return [
        { value: '', label: '-' },
        { value: 'P0', label: 'P0' },
        { value: 'P1', label: 'P1' },
        { value: 'P2', label: 'P2' }
      ];
    }

    function selectFirstOption(options, selectedValue) {
      const selected = String(selectedValue || '');
      const found = (options || []).find(option => option.value === selected);
      return found ? [found, ...(options || []).filter(option => option !== found)] : options;
    }

    function renderIssueStatsLine(project) {
      const issues = project.issues || {};
      if (issues.loading) {
        return '<span class="portfolio-updated">' + escapeHtml(t('issues')) + ': ' + escapeHtml(t('issueLoading')) + '</span>';
      }
      if (!issues.available) {
        return '<span class="portfolio-updated">' + escapeHtml(t('issues')) + ': ' + escapeHtml(t('issueUnavailable')) + '</span>';
      }
      const syncText = issues.syncedAt ? ' · ' + escapeHtml(issues.stale ? t('issueCached') : t('issueSynced')) + ' ' + escapeHtml(formatRelativeTime(issues.syncedAt)) : '';
      return '<span class="portfolio-updated">' + escapeHtml(t('issues')) + ': ' + escapeHtml(t('issueTotal')) + ' ' + escapeHtml(issues.total || 0) + ' · ' + escapeHtml(t('issueOpen')) + ' ' + escapeHtml(issues.open || 0) + syncText + '</span>';
    }

    function priorityRank(priority) {
      return ({ P0: 0, P1: 1, P2: 2, P3: 3 })[priority] ?? 4;
    }

    function portfolioTieBreak(a, b) {
      const recent = String((b && b.recentActivityAt) || '').localeCompare(String((a && a.recentActivityAt) || ''));
      if (recent !== 0) return recent;
      const name = String((a && a.name) || '').localeCompare(String((b && b.name) || ''));
      if (name !== 0) return name;
      return String((a && a.path) || '').localeCompare(String((b && b.path) || ''));
    }

    function sortPinnedProjects(projects) {
      return (projects || []).slice().sort((a, b) => {
        const pinnedA = a && a.pinnedAt ? 1 : 0;
        const pinnedB = b && b.pinnedAt ? 1 : 0;
        if (pinnedA !== pinnedB) return pinnedB - pinnedA;
        if ((a && a.pinnedAt) || (b && b.pinnedAt)) {
          return String((b && b.pinnedAt) || '').localeCompare(String((a && a.pinnedAt) || ''));
        }
        return 0;
      });
    }

    function applyLocalPinnedState(projectPath) {
      const now = new Date().toISOString();
      const toggle = project => {
        if (!project || project.path !== projectPath) return project;
        if (project.pinnedAt) {
          const next = { ...project };
          delete next.pinnedAt;
          return next;
        }
        return { ...project, pinnedAt: now };
      };
      currentProjects.projects = sortPinnedProjects((currentProjects.projects || []).map(toggle));
      currentProjects.portfolio = sortPinnedProjects((currentProjects.portfolio || []).map(toggle));
    }

    function daysUntilMonthEnd(date) {
      const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      return end.getDate() - date.getDate();
    }

    function getTodayWorkRhythm(date) {
      const current = date || new Date();
      const day = current.getDay();
      if (daysUntilMonthEnd(current) <= 2) return 'monthEnd';
      if (day === 1) return 'monday';
      if (day === 5) return 'friday';
      return 'daily';
    }

    function todayWorkRhythmLabel(rhythm) {
      if (rhythm === 'monthEnd') return t('todayRhythmMonthEnd');
      if (rhythm === 'monday') return t('todayRhythmMonday');
      if (rhythm === 'friday') return t('todayRhythmFriday');
      return t('todayRhythmDaily');
    }

    function isNewProjectStart(project) {
      return Number(project.progressPercent || 0) <= 0 && Number(project.completedNodes || 0) <= 0 && Number(project.pendingNodes || 0) > 0;
    }

    function hasCloseoutValue(project) {
      return Number(project.reusableSignals || 0) > 0 || project.overallStatus === 'Completed' || !!project.stageGap;
    }

    function getInvestment(project) {
      return project && project.investment ? project.investment : {};
    }

    function hasInvestmentMomentum(project) {
      const investment = getInvestment(project);
      return Number(investment.focusScore || 0) >= 30 || Number(investment.recentDurationMs || 0) >= 30 * 60 * 1000;
    }

    function formatInvestmentDuration(durationMs) {
      const minutes = Math.round(Number(durationMs || 0) / 60000);
      if (minutes <= 0) return '';
      if (minutes < 60) return minutes + (currentLanguage === 'zh' ? ' 分钟' : 'm');
      const hours = Math.round(minutes / 6) / 10;
      return hours + (currentLanguage === 'zh' ? ' 小时' : 'h');
    }

      function todayPlanScore(project) {
        let score = 0;
        const rhythm = getTodayWorkRhythm();
        const investment = getInvestment(project);
        if (Number(project.security && project.security.openCriticalHigh || 0) > 0) score += 130;
        if (Number(project.delivery && project.delivery.failedWorkflowRuns || 0) > 0) score += 120;
        if (Number(project.failedNodes || 0) > 0) score += 100;
        if (Number(((project.issues || {}).byPriority || {}).P0 || 0) > 0) score += 90;
        if (project.globalPriority === 'P0') score += 80;
        if (project.globalPriority === 'P1') score += 60;
        if (Number(project.runningNodes || 0) > 0) score += 50;
        if (Number(project.inProgressNodes || 0) > 0) score += 40;
        if (Number(project.pendingNodes || 0) > 0) score += 20;
        if (Number(project.reusableSignals || 0) > 0) score += 10;
        if (isNewProjectStart(project)) score += rhythm === 'monday' ? 35 : 12;
        if (rhythm === 'monday' && project.globalPriority === 'P1') score += 35;
        if (rhythm === 'monday' && Number(project.pendingNodes || 0) > 0) score += 10;
        if (rhythm === 'friday' && hasCloseoutValue(project)) score += 45;
        if (rhythm === 'friday' && Number(project.inProgressNodes || 0) > 0) score += 15;
        if (rhythm === 'monthEnd' && hasCloseoutValue(project)) score += 55;
        if (rhythm === 'monthEnd' && (project.globalPriority === 'P0' || project.blocker)) score += 20;
        score += Math.min(25, Math.round(Number(investment.focusScore || 0) / 4));
        return score;
      }

      function todayPlanReason(project) {
        const rhythm = getTodayWorkRhythm();
        if (Number(project.security && project.security.openCriticalHigh || 0) > 0) return t('securitySignalRisk');
        if (Number(project.delivery && project.delivery.failedWorkflowRuns || 0) > 0) return t('todayReasonDelivery');
        if (Number(project.failedNodes || 0) > 0) return t('todayReasonFailed');
        if (Number(((project.issues || {}).byPriority || {}).P0 || 0) > 0) return t('todayReasonIssue');
        if (rhythm === 'monthEnd' && hasCloseoutValue(project)) return t('todayReasonMonthReview');
        if (rhythm === 'friday' && hasCloseoutValue(project)) return t('todayReasonFridayLearning');
        if (rhythm === 'monday' && (project.globalPriority === 'P1' || isNewProjectStart(project))) return t('todayReasonWeeklyFocus');
        if (isNewProjectStart(project)) return t('todayReasonNewProject');
        if (Number(project.runningNodes || 0) > 0) return t('todayReasonRunning');
        if (Number(project.inProgressNodes || 0) > 0) return t('todayReasonInProgress');
        if (hasInvestmentMomentum(project)) return t('todayReasonInvestment');
        if (Number(project.reusableSignals || 0) > 0) return t('todayReasonReusable');
        if (Number(project.pendingNodes || 0) > 0) return t('todayReasonPending');
        return t('todayReasonReview');
      }

      function buildTodayPlanItems(portfolio, selectedProjectPath) {
        const shadowOrder = new Map();
        if (currentDailyReview
          && currentDailyReview.stale !== true
          && currentDailyReview.source === 'runtime_shadow'
          && !ignoredTodayDecisionIds.has(String(currentDailyReview.decisionId || ''))
          && Array.isArray(currentDailyReview.todos)) {
          currentDailyReview.todos.forEach((item, index) => {
            if (item && item.projectPath && !shadowOrder.has(item.projectPath)) shadowOrder.set(item.projectPath, index);
          });
        }
        const projects = (portfolio || [])
          .filter(project => project && project.path)
          .slice()
          .sort((a, b) => {
            const aShadowRank = shadowOrder.has(a.path) ? shadowOrder.get(a.path) : Number.MAX_SAFE_INTEGER;
            const bShadowRank = shadowOrder.has(b.path) ? shadowOrder.get(b.path) : Number.MAX_SAFE_INTEGER;
            return aShadowRank - bShadowRank
              || todayPlanScore(b) - todayPlanScore(a)
              || priorityRank(a.globalPriority) - priorityRank(b.globalPriority)
              || portfolioTieBreak(a, b);
          });
        if (shadowOrder.size) {
          return projects.slice(0, 3).map((project, index) => ({
            slot: index === 0 ? t('todaySlotMain') : t('todaySlotClose'),
            project
          }));
        }
        const used = new Set();
        const take = (slot, predicate) => {
          const project = projects.find(candidate => !used.has(candidate.path) && predicate(candidate));
          if (!project) return null;
          used.add(project.path);
          return { slot, project };
        };
        return [
          take(t('todaySlotUrgent'), project => Number(project.security && project.security.openCriticalHigh || 0) > 0 || Number(project.delivery && project.delivery.failedWorkflowRuns || 0) > 0 || Number(project.failedNodes || 0) > 0 || Number(((project.issues || {}).byPriority || {}).P0 || 0) > 0 || project.globalPriority === 'P0'),
          take(t('todaySlotMain'), project => project.globalPriority === 'P1' || Number(project.runningNodes || 0) > 0 || Number(project.inProgressNodes || 0) > 0 || Number(project.pendingNodes || 0) > 0),
          take(t('todaySlotClose'), project => hasInvestmentMomentum(project) || Number(project.reusableSignals || 0) > 0 || project.overallStatus === 'Completed' || project.stageGap)
        ].filter(Boolean).concat(
          projects
            .filter(project => !used.has(project.path))
            .slice(0, 3)
            .map((project, index) => ({ slot: index === 0 ? t('todaySlotMain') : t('todaySlotClose'), project }))
        ).slice(0, 3);
      }

      function renderDailyReview(review) {
        if (!review) return '';
        if (review.decisionId && ignoredTodayDecisionIds.has(String(review.decisionId))) return '';
        if (review.status === 'running') {
          return '<div class="daily-review-panel"><div class="daily-review-summary">' + escapeHtml(t('dailyReviewRunning')) + '</div></div>';
        }
        if (review.status === 'failed') {
          return '<div class="daily-review-panel"><div class="daily-review-summary">' + escapeHtml(review.error || t('dailyReviewFailed')) + '</div></div>';
        }
        const portfolio = currentProjects.portfolio || [];
        const selectedProjectPath = currentProjects.selectedProjectPath;
        const items = buildTodayPlanItems(portfolio, selectedProjectPath);
        const shownProjectPaths = new Set(items.map(it => it.project.path));

        const todos = Array.isArray(review.todos) ? review.todos : [];
        const confirmations = Array.isArray(review.needsConfirmation) ? review.needsConfirmation : [];

        const otherTodos = todos
          .filter(t => t.suggestionGroup === 'other' || (!t.suggestionGroup && !shownProjectPaths.has(t.projectPath)))
          .slice(0, 3);
        const otherConfirms = confirmations.filter(c => !shownProjectPaths.has(c.projectPath));

        if (!otherTodos.length && !otherConfirms.length && !review.summary) return '';

        let otherTodosHtml = '';
        if (otherTodos.length) {
          otherTodosHtml += '<div class="daily-review-summary" style="margin-top: 10px; font-weight: bold; font-size: 0.9em; opacity: 0.8;">' + escapeHtml(t('otherSuggestions') || '其他项目建议') + '</div>' +
            '<div class="daily-review-list">';
          for (let i = 0; i < otherTodos.length; i++) {
            const todo = otherTodos[i];
            const globalIdx = todos.indexOf(todo);
            otherTodosHtml += '<div class="daily-review-item" data-daily-review-index="' + globalIdx + '">' +
              '<div class="daily-review-title">' + escapeHtml(todo.title || '') + '</div>' +
              '<div class="daily-review-reason">' + escapeHtml(todo.reason || '') + '</div>' +
              '</div>';
          }
          otherTodosHtml += '</div>';
        }

        let otherConfirmsHtml = '';
        if (otherConfirms.length) {
          otherConfirmsHtml += '<div class="daily-review-summary" style="margin-top: 10px; font-weight: bold; font-size: 0.9em; opacity: 0.8;">' + escapeHtml(t('otherConfirmations') || '其他确认事项') + '</div>' +
            '<div class="daily-review-list">';
          for (let j = 0; j < otherConfirms.length; j++) {
            const confirm = otherConfirms[j];
            const globalIdx = confirmations.indexOf(confirm);
            otherConfirmsHtml += '<div class="daily-review-item" data-daily-confirm-index="' + globalIdx + '">' +
              '<div class="daily-review-title">' + escapeHtml(confirm.title || '') + '</div>' +
              '<div class="daily-review-reason">' + escapeHtml(confirm.reason || '') + '</div>' +
              '</div>';
          }
          otherConfirmsHtml += '</div>';
        }

        return \`
          <div class="daily-review-panel">
            \${review.summary ? \`<div class="daily-review-summary">\${escapeHtml(review.summary)}</div>\` : ''}
            \${otherTodosHtml}
            \${otherConfirmsHtml}
            \${review.stale !== true && review.source === 'runtime_shadow' && review.decisionId ? \`<button class="global-review-btn" type="button" data-ignore-today-decision>\${escapeHtml(t('dailyReviewIgnore'))}</button>\` : ''}
          </div>
        \`;
      }

      function openDailyReviewTarget(item) {
        const projectPath = item && item.projectPath ? String(item.projectPath) : '';
        if (!projectPath) return;
        recordTodayDecisionFeedback(projectPath);
        selectProjectInSidebar(projectPath);
        if (item.nodeId) {
          vscode.postMessage({ command: 'showFullRoadmap' });
        }
      }

      function recordTodayDecisionFeedback(projectPath) {
        const review = currentDailyReview || {};
        const decisionId = String(review.decisionId || '');
        const selectedProjectPath = String(projectPath || '');
        if (review.stale === true || review.source !== 'runtime_shadow' || !decisionId || !selectedProjectPath) return;
        if (ignoredTodayDecisionIds.has(decisionId) || review.feedbackOutcome === 'ignored') return;
        const recommendedProjectPath = String(review.recommendedProjectPath || '');
        vscode.postMessage({
          command: 'recordTodayShadowFeedback',
          operationId: decisionId + ':' + selectedProjectPath,
          decisionId,
          recommendedProjectPath,
          selectedProjectPath,
          outcome: recommendedProjectPath === selectedProjectPath ? 'accepted' : 'overridden'
        });
      }

      function ignoreTodayDecision() {
        const review = currentDailyReview || {};
        const decisionId = String(review.decisionId || '');
        if (review.stale === true || review.source !== 'runtime_shadow' || !decisionId) return;
        ignoredTodayDecisionIds.add(decisionId);
        vscode.postMessage({
          command: 'recordTodayShadowFeedback',
          operationId: decisionId + ':ignored',
          decisionId,
          recommendedProjectPath: String(review.recommendedProjectPath || ''),
          selectedProjectPath: '',
          outcome: 'ignored'
        });
        renderGlobalFocus(currentProjects.portfolio, currentProjects.selectedProjectPath);
      }

      function renderGlobalFocus(portfolio, selectedProjectPath) {
        if (!globalFocusPanel) return;
        const items = buildTodayPlanItems(portfolio, selectedProjectPath);
        const store = currentProjects.globalStore || {};
        const rhythm = getTodayWorkRhythm();
        if (!items.length) {
          const emptyMessageKey = !projectDataLoaded
            ? 'globalFocusLoading'
            : currentProjects.projects.length === 0
              ? 'globalFocusNoProjects'
              : 'globalFocusEmpty';
          globalFocusPanel.innerHTML = \`
            <div class="global-focus-head">
              <span class="global-focus-title"><span class="codicon codicon-target"></span>\${escapeHtml(t('globalFocusTitle'))}</span>
            </div>
            <div class="empty-portfolio">\${escapeHtml(t(emptyMessageKey))}</div>
          \`;
          return;
        }

        const review = currentDailyReview || {};
        const todos = Array.isArray(review.todos) ? review.todos : [];
        const confirmations = Array.isArray(review.needsConfirmation) ? review.needsConfirmation : [];

        let listHtml = '';
        for (let k = 0; k < items.length; k++) {
          const item = items[k];
          const project = item.project;
          const isSelected = project.path === selectedProjectPath;
          
          let actionBtnHtml = '';
          let actionNodeId = '';
          if (Number(project.security && project.security.openCriticalHigh || 0) > 0 ||
              Number(project.delivery && project.delivery.failedWorkflowRuns || 0) > 0 ||
              Number(project.failedNodes || 0) > 0 ||
              Number(((project.issues || {}).byPriority || {}).P0 || 0) > 0) {
            actionNodeId = project.recommendedNodeId || (!project.blockedNodes ? project.failedNodeId : '') || '';
            actionBtnHtml = '<button class="global-focus-action-btn urgent" type="button" data-action-project-path="' + escapeHtml(project.path) + '" data-action-node-id="' + escapeHtml(actionNodeId) + '"><span class="codicon codicon-warning"></span>' + escapeHtml(t('actionFix') || '去救火') + '</button>';
          } else if (Number(project.runningNodes || 0) > 0) {
            actionBtnHtml = '<button class="global-focus-action-btn running" type="button" data-action-project-path="' + escapeHtml(project.path) + '"><span class="codicon codicon-play"></span>' + escapeHtml(t('actionStatus') || '看状态') + '</button>';
          } else if ((Number(project.inProgressNodes || 0) > 0 || Number(project.pendingNodes || 0) > 0) && (project.recommendedNodeId || !project.blockedNodes)) {
            actionNodeId = project.recommendedNodeId || '';
            actionBtnHtml = '<button class="global-focus-action-btn primary" type="button" data-action-project-path="' + escapeHtml(project.path) + '" data-action-node-id="' + escapeHtml(actionNodeId) + '"><span class="codicon codicon-debug-continue"></span>' + escapeHtml(t('actionStart') || '开始') + '</button>';
          } else if (hasCloseoutValue(project)) {
            actionBtnHtml = '<button class="global-focus-action-btn review" type="button" data-action-project-path="' + escapeHtml(project.path) + '"><span class="codicon codicon-notebook"></span>' + escapeHtml(t('actionReview') || '去复盘') + '</button>';
          } else {
            actionBtnHtml = '<button class="global-focus-action-btn focus" type="button" data-action-project-path="' + escapeHtml(project.path) + '"><span class="codicon codicon-eye"></span>' + escapeHtml(t('actionFocus') || '聚焦') + '</button>';
          }

          const projectTodos = todos.filter(t => t.projectPath === project.path);
          const projectConfirms = confirmations.filter(c => c.projectPath === project.path);

          let subTodosHtml = '';
          if (projectTodos.length || projectConfirms.length) {
            subTodosHtml += '<div class="global-focus-sub-todos">';
            for (let i = 0; i < projectTodos.length; i++) {
              const todo = projectTodos[i];
              const globalIdx = todos.indexOf(todo);
              subTodosHtml += '<div class="global-focus-sub-todo" data-daily-review-index="' + globalIdx + '">' +
                '<span class="todo-title">' + escapeHtml(todo.title || '') + '</span>' +
                '<span class="todo-reason">' + escapeHtml(todo.reason || '') + '</span>' +
                '</div>';
            }
            for (let j = 0; j < projectConfirms.length; j++) {
              const confirm = projectConfirms[j];
              const globalIdx = confirmations.indexOf(confirm);
              subTodosHtml += '<div class="global-focus-sub-todo confirm" data-daily-confirm-index="' + globalIdx + '">' +
                '<span class="todo-title">' + escapeHtml(confirm.title || '') + '</span>' +
                '<span class="todo-reason">' + escapeHtml(confirm.reason || '') + '</span>' +
                '</div>';
            }
            subTodosHtml += '</div>';
          }

          listHtml += '<div class="global-focus-item ' + (isSelected ? 'is-selected' : '') + '" data-global-focus-project="' + escapeHtml(project.path) + '">' +
            '<div class="global-focus-row">' +
            '<span class="global-focus-main">' +
            '<span class="global-focus-name">' + escapeHtml(project.name || '') + '</span>' +
            '<span class="global-focus-action">' + escapeHtml(todayPlanReason(project)) + ' · ' + escapeHtml(project.blocker || project.globalNextAction || project.recommendedNodeTitle || '-') + '</span>' +
            '</span>' +
            '<span class="global-focus-slot">' + escapeHtml(item.slot) + '</span>' +
            '<span class="global-priority ' + escapeHtml(project.globalPriority || 'P2') + '">' + escapeHtml(project.globalPriority || 'P2') + '</span>' +
            '<span class="global-focus-action-btn-wrap">' + actionBtnHtml + '</span>' +
            '</div>' +
            subTodosHtml +
            '</div>';
        }

        globalFocusPanel.innerHTML = \`
          <div class="global-focus-head">
            <span class="global-focus-title"><span class="codicon codicon-target"></span>\${escapeHtml(t('globalFocusTitle'))}</span>
            <button class="global-review-btn" type="button" data-run-daily-review \${currentDailyReview && currentDailyReview.status === 'running' ? 'disabled' : ''}><span class="codicon codicon-sparkle"></span>\${escapeHtml(t('dailyReviewButton'))}</button>
          </div>
          <div class="global-focus-list">
            \${listHtml}
          </div>
          <div class="global-focus-foot">
            <span class="global-chip">\${escapeHtml(todayWorkRhythmLabel(rhythm))}</span>
            <span class="global-chip">\${escapeHtml(t('globalLearning'))}: \${escapeHtml(Number.isInteger(store.learningCandidateCount) ? store.learningCandidateCount : (currentLanguage === 'zh' ? '未更新' : 'Not updated'))}</span>
            <span class="global-chip">\${escapeHtml(t('globalDependencies'))}: \${escapeHtml((store.dependencies || []).length || 0)}</span>
          </div>
          \${renderDailyReview(currentDailyReview)}
        \`;
        const reviewButton = globalFocusPanel.querySelector('[data-run-daily-review]');
        if (reviewButton) {
          reviewButton.addEventListener('click', () => {
            currentDailyReview = {
              status: 'running',
              summary: '',
              todos: [],
              needsConfirmation: []
            };
            renderGlobalFocus(currentProjects.portfolio, currentProjects.selectedProjectPath);
            vscode.postMessage({ command: 'runDailyReview' });
          });
        }
        globalFocusPanel.querySelectorAll('[data-global-focus-project]').forEach(item => {
          item.addEventListener('click', () => {
            const projectPath = item.getAttribute('data-global-focus-project') || '';
            recordTodayDecisionFeedback(projectPath);
            if (projectPath === currentProjects.selectedProjectPath) return;
            selectProjectInSidebar(projectPath);
            const proj = (portfolio || []).find(p => p.path === projectPath);
            if (proj && proj.recommendedNodeId) {
              vscode.postMessage({ command: 'showFullRoadmap' });
            }
          });
        });
        globalFocusPanel.querySelectorAll('[data-action-project-path]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const projectPath = btn.getAttribute('data-action-project-path') || '';
            const nodeId = btn.getAttribute('data-action-node-id') || '';
            recordTodayDecisionFeedback(projectPath);
            if (nodeId) {
              vscode.postMessage({
                command: 'project.continue',
                ...conversationActionEnvelope(),
                projectPath,
                nodeId,
                agentCli: getEffectiveSettingCliPath()
              });
            } else {
              selectProjectInSidebar(projectPath);
              vscode.postMessage({ command: 'showFullRoadmap' });
            }
          });
        });
        globalFocusPanel.querySelectorAll('[data-daily-review-index]').forEach(item => {
          item.addEventListener('click', (e) => {
            e.stopPropagation();
            const index = Number(item.getAttribute('data-daily-review-index') || 0);
            openDailyReviewTarget((currentDailyReview && currentDailyReview.todos || [])[index]);
          });
        });
        globalFocusPanel.querySelectorAll('[data-daily-confirm-index]').forEach(item => {
          item.addEventListener('click', (e) => {
            e.stopPropagation();
            const index = Number(item.getAttribute('data-daily-confirm-index') || 0);
            openDailyReviewTarget((currentDailyReview && currentDailyReview.needsConfirmation || [])[index]);
          });
        });
        const ignoreTodayDecisionButton = globalFocusPanel.querySelector('[data-ignore-today-decision]');
        if (ignoreTodayDecisionButton) ignoreTodayDecisionButton.addEventListener('click', ignoreTodayDecision);
      }


    function renderOnboardingPanel() {
      const openCodeStatus = lastDependencyStatus && Array.isArray(lastDependencyStatus.supportedAgents)
        ? lastDependencyStatus.supportedAgents.find(agent => agent.family === 'opencode')
        : null;
      const openCodeInstallAction = !openCodeStatus || !openCodeStatus.installed
        ? '<button class="dependency-action-btn" data-first-run-opencode-install><span class="codicon codicon-cloud-download"></span>' + escapeHtml(t('installOpenCode')) + '</button>'
        : '';
      const setup = lastDependencyStatus
        ? '<div class="onboarding-agent-summary">' +
          '<div class="onboarding-kicker"><span class="codicon codicon-checklist"></span>' + escapeHtml(t('firstRunReadiness')) + '</div>' +
          '<div class="agent-readiness-panel">' + renderAgentReadinessRows(lastDependencyStatus, true) + '</div>' +
          '<div class="dependency-actions" style="margin-top: 8px;">' +
          openCodeInstallAction +
          '<button class="dependency-action-btn" data-first-run-check><span class="codicon codicon-search"></span>' + escapeHtml(t('checkDependencies')) + '</button>' +
          '<button class="dependency-action-btn" data-first-run-github><span class="codicon codicon-github"></span>' + escapeHtml(t('openGithubAuth')) + '</button>' +
          '</div>' +
          '</div>'
        : '<div class="onboarding-agent-summary"><div class="dependency-actions">' + openCodeInstallAction + '<button class="dependency-action-btn" data-first-run-check><span class="codicon codicon-search"></span>' + escapeHtml(t('checkDependencies')) + '</button></div></div>';
      const panel = SoloMapWebview.renderOnboardingPanel(t);
      return panel.endsWith('</div>') ? panel.slice(0, -6) + setup + '</div>' : panel + setup;
    }

    function renderProjectIssuePanel(project) {
      const issues = project.issues || {};
      const expanded = issuePanelExpanded || issueFormOpen || expandedIssueNumber;
      const issueHead = \`
        <div class="portfolio-issue-head">
          <span class="portfolio-issue-title"><span class="codicon codicon-issues"></span>\${escapeHtml(t('issues'))}</span>
          <div class="portfolio-issue-actions">
            \${!expanded ? \`<input type="text" class="portfolio-quick-issue-input" placeholder="\${escapeHtml(t('quickIssuePlaceholder'))}" value="\${escapeHtml(quickIssueDraftTitle)}" data-quick-issue-input data-project-path="\${escapeHtml(project.path)}" />\` : ''}
            \${expanded ? \`<button class="portfolio-issue-create" data-toggle-issue-form data-project-path="\${escapeHtml(project.path)}"><span class="codicon codicon-add"></span>\${escapeHtml(t('issueCreate'))}</button>\` : ''}
            <button class="delivery-toggle-btn" data-toggle-issue-panel data-project-path="\${escapeHtml(project.path)}" title="\${escapeHtml(expanded ? t('issueCollapse') : t('issueExpand'))}">
              <span class="codicon codicon-chevron-\${expanded ? 'up' : 'down'}"></span>
            </button>
          </div>
        </div>
      \`;
      if (!expanded) {
        return \`
          <div class="portfolio-issue-panel" data-issue-panel>
            \${issueHead}
          </div>
        \`;
      }
      if (issues.loading) {
        return \`
          <div class="portfolio-issue-panel" data-issue-panel>
            \${issueHead}
            <div class="portfolio-issue-empty">\${escapeHtml(t('issueLoading'))}</div>
            \${issueFormOpen ? renderIssueCreateForm(project.path) : ''}
          </div>
        \`;
      }
      if (!issues.available) {
        return \`
          <div class="portfolio-issue-panel" data-issue-panel>
            \${issueHead}
            <div class="portfolio-issue-empty">\${escapeHtml(t('issueUnavailable'))}</div>
            \${issueFormOpen ? renderIssueCreateForm(project.path) : ''}
          </div>
        \`;
      }
      const categoryTags = getIssueCategories()
        .map(item => \`<span class="portfolio-issue-tag"><span>\${escapeHtml(item.label)}</span><strong>\${escapeHtml(Number((issues.byCategory || {})[item.value] || 0))}</strong></span>\`)
        .join('');
      const priorityPills = ['P0', 'P1', 'P2']
        .map(priority => ({ priority, count: Number((issues.byPriority || {})[priority] || 0) }))
        .filter(item => item.count > 0)
        .map(item => \`<span class="portfolio-issue-pill">\${escapeHtml(item.priority)} \${escapeHtml(item.count)}</span>\`)
        .join('');
      const issueRows = (issues.items || []).map(issue => \`
        <button class="portfolio-issue-row" data-expand-issue-number="\${escapeHtml(issue.number)}" data-project-path="\${escapeHtml(project.path)}">
          <span class="portfolio-issue-main">
            <span class="portfolio-issue-name">#\${escapeHtml(issue.number)} \${escapeHtml(issue.title || '')}</span>
            <span class="portfolio-issue-sub">\${escapeHtml(issue.priority || issueCategoryLabel(issue.category))} · \${escapeHtml(issueCategoryLabel(issue.category))} · \${escapeHtml(issue.comments || 0)} \${escapeHtml(t('issueComments'))}\${Number(issue.thumbsUp || 0) ? ' · +' + escapeHtml(issue.thumbsUp) : ''}</span>
          </span>
          <span class="codicon codicon-chevron-down"></span>
        </button>
      \`).join('');
      return \`
        <div class="portfolio-issue-panel" data-issue-panel>
          \${issueHead}
          <div class="portfolio-issue-repo">\${escapeHtml(issues.repo || '')}\${issues.syncedAt ? ' · ' + escapeHtml(issues.stale ? t('issueCached') : t('issueSynced')) + ' ' + escapeHtml(formatRelativeTime(issues.syncedAt)) : ''}</div>
          <div class="portfolio-issue-metrics">
            <span class="portfolio-issue-pill">\${escapeHtml(t('issueTotal'))} \${escapeHtml(issues.total || 0)}</span>
            <span class="portfolio-issue-pill">\${escapeHtml(t('issueOpen'))} \${escapeHtml(issues.open || 0)}</span>
            \${priorityPills}
          </div>
          <div class="portfolio-issue-tag-grid">\${categoryTags}</div>
          \${issueFormOpen ? renderIssueCreateForm(project.path) : ''}
          \${issueActionMessage ? \`<div class="portfolio-issue-empty">\${escapeHtml(issueActionMessage)}</div>\` : ''}
          \${issueRows ? \`<div class="portfolio-issue-list">\${issueRows}</div>\` : \`<div class="portfolio-issue-empty">\${escapeHtml(t('noPortfolioMatch'))}</div>\`}
          \${expandedIssueNumber ? renderIssueDetail(project.path) : ''}
        </div>
      \`;
    }

    function renderIssueCreateForm(projectPath) {
      const categoryOptions = selectFirstOption(getIssueCategories(), issueDraftCategory);
      const priorityOptions = selectFirstOption(getIssuePriorities(), issueDraftPriority);
      return \`
        <div class="portfolio-issue-form" data-issue-create-form>
          <input class="portfolio-issue-input" data-issue-title placeholder="\${escapeHtml(t('issueTitlePlaceholder'))}" value="\${escapeHtml(issueDraftTitle)}">
          <textarea class="portfolio-issue-textarea" data-issue-body placeholder="\${escapeHtml(t('issueBodyPlaceholder'))}">\${escapeHtml(issueDraftBody)}</textarea>
          <div class="portfolio-issue-form-row">
            \${renderSoloSelect('portfolio-issue-category', 'data-issue-category', categoryOptions, false)}
            \${renderSoloSelect('portfolio-issue-priority', 'data-issue-priority', priorityOptions, false)}
          </div>
          <div class="portfolio-issue-form-row">
            <button class="portfolio-issue-action primary" data-create-issue data-project-path="\${escapeHtml(projectPath)}">\${escapeHtml(t('issueSubmit'))}</button>
            <button class="portfolio-issue-action" data-cancel-issue-form>\${escapeHtml(t('issueCancel'))}</button>
          </div>
        </div>
      \`;
    }

    function renderIssueDetail(projectPath) {
      if (!issueDetails) {
        return \`<div class="portfolio-issue-detail"><div class="portfolio-issue-empty">\${escapeHtml(t('issueLoading'))}</div></div>\`;
      }
      if (issueDetails.error) {
        return \`<div class="portfolio-issue-detail"><div class="portfolio-issue-empty">\${escapeHtml(issueDetails.error)}</div></div>\`;
      }
      const issue = issueDetails.issue || {};
      const comments = issueDetails.comments || [];
      return \`
        <div class="portfolio-issue-detail">
          <div class="portfolio-issue-name">#\${escapeHtml(issue.number)} \${escapeHtml(issue.title || '')}</div>
          \${issueDetails.stale ? \`<div class="portfolio-issue-empty">\${escapeHtml(t('issueCached'))}</div>\` : ''}
          \${issue.body ? \`<div class="portfolio-issue-comment">\${escapeHtml(issue.body).slice(0, 900)}</div>\` : ''}
          <div class="portfolio-issue-detail-actions">
            \${issue.state === 'OPEN' ? \`<button class="portfolio-issue-action primary" data-agent-fix-issue="\${escapeHtml(issue.number)}" data-project-path="\${escapeHtml(projectPath)}">\${escapeHtml(t('issueAskAgent'))}</button>\` : ''}
            \${issue.url ? \`<button class="portfolio-issue-action" data-open-issue-url="\${escapeHtml(issue.url)}">\${escapeHtml(t('issueOpenGithub'))}</button>\` : ''}
            \${issue.state === 'OPEN' ? \`<button class="portfolio-issue-action danger" data-close-issue="\${escapeHtml(issue.number)}" data-project-path="\${escapeHtml(projectPath)}">\${escapeHtml(t('issueClose'))}</button>\` : ''}
          </div>
          \${comments.length ? comments.map(comment => \`
            <div class="portfolio-issue-comment"><strong>\${escapeHtml(comment.author || '')}</strong><br>\${escapeHtml(comment.body || '').slice(0, 900)}</div>
          \`).join('') : \`<div class="portfolio-issue-empty">\${escapeHtml(t('issueNoComments'))}</div>\`}
        </div>
      \`;
    }

    function isFailedDeliveryConclusion(conclusion) {
      return ['failure', 'timed_out', 'action_required'].includes(String(conclusion || '').toLowerCase());
    }

    function deliveryConclusionLabel(conclusion) {
      const normalized = String(conclusion || '').toLowerCase();
      if (normalized === 'failure') return t('deliveryActionFailureTag');
      if (normalized === 'timed_out') return t('deliveryActionTimeoutTag');
      if (normalized === 'action_required') return t('deliveryActionRequiredTag');
      return normalized || '-';
    }

    function deliverySignalText(delivery) {
      if (!delivery || !delivery.available) return '';
      if (Number(delivery.failedWorkflowRuns || 0) > 0) return t('deliverySignalAttention');
      if (delivery.latestRelease) return t('deliverySignalRelease') + ' ' + delivery.latestRelease;
      if (delivery.stale && delivery.syncedAt) return t('checksCached');
      if (delivery.latestWorkflowStatus) return t('deliverySignalHealthy');
      return '';
    }

    function securitySignalText(security) {
      if (!security || !security.available) return '';
      const remediation = security.remediation || {};
      if (remediation.status === 'manual_running') return currentLanguage === 'zh' ? '手动整改进行中' : 'Manual fix in progress';
      if (remediation.status === 'running') return currentLanguage === 'zh' ? '正在自动整改' : 'Automatic fix in progress';
      if (remediation.status === 'awaiting_merge') return currentLanguage === 'zh' ? '本地修复待合入' : 'Local fix ready to merge';
      if (remediation.status === 'rechecking') return currentLanguage === 'zh' ? '正在复查安全告警' : 'Rechecking security alerts';
      if (Number(security.openCriticalHigh || 0) > 0) return t('securitySignalRisk') + ' ' + Number(security.openCriticalHigh || 0);
      if (security.status === 'healthy') return t('securitySignalHealthy');
      return '';
    }

    function issuePressureText(issues) {
      if (!issues || !issues.available) return '';
      const p0 = Number((issues.byPriority || {}).P0 || 0);
      const bugs = Number((issues.byCategory || {}).bug || 0);
      if (p0 > 0) return p0 + ' P0';
      if (bugs > 0) return bugs + ' bug';
      return Number(issues.open || 0) > 0 ? Number(issues.open || 0) + ' open' : '';
    }

    function normalizeProjectDerivedSignals(project) {
      if (!project) return project;
      const next = { ...project };
      const securityRisk = Number(next.security && next.security.openCriticalHigh || 0);
      const failedDelivery = Number(next.delivery && next.delivery.failedWorkflowRuns || 0);
      const p0Issues = Number(((next.issues || {}).byPriority || {}).P0 || 0);
      next.deliverySignal = deliverySignalText(next.delivery) || '';
      next.securitySignal = securitySignalText(next.security) || '';
      next.issuePressure = issuePressureText(next.issues) || '';
      if (securityRisk > 0) {
        next.globalNextAction = t('securitySignalRisk');
      } else if (failedDelivery > 0) {
        next.globalNextAction = t('todayReasonDelivery');
      } else if (p0Issues > 0) {
        next.globalNextAction = t('todayReasonIssue');
      } else if (next.recommendedNodeTitle) {
        next.globalNextAction = next.recommendedNodeTitle;
      }
      return next;
    }

    function normalizePortfolioDerivedSignals(portfolio) {
      return (portfolio || []).map(project => normalizeProjectDerivedSignals(project));
    }

    function foundationSignalText(foundation) {
      if (!foundation) return '';
      const missing = Number(foundation.missingCount || 0);
      return missing > 0 ? t('foundationMissing') + ' ' + missing : t('foundationReady');
    }

    function buildDeliveryActionPrompt(project) {
      const delivery = project && project.delivery ? project.delivery : {};
      const failedRuns = Array.isArray(delivery.recentWorkflowRuns)
        ? delivery.recentWorkflowRuns.filter(run => isFailedDeliveryConclusion(run.conclusion))
        : [];
      const failedSummary = failedRuns.length
        ? failedRuns.map((run, index) => {
          const title = run.displayTitle || run.name || 'Unknown run';
          const updated = formatRelativeTime(run.updatedAt || run.createdAt || '');
          const suffix = updated ? ' · ' + updated : '';
          return (index + 1) + '. ' + title + ' · ' + deliveryConclusionLabel(run.conclusion) + suffix;
        }).join('\\n')
        : (currentLanguage === 'zh' ? '最近 3 次检查里没有保留下来的失败明细。' : 'No failed run details were preserved from the latest 3 checks.');
      const releaseLine = delivery.latestRelease
        ? (currentLanguage === 'zh' ? '最近发布：' : 'Latest release: ') + delivery.latestRelease
        : (currentLanguage === 'zh' ? '最近发布：暂无' : 'Latest release: none');
      if (currentLanguage === 'zh') {
        return [
          '请检查这个项目当前的 GitHub Actions / 发布异常，并直接修复真正的根因。',
          '已知事实：',
          '1. 只看最近 3 次检查判断当前状态。',
          '2. 当前项目卡片显示交付异常，需要确认失败检查是否仍然成立。',
          '3. 失败检查：',
          failedSummary,
          '4. ' + releaseLine,
          '要求：先查明是哪一个工作流失败、为什么失败、是否已经被后续成功覆盖；如果仍有问题，直接改代码并验证。'
        ].join('\\n');
      }
      return [
        'Inspect the current GitHub Actions / release issue for this project and fix the real root cause.',
        'Known facts:',
        '1. Only the latest 3 checks define the current delivery state.',
        '2. The project card is showing a delivery exception that needs verification.',
        '3. Failed checks:',
        failedSummary,
        '4. ' + releaseLine,
        'Requirements: identify which workflow failed, why it failed, whether it has already been superseded by later success, and if the issue is still real, fix it in code and verify it.'
      ].join('\\n');
    }

    function buildFoundationActionPrompt(project) {
      const foundation = project && project.foundation ? project.foundation : {};
      const missing = Array.isArray(foundation.missing) ? foundation.missing : [];
      const missingSummary = missing.length
        ? missing.map((item, index) => (index + 1) + '. ' + (item.relativePath || item.label || item.key)).join('\\n')
        : (currentLanguage === 'zh' ? '当前没有缺失项明细，请重新体检项目基座。' : 'No missing foundation details are available. Re-check the project foundation.');
      if (currentLanguage === 'zh') {
        return [
          '请补齐这个项目缺失的最小项目基座。',
          '缺失项：',
          missingSummary,
          '边界：只创建缺失文件，不覆盖已有文件；基座要少而精，只服务项目可推进、可验证、可审计，不要生成大而全的文档体系。完成后检查这些文件存在且内容可直接使用。'
        ].join('\\n');
      }
      return [
        'Complete the missing minimal project foundation for this repository.',
        'Missing items:',
        missingSummary,
        'Boundary: create only missing files, do not overwrite existing files; keep the foundation small and useful for execution, verification, and auditability. Do not generate a broad documentation system.'
      ].join('\\n');
    }

    function securityActionRemediation(security) {
      const current = security && security.remediation || {};
      const candidate = security && security.remediationCandidate || {};
      return candidate.batchId && candidate.batchId !== current.batchId ? candidate : (current.batchId ? current : candidate);
    }

    function buildSecurityActionPrompt(project) {
      const security = project && project.security ? project.security : {};
      const remediation = securityActionRemediation(security);
      const alerts = [...(security.alerts || []), ...(security.lastKnownHigh || [])]
        .filter(alert => (!alert.state || String(alert.state).toLowerCase() === 'open') && ['critical', 'high'].includes(String(alert.severity || '').toLowerCase()));
      const alertSummary = alerts.length
        ? alerts.map((alert, index) => (index + 1) + '. ' + (alert.title || alert.source || 'Security alert') + ' · ' + (alert.source || 'Security') + ' · ' + (alert.severity || 'unknown') + (alert.url ? '\\n' + alert.url : '')).join('\\n')
        : (currentLanguage === 'zh' ? '当前没有保留下来的风险明细，请重新读取 GitHub security alerts。' : 'No security alert details are preserved. Re-read GitHub security alerts.');
      if (currentLanguage === 'zh') {
        return [
          '请处理这个项目当前的高危安全风险。',
          '风险项：',
          alertSummary,
          remediation.resultBranch ? '已有本地修复分支：' + remediation.resultBranch + '。请先检查并接管这份结果，避免重复修改。' : '',
          '要求：先确认风险是否仍然存在，定位真实依赖、代码扫描或配置根因；做必要的最小修改并运行相关验证。不要只忽略告警，不要把修复留给下一轮。'
        ].filter(Boolean).join('\\n');
      }
      return [
        'Fix the current high-priority security risks in this project.',
        'Alerts:',
        alertSummary,
        remediation.resultBranch ? 'Existing local fix branch: ' + remediation.resultBranch + '. Inspect and take over this result before making duplicate changes.' : '',
        'Requirements: confirm the risks are still real, identify the dependency, code scanning, or configuration root cause, make the smallest necessary fix, and run the relevant verification. Do not only dismiss alerts, and do not leave the fix for another run.'
      ].filter(Boolean).join('\\n');
    }

    function buildPullRequestReviewPrompt(project, pullRequest) {
      const pr = pullRequest || {};
      const projectName = project && (project.name || project.path) ? (project.name || project.path) : '';
      const branchLine = (pr.headRefName || '') || (pr.baseRefName || '')
        ? String(pr.headRefName || '-') + ' -> ' + String(pr.baseRefName || '-')
        : '-';
      if (currentLanguage === 'zh') {
        return [
          '请审核这个 GitHub Pull Request，并把它推进到可收口状态。',
          '项目：' + projectName,
          'PR：#' + (pr.number || '') + (pr.title ? ' ' + pr.title : ''),
          pr.url ? '链接：' + pr.url : '',
          '分支：' + branchLine,
          '作者：' + (pr.author || '-'),
          '状态：' + (pr.isDraft ? 'Draft' : pr.state || '-') + ' · Review ' + (pr.reviewDecision || '-') + ' · Merge ' + (pr.mergeStateStatus || '-'),
          pr.body ? '描述：\\n' + String(pr.body).slice(0, 1800) : '描述：暂无。',
          '要求：先检查 PR 的代码变更、关联 Issue、CI/检查状态和潜在回归；如果需要修复，直接做最小修改并验证；如果应关闭，请给出清楚理由并关闭该 PR。不要只做口头审核。'
        ].filter(Boolean).join('\\n');
      }
      return [
        'Review this GitHub Pull Request and move it to a closable state.',
        'Project: ' + projectName,
        'PR: #' + (pr.number || '') + (pr.title ? ' ' + pr.title : ''),
        pr.url ? 'URL: ' + pr.url : '',
        'Branches: ' + branchLine,
        'Author: ' + (pr.author || '-'),
        'State: ' + (pr.isDraft ? 'Draft' : pr.state || '-') + ' · Review ' + (pr.reviewDecision || '-') + ' · Merge ' + (pr.mergeStateStatus || '-'),
        pr.body ? 'Description:\\n' + String(pr.body).slice(0, 1800) : 'Description: none.',
        'Requirements: inspect the PR code changes, linked Issues, CI/check status, and regression risk first. If a fix is needed, make the smallest necessary change and verify it. If the PR should be closed, provide a clear reason and close it. Do not only leave a verbal review.'
      ].filter(Boolean).join('\\n');
    }

    function buildIssueActionPrompt(project, issueDetailsPayload) {
      const details = issueDetailsPayload || {};
      const issue = details.issue || {};
      const comments = Array.isArray(details.comments) ? details.comments : [];
      const projectName = project && (project.name || project.path) ? (project.name || project.path) : '';
      const issueNumber = issue.number || expandedIssueNumber || '';
      const issueTitle = issue.title || '';
      const issueUrl = issue.url || '';
      const issueBody = issue.body || '';
      const commentSummary = comments.length
        ? comments.slice(0, 8).map((comment, index) => {
          const author = comment.author || 'comment';
          const body = String(comment.body || '').slice(0, 900);
          return (index + 1) + '. ' + author + ': ' + body;
        }).join('\\n')
        : (currentLanguage === 'zh' ? '暂无评论。' : 'No comments yet.');
      if (currentLanguage === 'zh') {
        return [
          '请直接解决这个 GitHub Issue，并在修复验证完成后关闭它。',
          '项目：' + projectName,
          'Issue：#' + issueNumber + (issueTitle ? ' ' + issueTitle : ''),
          issueUrl ? '链接：' + issueUrl : '',
          issueBody ? '正文：\\n' + issueBody.slice(0, 1800) : '正文：暂无。',
          '评论：',
          commentSummary,
          '要求：先复现或确认问题，做必要的最小代码/文档修改，运行相关验证；确认结果成立后关闭该 GitHub Issue。不要只关闭 Issue，不要把修复留给下一轮。'
        ].filter(Boolean).join('\\n');
      }
      return [
        'Resolve this GitHub Issue directly, then close it after the fix is verified.',
        'Project: ' + projectName,
        'Issue: #' + issueNumber + (issueTitle ? ' ' + issueTitle : ''),
        issueUrl ? 'URL: ' + issueUrl : '',
        issueBody ? 'Body:\\n' + issueBody.slice(0, 1800) : 'Body: none.',
        'Comments:',
        commentSummary,
        'Requirements: reproduce or confirm the problem first, make the smallest necessary code or doc change, run the relevant verification, then close the GitHub Issue once the result is valid. Do not only close the Issue, and do not leave the fix for another run.'
      ].filter(Boolean).join('\\n');
    }

    function projectSourceState(projectPath) {
      let state = projectSourceStates.get(projectPath);
      if (!state) {
        state = {
          expanded: false, loading: false, actionPending: false, requestId: '', requestGeneration: 0,
          sourceEpoch: 0, snapshot: null, error: '', search: '', createOpen: false, createDraft: '', actionMessage: ''
        };
        projectSourceStates.set(projectPath, state);
      }
      return state;
    }

    function sourcePanelBodyId(projectPath) {
      let hash = 2166136261;
      for (let index = 0; index < projectPath.length; index += 1) {
        hash ^= projectPath.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
      }
      return 'project-source-' + (hash >>> 0).toString(36);
    }

    function sourceErrorText(code) {
      const zh = {
        invalid_branch: '这个分支名称不可用，请换一个名称。',
        branch_exists: '这个分支已经存在，可以直接切换。',
        local_changes: '当前修改会被覆盖，Git 已阻止切换；文件保持不变。',
        branch_missing: '没有找到这个本地分支，请刷新后重试。',
        result_unknown: '未能确认完整结果。请先在源代码管理中检查工作区，再刷新本地分支；SoloMap 不会自动重试。',
        action_failed: '操作没有完成，文件保持不变。请重试。'
      };
      const en = {
        invalid_branch: 'This branch name cannot be used. Choose another name.',
        branch_exists: 'This branch already exists. You can switch to it.',
        local_changes: 'Git stopped the switch because it would overwrite local changes. Your files were kept.',
        branch_missing: 'This local branch was not found. Refresh and try again.',
        result_unknown: 'The complete result could not be confirmed. Check the workspace in Source Control, then refresh local branches; SoloMap will not retry automatically.',
        action_failed: 'The action did not finish. Your files were kept. Try again.'
      };
      return (currentLanguage === 'zh' ? zh : en)[code] || (currentLanguage === 'zh' ? zh.action_failed : en.action_failed);
    }

    function sourceCurrentLabel(state) {
      const snapshot = state.snapshot;
      if (!snapshot) return state.error
        ? (currentLanguage === 'zh' ? '暂时无法读取' : 'Temporarily unavailable')
        : (currentLanguage === 'zh' ? '读取中…' : 'Loading…');
      if (!snapshot.available) return snapshot.unavailableReason === 'read_error'
        ? (currentLanguage === 'zh' ? '暂时无法读取' : 'Temporarily unavailable')
        : (currentLanguage === 'zh' ? '未启用 Git' : 'Git not available');
      return snapshot.currentBranch || (snapshot.detachedHead ? 'HEAD ' + snapshot.detachedHead : (currentLanguage === 'zh' ? '未知分支' : 'Unknown branch'));
    }

    function sourceStatusText(state) {
      if (state.error) return sourceErrorText(state.error);
      if (state.actionPending) return currentLanguage === 'zh' ? '正在完成分支操作…' : 'Finishing branch action…';
      if (state.loading) return state.snapshot
        ? (currentLanguage === 'zh' ? '正在刷新本地分支…' : 'Refreshing local branches…')
        : (currentLanguage === 'zh' ? '正在读取本地分支…' : 'Loading local branches…');
      if (state.actionMessage) return state.actionMessage;
      const snapshot = state.snapshot;
      if (!snapshot) return '';
      if (!snapshot.available) return snapshot.unavailableReason === 'read_error'
        ? (currentLanguage === 'zh' ? '暂时无法读取本地分支，请刷新重试。' : 'Local branches are temporarily unavailable. Refresh to try again.')
        : (currentLanguage === 'zh' ? '这个项目还不是 Git 仓库。' : 'This project is not a Git repository yet.');
      if (snapshot.statusError) return currentLanguage === 'zh'
        ? '本地分支已就绪，工作区状态暂时无法读取。'
        : 'Local branches are ready. Workspace status is temporarily unavailable.';
      if (snapshot.statusLoaded !== true) return currentLanguage === 'zh' ? '本地分支已就绪' : 'Local branches are ready';
      const parts = [];
      if (snapshot.changedFiles) parts.push(currentLanguage === 'zh' ? snapshot.changedFiles + ' 个文件有改动' : snapshot.changedFiles + ' changed files');
      if (snapshot.ahead) parts.push(currentLanguage === 'zh' ? '领先 ' + snapshot.ahead : snapshot.ahead + ' ahead');
      if (snapshot.behind) parts.push(currentLanguage === 'zh' ? '落后 ' + snapshot.behind : snapshot.behind + ' behind');
      if (snapshot.truncated) parts.push(currentLanguage === 'zh' ? '仅显示最近 200 个分支' : 'Showing the latest 200 branches');
      return parts.join(' · ') || (currentLanguage === 'zh' ? '工作区无本地改动' : 'No local changes');
    }

    function renderSourceBranchRows(state) {
      const snapshot = state.snapshot;
      if (!snapshot || !snapshot.available) return '';
      const query = String(state.search || '').trim().toLocaleLowerCase();
      const branches = (Array.isArray(snapshot.branches) ? snapshot.branches : [])
        .filter(branch => !query || String(branch.name || '').toLocaleLowerCase().includes(query));
      if (!branches.length) return '<div class="source-status-line">'
        + escapeHtml(currentLanguage === 'zh' ? '没有匹配的本地分支。' : 'No matching local branches.') + '</div>';
      return branches.map(branch => '<div class="source-branch-row ' + (branch.current ? 'is-current' : '') + '" data-source-branch="' + escapeHtml(branch.name) + '">'
        + '<span class="source-branch-name" title="' + escapeHtml(branch.name) + '">' + escapeHtml(branch.name) + '</span>'
        + '<button type="button" class="portfolio-issue-action" data-switch-source-branch="' + escapeHtml(branch.name) + '" '
        + (branch.current || state.actionPending ? 'disabled ' : '')
        + (branch.current ? 'aria-current="true"' : '') + '>'
        + escapeHtml(branch.current ? (currentLanguage === 'zh' ? '当前' : 'Current') : (currentLanguage === 'zh' ? '切换' : 'Switch'))
        + '</button></div>').join('');
    }

    function renderProjectSourcePanel(project) {
      const state = projectSourceState(project.path);
      const bodyId = sourcePanelBodyId(project.path);
      const currentLabel = sourceCurrentLabel(state);
      const toggleLabel = (currentLanguage === 'zh' ? (state.expanded ? '收起' : '展开') : (state.expanded ? 'Collapse' : 'Expand')) + ' Source · ' + currentLabel;
      return '<section class="portfolio-delivery-panel project-source-panel" data-source-panel="' + escapeHtml(project.path) + '">'
        + '<div class="delivery-collapsed-row source-panel-header">'
        + '<div class="delivery-title-wrapper"><span class="codicon codicon-source-control delivery-rocket-icon" aria-hidden="true"></span><span class="delivery-panel-title">Source</span></div>'
        + '<span class="delivery-status-badge source-panel-summary" data-source-current-branch role="status" title="' + escapeHtml(currentLabel) + '">' + escapeHtml(currentLabel) + '</span>'
        + '<button type="button" class="delivery-toggle-btn" data-toggle-source-panel="' + escapeHtml(project.path) + '" '
        + 'aria-expanded="' + (state.expanded ? 'true' : 'false') + '" aria-controls="' + bodyId + '" aria-label="' + escapeHtml(toggleLabel) + '" title="' + escapeHtml(toggleLabel) + '">'
        + '<span class="codicon ' + (state.expanded ? 'codicon-chevron-up' : 'codicon-chevron-down') + '" aria-hidden="true"></span>'
        + '</button></div>'
        + '<div class="source-panel-body" id="' + bodyId + '" ' + (state.expanded ? '' : 'hidden') + '>'
        + '<div class="source-toolbar">'
        + '<input type="search" class="portfolio-issue-input" data-source-search value="' + escapeHtml(state.search) + '" placeholder="'
        + escapeHtml(currentLanguage === 'zh' ? '搜索本地分支' : 'Search local branches') + '" aria-label="'
        + escapeHtml(currentLanguage === 'zh' ? '搜索本地分支' : 'Search local branches') + '">'
        + '<button type="button" class="portfolio-issue-action" data-refresh-source title="' + escapeHtml(currentLanguage === 'zh' ? '刷新本地分支' : 'Refresh local branches') + '" '
        + ((state.loading || state.actionPending) ? 'disabled' : '') + '>' + escapeHtml(currentLanguage === 'zh' ? '刷新' : 'Refresh') + '</button>'
        + '<button type="button" class="portfolio-issue-action" data-open-source-scm>' + escapeHtml(currentLanguage === 'zh' ? '源代码管理' : 'Source Control') + '</button>'
        + '</div>'
        + '<div class="source-status-line ' + (state.error ? 'is-error' : '') + '" data-source-status '
        + (state.error ? 'role="alert"' : 'role="status"') + '>' + escapeHtml(sourceStatusText(state)) + '</div>'
        + '<div class="source-branch-list" data-source-branch-list aria-label="'
        + escapeHtml(currentLanguage === 'zh' ? '本地分支' : 'Local branches') + '">' + renderSourceBranchRows(state) + '</div>'
        + '<div class="source-create-row"><button type="button" class="portfolio-issue-action" data-toggle-source-create>'
        + escapeHtml(currentLanguage === 'zh' ? '新建分支' : 'New branch') + '</button></div>'
        + '<div class="source-create-row" data-source-create-row ' + (state.createOpen ? '' : 'hidden') + '>'
        + '<input type="text" class="portfolio-issue-input" data-source-create-input value="' + escapeHtml(state.createDraft) + '" placeholder="feature/my-change" aria-label="'
        + escapeHtml(currentLanguage === 'zh' ? '新分支名称' : 'New branch name') + '">'
        + '<button type="button" class="portfolio-issue-action" data-create-source-branch ' + ((!String(state.createDraft || '').trim() || state.actionPending) ? 'disabled' : '') + '>'
        + escapeHtml(currentLanguage === 'zh' ? '创建并切换' : 'Create and switch') + '</button>'
        + '</div></div></section>';
    }

    function updateProjectSourcePanel(projectPath, preserveBranchRows) {
      if (!portfolioList || !portfolioList.querySelectorAll) return;
      const panel = Array.from(portfolioList.querySelectorAll('[data-source-panel]'))
        .find(candidate => candidate.getAttribute('data-source-panel') === projectPath);
      if (!panel) return;
      const state = projectSourceState(projectPath);
      const toggle = panel.querySelector('[data-toggle-source-panel]');
      const body = panel.querySelector('.source-panel-body');
      if (toggle) {
        toggle.setAttribute('aria-expanded', state.expanded ? 'true' : 'false');
        const label = (currentLanguage === 'zh' ? (state.expanded ? '收起' : '展开') : (state.expanded ? 'Collapse' : 'Expand')) + ' Source · ' + sourceCurrentLabel(state);
        toggle.setAttribute('aria-label', label);
        toggle.title = label;
        const icon = toggle.querySelector('.codicon-chevron-down, .codicon-chevron-up');
        if (icon) icon.className = 'codicon ' + (state.expanded ? 'codicon-chevron-up' : 'codicon-chevron-down');
      }
      if (body) body.hidden = !state.expanded;
      const current = panel.querySelector('[data-source-current-branch]');
      if (current) {
        current.textContent = sourceCurrentLabel(state);
        current.title = sourceCurrentLabel(state);
      }
      const status = panel.querySelector('[data-source-status]');
      if (status) {
        status.textContent = sourceStatusText(state);
        status.classList.toggle('is-error', Boolean(state.error));
        status.setAttribute('role', state.error ? 'alert' : 'status');
      }
      const search = panel.querySelector('[data-source-search]');
      if (search && search !== document.activeElement && search.value !== state.search) search.value = state.search;
      const branchList = panel.querySelector('[data-source-branch-list]');
      if (branchList && !preserveBranchRows) {
        if (activeSourceBranchPointers.has(projectPath) || activeSourceBranchKeys.has(projectPath)) pendingSourceBranchRows.add(projectPath);
        else branchList.innerHTML = renderSourceBranchRows(state);
      }
      const refresh = panel.querySelector('[data-refresh-source]');
      if (refresh) refresh.disabled = state.loading || state.actionPending;
      const createRow = panel.querySelector('[data-source-create-row]');
      if (createRow) createRow.hidden = !state.createOpen;
      const createInput = panel.querySelector('[data-source-create-input]');
      if (createInput && createInput !== document.activeElement && createInput.value !== state.createDraft) createInput.value = state.createDraft;
      const create = panel.querySelector('[data-create-source-branch]');
      if (create) create.disabled = !String(state.createDraft || '').trim() || state.actionPending;
    }

    function scheduleSelectedProjectSourceRead() {
      const projectPath = currentProjects.selectedProjectPath;
      const generation = projectGeneration;
      if (!projectPath || pendingProjectSelectionPath) return;
      const current = projectSourceState(projectPath);
      if (current.requestId && current.requestGeneration === generation) return;
      setTimeout(() => {
        if (projectGeneration !== generation || currentProjects.selectedProjectPath !== projectPath || pendingProjectSelectionPath) return;
        const state = projectSourceState(projectPath);
        if (state.requestId && state.requestGeneration === generation) return;
        if (state.requestGeneration !== generation) {
          state.loading = false;
          state.actionPending = false;
        }
        requestProjectSourceSnapshot(projectPath);
      }, 0);
    }

    function requestProjectSourceSnapshot(projectPath) {
      const state = projectSourceState(projectPath);
      if (!projectPath || state.loading || state.actionPending) return;
      state.loading = true;
      state.error = '';
      state.actionMessage = '';
      state.requestId = 'source-read:' + Date.now() + ':' + Math.random().toString(36).slice(2);
      state.requestGeneration = projectGeneration;
      updateProjectSourcePanel(projectPath);
      vscode.postMessage({
        command: 'source.read', projectPath, requestId: state.requestId,
        sourceEpoch: state.sourceEpoch, projectGeneration: state.requestGeneration
      });
    }

    function beginProjectSourceAction(projectPath, action, branch) {
      const state = projectSourceState(projectPath);
      if (!projectPath || state.actionPending || !branch) return;
      state.sourceEpoch += 1;
      state.loading = false;
      state.actionPending = true;
      state.error = '';
      state.actionMessage = '';
      state.requestId = 'source-action:' + Date.now() + ':' + Math.random().toString(36).slice(2);
      state.requestGeneration = projectGeneration;
      const interactionId = 'source-' + action + ':' + Date.now() + ':' + Math.random().toString(36).slice(2);
      updateProjectSourcePanel(projectPath);
      vscode.postMessage({
        command: action === 'create' ? 'source.createBranch' : 'source.switchBranch',
        projectPath, branch, requestId: state.requestId, sourceEpoch: state.sourceEpoch,
        projectGeneration: state.requestGeneration, interactionId, interactionAcceptedWallMs: Date.now()
      });
    }

    function bindProjectSourcePanel(panel) {
      const projectPath = panel.getAttribute('data-source-panel') || '';
      const state = projectSourceState(projectPath);
      const toggle = panel.querySelector('[data-toggle-source-panel]');
      if (toggle) toggle.addEventListener('click', event => {
        event.stopPropagation();
        state.expanded = !state.expanded;
        updateProjectSourcePanel(projectPath);
        if (state.expanded && !state.snapshot && !state.loading && !state.requestId && !pendingProjectSelectionPath) requestProjectSourceSnapshot(projectPath);
      });
      const search = panel.querySelector('[data-source-search]');
      if (search) {
        search.addEventListener('click', event => event.stopPropagation());
        search.addEventListener('input', () => {
          state.search = search.value;
          const branchList = panel.querySelector('[data-source-branch-list]');
          if (branchList) branchList.innerHTML = renderSourceBranchRows(state);
        });
      }
      const refresh = panel.querySelector('[data-refresh-source]');
      if (refresh) refresh.addEventListener('click', event => {
        event.stopPropagation();
        requestProjectSourceSnapshot(projectPath);
      });
      const openScm = panel.querySelector('[data-open-source-scm]');
      if (openScm) openScm.addEventListener('click', event => {
        event.stopPropagation();
        vscode.postMessage({ command: 'source.openScm', projectPath });
      });
      const toggleCreate = panel.querySelector('[data-toggle-source-create]');
      if (toggleCreate) toggleCreate.addEventListener('click', event => {
        event.stopPropagation();
        state.createOpen = !state.createOpen;
        updateProjectSourcePanel(projectPath);
        if (state.createOpen) setTimeout(() => panel.querySelector('[data-source-create-input]')?.focus(), 0);
      });
      const createInput = panel.querySelector('[data-source-create-input]');
      const create = panel.querySelector('[data-create-source-branch]');
      if (createInput) {
        createInput.addEventListener('click', event => event.stopPropagation());
        createInput.addEventListener('input', () => {
          state.createDraft = createInput.value;
          if (create) create.disabled = !state.createDraft.trim() || state.actionPending;
        });
        createInput.addEventListener('keydown', event => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          event.stopPropagation();
          beginProjectSourceAction(projectPath, 'create', state.createDraft.trim());
        });
      }
      if (create) create.addEventListener('click', event => {
        event.stopPropagation();
        beginProjectSourceAction(projectPath, 'create', state.createDraft.trim());
      });
      const branchList = panel.querySelector('[data-source-branch-list]');
      if (branchList) {
        branchList.addEventListener('pointerdown', event => {
          const button = event.target && event.target.closest ? event.target.closest('[data-switch-source-branch]') : null;
          if (button) activeSourceBranchPointers.add(projectPath);
        });
        branchList.addEventListener('keydown', event => {
          if (!['Enter', ' ', 'Spacebar'].includes(event.key)) return;
          const button = event.target && event.target.closest ? event.target.closest('[data-switch-source-branch]') : null;
          if (button) activeSourceBranchKeys.add(projectPath);
        });
        branchList.addEventListener('click', event => {
          const button = event.target && event.target.closest ? event.target.closest('[data-switch-source-branch]') : null;
          if (!button) return;
          event.stopPropagation();
          beginProjectSourceAction(projectPath, 'switch', button.getAttribute('data-switch-source-branch') || '');
        });
      }
    }

    function settleSourceBranchPointer() {
      const projectPaths = Array.from(activeSourceBranchPointers);
      activeSourceBranchPointers.clear();
      setTimeout(() => projectPaths.forEach(projectPath => {
        if (!pendingSourceBranchRows.delete(projectPath)) return;
        updateProjectSourcePanel(projectPath);
      }), 0);
    }

    function settleSourceBranchKey(event) {
      if (!['Enter', ' ', 'Spacebar'].includes(event.key)) return;
      const projectPaths = Array.from(activeSourceBranchKeys);
      activeSourceBranchKeys.clear();
      setTimeout(() => projectPaths.forEach(projectPath => {
        if (!pendingSourceBranchRows.delete(projectPath)) return;
        updateProjectSourcePanel(projectPath);
      }), 0);
    }

    document.addEventListener('pointerup', settleSourceBranchPointer, true);
    document.addEventListener('pointercancel', settleSourceBranchPointer, true);
    document.addEventListener('keyup', settleSourceBranchKey, true);

    function renderProjectDeliveryPanel(project) {
      const delivery = project && project.delivery ? project.delivery : null;
      const pullRequests = project && project.pullRequests ? project.pullRequests : null;
      const security = project && project.security ? project.security : null;
      const foundation = project && project.foundation ? project.foundation : null;
      const hasFoundationGap = Number(foundation && foundation.missingCount || 0) > 0;
      const securityAlerts = security && Array.isArray(security.alerts)
        ? security.alerts.filter(alert => (!alert.state || alert.state === 'open') && ['critical', 'high'].includes(String(alert.severity || '').toLowerCase()))
        : [];
      const pullRequestItems = pullRequests && Array.isArray(pullRequests.items) ? pullRequests.items : [];
      const pullRequestOpenCount = Math.max(Number(pullRequests && pullRequests.open || 0), pullRequestItems.length);
      const securityRiskCount = security && security.stale ? 0 : Math.max(Number(security && security.openCriticalHigh || 0), securityAlerts.length);
      const hasSecurityRisk = securityRiskCount > 0;
      const remediation = securityActionRemediation(security);
      const hasOpenPullRequests = pullRequestOpenCount > 0;
      if ((!delivery || (!delivery.available && !delivery.loading && !delivery.message)) && (!pullRequests || (!pullRequests.available && !pullRequests.loading && !pullRequests.message)) && !security && !hasFoundationGap) {
        return '';
      }
      const recentRuns = Array.isArray(delivery && delivery.recentWorkflowRuns) ? delivery.recentWorkflowRuns : [];
      const failedRuns = recentRuns.filter(run => isFailedDeliveryConclusion(run.conclusion));
      const hasFailure = failedRuns.length > 0;
      const expanded = deliveryActionPanelExpanded;
      const refreshBusy = projectRefreshPaths.has(project.path);
      const hasActionRisk = hasSecurityRisk || hasFailure || hasOpenPullRequests;

      const runRows = failedRuns.map(run => {
        const title = run.displayTitle || run.name || '-';
        const time = formatRelativeTime(run.updatedAt || run.createdAt || '');
        return '<div class="portfolio-delivery-row">'
          + '<span class="portfolio-issue-main">'
          + '<span class="portfolio-issue-name">' + escapeHtml(title) + '</span>'
          + '<span class="portfolio-issue-sub">' + escapeHtml(deliveryConclusionLabel(run.conclusion)) + (time ? ' · ' + escapeHtml(time) : '') + '</span>'
          + '</span>'
          + (run.url ? '<button class="portfolio-issue-action" data-open-delivery-run="' + escapeHtml(run.url) + '">' + escapeHtml(t('deliveryActionOpenRun')) + '</button>' : '')
          + '</div>';
      }).join('');

      const latestRunUrl = failedRuns[0]?.url || (delivery && delivery.latestWorkflowUrl) || '';

      // 收起时的简短状态文字
      const checksFailedLabel = currentLanguage === 'zh' ? '检查失败' : 'Checks failed';
      const checksHealthyLabel = currentLanguage === 'zh' ? '检查正常' : 'Checks healthy';
      
      let miniStatusText = '';
      if (security && security.loading) {
        miniStatusText = t('issueLoading');
      } else if (remediation && remediation.status === 'running') {
        miniStatusText = currentLanguage === 'zh' ? '正在自动整改' : 'Automatic fix in progress';
      } else if (remediation && remediation.status === 'manual_running') {
        miniStatusText = currentLanguage === 'zh' ? '手动整改进行中' : 'Manual fix in progress';
      } else if (remediation && remediation.status === 'awaiting_merge') {
        miniStatusText = currentLanguage === 'zh' ? '本地修复待合入' : 'Local fix ready to merge';
      } else if (remediation && remediation.status === 'rechecking') {
        miniStatusText = currentLanguage === 'zh' ? '正在复查' : 'Rechecking';
      } else if (hasSecurityRisk) {
        miniStatusText = t('securitySignalRisk') + ' ' + securityRiskCount;
      } else if (delivery && delivery.loading) {
        miniStatusText = t('issueLoading');
      } else if (hasFailure) {
        miniStatusText = checksFailedLabel + ' ' + failedRuns.length;
      } else if (hasOpenPullRequests) {
        miniStatusText = t('pullRequestActionOpen') + ' ' + pullRequestOpenCount;
      } else if (hasFoundationGap) {
        miniStatusText = t('foundationMissing') + ' ' + foundation.missingCount;
      } else if (!delivery || !delivery.available) {
        miniStatusText = currentLanguage === 'zh' ? '暂无信号' : 'No signal';
      } else {
        const releaseStr = delivery && delivery.latestRelease ? ' · ' + delivery.latestRelease : '';
        miniStatusText = checksHealthyLabel + releaseStr;
      }

      if (!expanded) {
        return '<div class="portfolio-delivery-panel ' + (hasActionRisk ? 'is-failed' : 'is-healthy') + '" data-delivery-action-panel>'
          + '<div class="delivery-collapsed-row">'
          + '<div class="delivery-title-wrapper">'
          + '<span class="codicon codicon-rocket delivery-rocket-icon"></span>'
          + '<span class="delivery-panel-title">' + escapeHtml(t('deliveryActionTitle')) + '</span>'
          + '</div>'
          + '<div class="delivery-status-badge ' + (hasActionRisk ? 'status-failed' : 'status-healthy') + '">'
          + escapeHtml(miniStatusText)
          + '</div>'
          + '<button class="delivery-toggle-btn" data-toggle-delivery-panel title="' + escapeHtml(t('deliveryActionShow')) + '">'
          + '<span class="codicon codicon-chevron-down"></span>'
          + '</button>'
          + '</div>'
          + '</div>';
      }

      const pullRequestRows = pullRequestItems.length
        ? pullRequestItems.map(pr => '<div class="portfolio-delivery-row">'
          + '<span class="portfolio-issue-main">'
          + '<span class="portfolio-issue-name">#' + escapeHtml(pr.number || '') + ' ' + escapeHtml(pr.title || '-') + '</span>'
          + '<span class="portfolio-issue-sub">'
          + escapeHtml((pr.isDraft ? 'Draft' : pr.state || 'PR') + ' · ' + (pr.reviewDecision || 'review') + ' · ' + (pr.mergeStateStatus || 'merge') + ' · ' + (pr.headRefName || '-') + ' -> ' + (pr.baseRefName || '-'))
          + '</span>'
          + '</span>'
          + '<button class="portfolio-issue-action primary" data-agent-review-pr="' + escapeHtml(pr.number) + '" data-project-path="' + escapeHtml(project.path) + '">' + escapeHtml(t('pullRequestActionReview')) + '</button>'
          + (pr.url ? '<button class="portfolio-issue-action" data-open-pr-url="' + escapeHtml(pr.url) + '">' + escapeHtml(t('pullRequestOpenGithub')) + '</button>' : '')
          + '<button class="portfolio-issue-action danger" data-close-pr="' + escapeHtml(pr.number) + '" data-project-path="' + escapeHtml(project.path) + '">' + escapeHtml(t('pullRequestActionClose')) + '</button>'
          + '</div>').join('')
        : '';
      const securityRows = securityAlerts.length
        ? securityAlerts.map(alert => '<div class="portfolio-delivery-row">'
          + '<span class="portfolio-issue-main">'
          + '<span class="portfolio-issue-name">' + escapeHtml(alert.title || alert.source || '-') + '</span>'
          + '<span class="portfolio-issue-sub">' + escapeHtml((alert.source || 'Security') + ' · ' + (alert.severity || 'unknown')) + '</span>'
          + '</span>'
          + '</div>').join('')
        : '';
      const securityRepo = String((security && security.repo) || '').trim();
      const securityAuditUrl = securityRepo ? 'https://github.com/' + securityRepo + '/security' : '';
      const foundationRows = hasFoundationGap && Array.isArray(foundation.missing)
        ? foundation.missing.map(item => '<div class="portfolio-delivery-row">'
          + '<span class="portfolio-issue-main">'
          + '<span class="portfolio-issue-name">' + escapeHtml(item.relativePath || item.label || item.key) + '</span>'
          + '<span class="portfolio-issue-sub">' + escapeHtml(t('foundationMissing')) + '</span>'
          + '</span>'
          + '</div>').join('')
        : '';
      const remediationStatusText = !remediation ? ''
        : remediation.status === 'pending' && remediation.waitingReason === 'automatic_budget_cooldown'
          ? (currentLanguage === 'zh' ? '今日自动整改已运行，可随时手动处理' : 'Automatic remediation ran today; you can fix this manually now')
          : remediation.status === 'pending' ? (currentLanguage === 'zh' ? '等待项目空闲后自动整改' : 'Waiting for the project to become idle')
          : remediation.status === 'running' ? (currentLanguage === 'zh' ? '正在隔离环境中自动整改' : 'Fixing in an isolated workspace')
            : remediation.status === 'manual_running' ? (currentLanguage === 'zh' ? '手动整改已接管本批告警' : 'Manual remediation has taken over this alert batch')
            : remediation.status === 'awaiting_merge' ? (currentLanguage === 'zh' ? '本地修复已完成；按现有流程合入后会自动复查' : 'Local fix is ready; alerts will be rechecked after your normal merge')
              : remediation.status === 'rechecking' ? (currentLanguage === 'zh' ? '已检测到合入，正在复查 GitHub 告警' : 'Merge detected; rechecking GitHub alerts')
                : remediation.status === 'completed' ? (currentLanguage === 'zh' ? '复查完成，本批告警已消除' : 'Recheck complete; this alert batch is resolved')
                  : remediation.status === 'blocked' ? (currentLanguage === 'zh' ? '自动整改未能完成，可手动接管' : 'Automatic fix needs manual takeover')
                    : '';
      const remediationRows = remediationStatusText
        ? '<div class="portfolio-delivery-row"><span class="portfolio-issue-main">'
          + '<span class="portfolio-issue-name">' + escapeHtml(remediationStatusText) + '</span>'
          + (remediation.resultBranch ? '<span class="portfolio-issue-sub">' + escapeHtml(remediation.resultBranch) + '</span>' : '')
          + '</span></div>'
        : '';

      return '<div class="portfolio-delivery-panel is-expanded ' + (hasActionRisk ? 'is-failed' : 'is-healthy') + '" data-delivery-action-panel>'
        + '<div class="delivery-header-row">'
        + '<div class="delivery-title-wrapper">'
        + '<span class="codicon codicon-rocket delivery-rocket-icon"></span>'
        + '<span class="delivery-panel-title">' + escapeHtml(t('deliveryActionTitle')) + '</span>'
        + '</div>'
        + '<button class="delivery-toggle-btn" data-toggle-delivery-panel title="' + escapeHtml(t('deliveryActionHide')) + '">'
        + '<span class="codicon codicon-chevron-up"></span>'
        + '</button>'
        + '</div>'
        + '<div class="delivery-grid">'
        + '<div class="delivery-card checks-card ' + (hasSecurityRisk ? 'card-failed' : security && security.status === 'healthy' ? 'card-healthy' : '') + '">'
        + '<div class="delivery-card-title"><span class="codicon codicon-shield"></span>' + escapeHtml(t('deliveryActionSecurity')) + '</div>'
        + '<div class="delivery-card-value">'
        + (hasSecurityRisk
          ? '<span class="failed-count-highlight">' + securityRiskCount + ' ' + (currentLanguage === 'zh' ? '个高危' : 'high risk') + '</span>'
          : security && security.status === 'healthy'
            ? '<span class="healthy-highlight">' + escapeHtml(t('securitySignalHealthy')) + '</span>'
            : '<span>' + escapeHtml(t('deliveryActionSecurityUnknown')) + '</span>')
        + '</div>'
        + '</div>'
        + '<div class="delivery-card checks-card ' + (hasOpenPullRequests ? 'card-failed' : 'card-healthy') + '">'
        + '<div class="delivery-card-title"><span class="codicon codicon-git-pull-request"></span>' + escapeHtml(t('pullRequestActionTitle')) + '</div>'
        + '<div class="delivery-card-value">'
        + (hasOpenPullRequests
          ? '<span class="failed-count-highlight">' + pullRequestOpenCount + ' ' + escapeHtml(t('pullRequestActionOpen')) + '</span>'
          : '<span class="healthy-highlight">' + (currentLanguage === 'zh' ? '无待处理' : 'None open') + '</span>')
        + '</div>'
        + '</div>'
        + '<div class="delivery-card checks-card ' + (hasFailure ? 'card-failed' : 'card-healthy') + '">'
        + '<div class="delivery-card-title"><span class="codicon codicon-tasklist"></span>' + escapeHtml(t('deliveryActionLatestChecks')) + '</div>'
        + '<div class="delivery-card-value">'
        + (hasFailure
          ? '<span class="failed-count-highlight">' + failedRuns.length + ' ' + (currentLanguage === 'zh' ? '次失败' : 'failed') + '</span>'
          : '<span class="healthy-highlight">' + (currentLanguage === 'zh' ? '全部正常' : 'Healthy') + '</span>')
        + '</div>'
        + '</div>'
        + '<div class="delivery-card release-card">'
        + '<div class="delivery-card-title"><span class="codicon codicon-checklist"></span>' + escapeHtml(t('deliveryActionFoundation')) + '</div>'
        + '<div class="delivery-card-value">'
        + (hasFoundationGap
          ? '<span class="failed-count-highlight">' + foundation.missingCount + ' ' + (currentLanguage === 'zh' ? '项缺失' : 'missing') + '</span>'
          : '<span class="healthy-highlight">' + escapeHtml(t('foundationReady')) + '</span>')
        + '</div>'
        + '</div>'
        + '</div>'
        + '<div class="delivery-meta-info">'
        + '<span class="delivery-repo-text" title="' + escapeHtml((delivery && delivery.repo) || (security && security.repo) || '') + '">'
        + '<span class="codicon codicon-github"></span> ' + escapeHtml((delivery && delivery.repo) || (security && security.repo) || t('deliveryActionRepoMissing'))
        + '</span>'
        + ((delivery && delivery.syncedAt) || (security && security.syncedAt)
          ? '<span>' + escapeHtml((delivery && delivery.stale) || (security && security.stale) ? t('issueCached') : t('issueSynced')) + ' ' + escapeHtml(formatRelativeTime((delivery && delivery.syncedAt) || (security && security.syncedAt))) + '</span>'
          : '')
        + '</div>'
        + (hasFailure
          ? '<div class="delivery-runs-section">'
            + '<div class="delivery-section-title">' + (currentLanguage === 'zh' ? '未通过的检查：' : 'Failed checks:') + '</div>'
            + '<div class="portfolio-delivery-list">' + runRows + '</div>'
            + '</div>'
          : '')
        + (pullRequestRows
          ? '<div class="delivery-runs-section">'
            + '<div class="delivery-section-title">' + escapeHtml(t('pullRequestActionTitle')) + '</div>'
            + '<div class="portfolio-delivery-list">' + pullRequestRows + '</div>'
            + '</div>'
          : '')
        + (securityRows
          ? '<div class="delivery-runs-section">'
            + '<div class="delivery-section-head">'
            + '<div class="delivery-section-title">' + escapeHtml(t('deliveryActionSecurity')) + '</div>'
            + (securityAuditUrl
              ? '<button class="security-audit-link" data-open-security-audit="' + escapeHtml(securityAuditUrl) + '">'
                + '<span class="codicon codicon-github"></span>'
                + escapeHtml(currentLanguage === 'zh' ? 'GitHub 审计' : 'GitHub audit')
                + '</button>'
              : '')
            + '</div>'
            + '<div class="portfolio-delivery-list security-risk-list">' + securityRows + '</div>'
            + '</div>'
          : '')
        + (remediationRows
          ? '<div class="delivery-runs-section">'
            + '<div class="delivery-section-title">' + escapeHtml(currentLanguage === 'zh' ? '安全整改进度' : 'Security remediation') + '</div>'
            + '<div class="portfolio-delivery-list">' + remediationRows + '</div>'
            + '</div>'
          : '')
        + (foundationRows
          ? '<div class="delivery-runs-section">'
            + '<div class="delivery-section-title">' + escapeHtml(t('deliveryActionFoundation')) + '</div>'
            + '<div class="portfolio-delivery-list">' + foundationRows + '</div>'
            + '</div>'
          : '')
        + (deliveryActionMessage
          ? '<div class="delivery-toast-message">' + escapeHtml(deliveryActionMessage) + '</div>'
          : '')
        + '<div class="delivery-footer-actions">'
        + '<button class="delivery-action-btn secondary-btn" data-refresh-delivery-project-path="' + escapeHtml(project.path) + '"' + (refreshBusy ? ' disabled' : '') + '>'
        + '<span class="codicon codicon-refresh' + (refreshBusy ? ' loading-spin' : '') + '"></span>'
        + escapeHtml(refreshBusy ? t('testing') : t('deliveryActionRefresh'))
        + '</button>'
        + (latestRunUrl
          ? '<button class="delivery-action-btn secondary-btn" data-open-delivery-run="' + escapeHtml(latestRunUrl) + '">'
            + '<span class="codicon codicon-link-external"></span>'
            + escapeHtml(t('deliveryActionOpenRun'))
            + '</button>'
          : '')
        + (hasFailure
          ? '<button class="delivery-action-btn primary-btn pulse-glow" data-agent-fix-delivery-project-path="' + escapeHtml(project.path) + '">'
            + '<span class="codicon codicon-tools"></span>'
            + escapeHtml(t('deliveryActionAgent'))
            + '</button>'
          : '')
        + (hasSecurityRisk || securityAlerts.length > 0 || (security && security.lastKnownHigh && security.lastKnownHigh.length > 0)
          ? '<button class="delivery-action-btn primary-btn pulse-glow" data-agent-fix-security-project-path="' + escapeHtml(project.path) + '">'
            + '<span class="codicon codicon-shield"></span>'
            + escapeHtml(t('deliveryActionFixSecurity'))
            + '</button>'
          : '')
        + (hasFoundationGap
          ? '<button class="delivery-action-btn secondary-btn" data-agent-fix-foundation-project-path="' + escapeHtml(project.path) + '">'
            + '<span class="codicon codicon-checklist"></span>'
            + escapeHtml(t('deliveryActionFixFoundation'))
            + '</button>'
          : '')
        + '</div>'
        + '</div>';
    }

    function latestRoadmapRevisionConversation(projectPath) {
      return (sidebarRoadmapRevisionConversations[projectPath] || [])
        .slice()
        .sort((a, b) => {
          const idDiff = Number(b && b.id || 0) - Number(a && a.id || 0);
          if (idDiff) return idDiff;
          return Date.parse(String(b && b.timestamp || '')) - Date.parse(String(a && a.timestamp || ''));
        })[0] || null;
    }

    function reconcileRoadmapRevisionConversations(projectPath, conversations) {
      const currentLatest = latestRoadmapRevisionConversation(projectPath);
      const incoming = (conversations || [])
        .slice()
        .sort((a, b) => {
          const idDiff = Number(b && b.id || 0) - Number(a && a.id || 0);
          if (idDiff) return idDiff;
          return Date.parse(String(b && b.timestamp || '')) - Date.parse(String(a && a.timestamp || ''));
        })[0] || null;
      if (currentLatest && incoming) {
        const currentId = Number(currentLatest.id || 0);
        const incomingId = Number(incoming.id || 0);
        const currentStatus = String(currentLatest.status || '');
        const incomingStatus = String(incoming.status || '');
        const currentIsTerminal = currentStatus && currentStatus !== 'Running';
        if (incomingId < currentId || (incomingId === currentId && currentIsTerminal && incomingStatus === 'Running')) {
          return;
        }
      }
      sidebarRoadmapRevisionConversations[projectPath] = conversations || [];
      const latest = latestRoadmapRevisionConversation(projectPath);
      if (!latest) return;
      const latestId = Number(latest.id || 0);
      const status = String(latest.status || '');
      if (status === 'Running') {
        startingRoadmapRevisionPaths.delete(projectPath);
        pendingRoadmapRevisionPaths.add(projectPath);
        if (!Object.prototype.hasOwnProperty.call(roadmapRevisionPendingAfterIds, projectPath)) {
          roadmapRevisionPendingAfterIds[projectPath] = Math.max(0, latestId - 1);
        }
        roadmapRevisionResults[projectPath] = '';
        return;
      }
      const baselineId = Number(roadmapRevisionPendingAfterIds[projectPath] || 0);
      if ((startingRoadmapRevisionPaths.has(projectPath) || pendingRoadmapRevisionPaths.has(projectPath)) && latestId <= baselineId) return;
      startingRoadmapRevisionPaths.delete(projectPath);
      pendingRoadmapRevisionPaths.delete(projectPath);
      delete roadmapRevisionPendingAfterIds[projectPath];
      roadmapRevisionResults[projectPath] = status === 'Completed' ? 'Completed' : 'Failed';
    }

    function buildSidebarRoadmapRevisionRequest(projectPath, draft) {
      const agentCli = getLoadedAgentCliPath();
      const targetId = 'roadmap-revision:' + projectPath;
      const userMessage = String(draft || '').trim() || (currentLanguage === 'zh'
        ? '请根据当前项目实际进度重新校准后续路线图，保留已经完成的事实，并让新的下一步反映当前最值得推进的目标。'
        : 'Recalibrate the remaining roadmap from the project\\'s current actual progress. Preserve completed facts and make the new next step reflect the most valuable current goal.');
      return {
        command: 'conversation.runRoadmapRevision',
        ...conversationActionEnvelope(),
        projectPath,
        userMessage,
        agentCli,
        model: getTargetModelValue(targetId, agentCli),
        supplementFiles: []
      };
    }

    function renderProjectNextActionCard(project) {
      const projectPath = String(project && project.path || '');
      const nextAction = String(project && (project.globalNextAction || project.recommendedNodeTitle) || '-');
      const starting = startingRoadmapRevisionPaths.has(projectPath);
      const running = pendingRoadmapRevisionPaths.has(projectPath)
        || String(latestRoadmapRevisionConversation(projectPath)?.status || '') === 'Running';
      const busy = starting || running;
      const expanded = expandedRoadmapRevisionProjectPath === projectPath && !busy;
      const result = roadmapRevisionResults[projectPath] || '';
      const statusText = busy
        ? (starting ? t('preparingRoadmapAdjustment') : t('adjustingRoadmap'))
        : (result === 'Completed' ? t('roadmapUpdated') : (result === 'Failed' ? t('roadmapAdjustmentFailed') : ''));
      return \`
        <section class="project-next-action-row\${busy ? ' is-running' : ''}" data-project-next-action-card="\${escapeHtml(projectPath)}" aria-label="\${escapeHtml(t('nextAction'))}">
          <div class="project-next-action-main">
            <span class="project-next-action-label">\${escapeHtml(t('nextAction'))}</span>
            <span class="project-next-action-copy" title="\${escapeHtml(nextAction)}">\${escapeHtml(nextAction)}</span>
            <button type="button" class="project-next-action-btn" data-adjust-roadmap-project-path="\${escapeHtml(projectPath)}" aria-expanded="\${expanded}" \${busy ? 'disabled' : ''}>\${escapeHtml(t('adjustRoadmap'))}</button>
          </div>
          \${statusText ? \`<div class="project-next-action-status" role="status">\${escapeHtml(statusText)}</div>\` : ''}
          \${expanded ? \`
            <div class="project-roadmap-revision-compose">
              <textarea class="project-roadmap-revision-input" data-roadmap-revision-input="\${escapeHtml(projectPath)}" aria-label="\${escapeHtml(t('roadmapRevisionPlaceholder'))}" placeholder="\${escapeHtml(t('roadmapRevisionPlaceholder'))}">\${escapeHtml(roadmapRevisionDrafts[projectPath] || '')}</textarea>
              <button type="button" class="project-next-action-btn is-confirm project-roadmap-revision-send" data-send-roadmap-revision-project-path="\${escapeHtml(projectPath)}">\${escapeHtml(t('sendRoadmapRevision'))}</button>
            </div>
          \` : ''}
        </section>
      \`;
    }

    function renderPortfolio(portfolio, selectedProjectPath, preserveComposerInput = true, updatedProjectPath = '') {
      const preservedComposerState = preserveComposerInput ? captureProjectConversationInputState() : null;
      const previouslyFocused = document.activeElement;
      hoveredConversationCard = null;
      focusedConversationCard = null;
      if (!portfolio || portfolio.length === 0) {
        portfolioList.innerHTML = renderOnboardingPanel();
        bindOnboardingActions(portfolioList);
        bindAgentReadinessActions(portfolioList);
        portfolioList.querySelectorAll('[data-first-run-check]').forEach(button => {
          button.addEventListener('click', () => requestDependencyCheck());
        });
        portfolioList.querySelectorAll('[data-first-run-opencode-install]').forEach(button => {
          button.addEventListener('click', () => {
            vscode.postMessage({ command: 'openDependencyAction', action: 'agent-install', cliPath: 'opencode' });
          });
        });
        portfolioList.querySelectorAll('[data-first-run-github]').forEach(button => {
          button.addEventListener('click', () => {
            vscode.postMessage({
              command: 'openDependencyAction',
              action: 'github-auth',
              cliPath: getEffectiveSettingCliPath()
            });
          });
        });
        restoreProjectConversationInputState(preservedComposerState);
        return;
      }

      const visibleProjects = portfolio.filter(shouldShowPortfolioProject);
      if (!visibleProjects.length) {
        portfolioList.innerHTML = '<div class="empty-portfolio">' + t('noPortfolioMatch') + '</div>';
        restoreProjectConversationInputState(preservedComposerState);
        return;
      }

      const renderPortfolioCardMarkup = project => {
        const isSelected = project.path === selectedProjectPath;
        const relativeTime = formatRelativeTime(project.recentActivityAt);
        const recommendation = project.recommendedNodeTitle || '';
        const isRefreshing = projectRefreshPaths.has(project.path);
        const isPinned = Boolean(project.pinnedAt);
        const deliverySignal = deliverySignalText(project.delivery) || project.deliverySignal || '';
        const securitySignal = securitySignalText(project.security) || project.securitySignal || '';
        const foundationSignal = project.foundation && Number(project.foundation.missingCount || 0) > 0 ? foundationSignalText(project.foundation) : '';
        const investment = getInvestment(project);
        const investmentRunCount = Number(investment.taskRunCount || 0) + Number(investment.soloConversationCount || 0);
        const investmentDuration = formatInvestmentDuration(investment.totalDurationMs);
        const investmentSignal = investmentRunCount > 0
          ? investmentRunCount + (currentLanguage === 'zh' ? ' 次' : ' runs') + (investmentDuration ? ' / ' + investmentDuration : '')
          : '';
        return \`
          <div class="portfolio-card \${isSelected ? 'is-selected' : ''}" data-select-project-path="\${escapeHtml(project.path)}">
            <div class="portfolio-card-head">
              <span class="portfolio-project-name">
                \${escapeHtml(project.name)}
                \${project.issues && project.issues.syncedAt
                  ? \`<span class="project-synced-tag" title="\${escapeHtml(project.issues.stale ? t('issueCached') : t('issueSynced'))} \${escapeHtml(formatRelativeTime(project.issues.syncedAt))}"><span class="codicon codicon-sync"></span>\${escapeHtml(t('issueSynced'))}</span>\`
                  : ''
                }
              </span>
              <span class="portfolio-card-controls">
                <button class="portfolio-refresh-btn \${isRefreshing ? 'is-refreshing' : ''}" type="button" title="\${escapeHtml(t('refreshProjectData'))}" aria-label="\${escapeHtml(t('refreshProjectData'))}" data-refresh-project-path="\${escapeHtml(project.path)}" \${isRefreshing ? 'disabled' : ''}><span class="codicon codicon-refresh"></span></button>
                <button class="portfolio-refresh-btn \${isPinned ? 'is-pinned' : ''}" type="button" title="\${escapeHtml(t(isPinned ? 'unpinProject' : 'pinProject'))}" aria-label="\${escapeHtml(t(isPinned ? 'unpinProject' : 'pinProject'))}" data-toggle-pin-project-path="\${escapeHtml(project.path)}"><span class="codicon codicon-pinned"></span></button>
                <span class="global-priority \${escapeHtml(project.globalPriority || 'P2')}">\${escapeHtml(project.globalPriority || 'P2')}</span>
              </span>
            </div>
            <div class="portfolio-global-row">
              <span class="global-chip">\${escapeHtml(t('globalType'))}: \${escapeHtml(projectTypeLabel(project.projectType))}</span>
              <span class="global-chip">\${escapeHtml(statusText(project.overallStatus))}</span>
              \${investmentSignal ? \`<span class="global-chip">\${escapeHtml(t('globalInvestment'))}: \${escapeHtml(investmentSignal)}</span>\` : ''}
              \${project.reusableSignals ? \`<span class="global-chip">\${escapeHtml(t('globalReusable'))}: \${escapeHtml(project.reusableSignals)}</span>\` : ''}
              \${project.issuePressure ? \`<span class="global-chip">\${escapeHtml(t('issues'))}: \${escapeHtml(project.issuePressure)}</span>\` : ''}
              \${deliverySignal ? \`<span class="global-chip">\${escapeHtml(deliverySignal)}</span>\` : ''}
              \${securitySignal ? \`<span class="global-chip">\${escapeHtml(securitySignal)}</span>\` : ''}
              \${foundationSignal ? \`<span class="global-chip">\${escapeHtml(foundationSignal)}</span>\` : ''}
            </div>
            \${renderProjectNextActionCard({ ...project, globalNextAction: project.globalNextAction || recommendation || '-' })}
            <div class="portfolio-card-meta">
              <span class="portfolio-updated">\${t('latestUpdate')}: \${relativeTime || '-'}</span>
              \${isSelected ? \`<span>\${t('selected')}</span>\` : ''}
            </div>
            <div class="portfolio-card-actions">
              <button class="portfolio-action-btn" data-open-project-path="\${escapeHtml(project.path)}">\${t('projectOpen')}</button>
              <button class="portfolio-action-btn" data-open-project-growth-path="\${escapeHtml(project.path)}">\${t('projectGrowth')}</button>
              \${!isSelected && project.recommendedNodeId ? \`<button class="portfolio-action-btn primary" data-continue-next-action-project-path="\${escapeHtml(project.path)}" data-continue-next-action-node-id="\${escapeHtml(project.recommendedNodeId)}">\${escapeHtml(Number(project.failedNodes || 0) > 0 ? t('projectReviewFailure') : t('projectContinue'))}</button>\` : ''}
            </div>
            \${isSelected ? renderProjectSourcePanel(project) + renderProjectDeliveryPanel(project) + renderProjectIssuePanel(project) + '<div class="portfolio-action-zone">' + renderProjectConversationComposer(project, currentNodes) + '</div>' : ''}
          </div>
        \`;
      };
      let portfolioBindingRoot = portfolioList;
      if (updatedProjectPath) {
        const currentCard = Array.from(portfolioList.querySelectorAll('[data-select-project-path]'))
          .find(card => card.getAttribute('data-select-project-path') === updatedProjectPath);
        const updatedProject = visibleProjects.find(project => project.path === updatedProjectPath);
        if (!updatedProject) {
          if (currentCard) currentCard.remove();
          restoreProjectConversationInputState(preservedComposerState);
          return;
        }
        const template = document.createElement('template');
        template.innerHTML = renderPortfolioCardMarkup(updatedProject).trim();
        const nextCard = template.content && template.content.firstElementChild;
        if (!nextCard) {
          renderPortfolio(portfolio, selectedProjectPath, preserveComposerInput);
          return;
        }
        if (currentCard) currentCard.replaceWith(nextCard);
        else {
          const projectIndex = visibleProjects.findIndex(project => project.path === updatedProjectPath);
          const nextExisting = visibleProjects.slice(projectIndex + 1)
            .map(project => Array.from(portfolioList.children).find(card => card.getAttribute && card.getAttribute('data-select-project-path') === project.path))
            .find(Boolean);
          portfolioList.insertBefore(nextCard, nextExisting || null);
        }
        portfolioBindingRoot = nextCard;
      } else {
        portfolioList.innerHTML = visibleProjects.map(renderPortfolioCardMarkup).join('');
      }

      const portfolioCardsToBind = portfolioBindingRoot.matches && portfolioBindingRoot.matches('[data-select-project-path]')
        ? [portfolioBindingRoot]
        : Array.from(portfolioBindingRoot.querySelectorAll('[data-select-project-path]'));
      portfolioCardsToBind.forEach(card => {
        card.addEventListener('click', (event) => {
          if (event.target.closest('button') || event.target.closest('input') || event.target.closest('textarea') || event.target.closest('[data-solo-select]') || event.target.closest('[data-sidebar-solo-history]') || event.target.closest('[data-issue-panel]') || event.target.closest('[data-delivery-action-panel]')) return;
          const projectPath = card.getAttribute('data-select-project-path') || '';
          if (projectPath === currentProjects.selectedProjectPath) return;
          selectProjectInSidebar(projectPath, true);
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-open-project-path]').forEach(button => {
        button.addEventListener('click', () => {
          vscode.postMessage({
            command: 'project.openRoadmap',
            projectPath: button.getAttribute('data-open-project-path')
          });
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-open-project-growth-path]').forEach(button => {
        button.addEventListener('click', () => {
          vscode.postMessage({
            command: 'project.openGrowth',
            projectPath: button.getAttribute('data-open-project-growth-path')
          });
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-continue-next-action-project-path]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          vscode.postMessage({
            command: 'project.continue',
            ...conversationActionEnvelope(),
            projectPath: button.getAttribute('data-continue-next-action-project-path'),
            nodeId: button.getAttribute('data-continue-next-action-node-id'),
            agentCli: getLoadedAgentCliPath()
          });
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-adjust-roadmap-project-path]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const projectPath = button.getAttribute('data-adjust-roadmap-project-path') || '';
          if (!projectPath || startingRoadmapRevisionPaths.has(projectPath) || pendingRoadmapRevisionPaths.has(projectPath)) return;
          expandedRoadmapRevisionProjectPath = expandedRoadmapRevisionProjectPath === projectPath ? '' : projectPath;
          roadmapRevisionResults[projectPath] = '';
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-roadmap-revision-input]').forEach(input => {
        const projectPath = input.getAttribute('data-roadmap-revision-input') || '';
        input.addEventListener('input', () => {
          roadmapRevisionDrafts[projectPath] = input.value || '';
        });
        input.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' || (!event.ctrlKey && !event.metaKey)) return;
          event.preventDefault();
          const card = input.closest('[data-project-next-action-card]');
          const sendButton = card ? card.querySelector('[data-send-roadmap-revision-project-path]') : null;
          if (sendButton) sendButton.click();
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-send-roadmap-revision-project-path]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const projectPath = button.getAttribute('data-send-roadmap-revision-project-path') || '';
          if (!projectPath || startingRoadmapRevisionPaths.has(projectPath) || pendingRoadmapRevisionPaths.has(projectPath)) return;
          const card = button.closest('[data-project-next-action-card]');
          const input = card ? card.querySelector('[data-roadmap-revision-input]') : null;
          const draft = input ? input.value : (roadmapRevisionDrafts[projectPath] || '');
          roadmapRevisionDrafts[projectPath] = draft;
          roadmapRevisionPendingAfterIds[projectPath] = Number(latestRoadmapRevisionConversation(projectPath)?.id || 0);
          startingRoadmapRevisionPaths.add(projectPath);
          roadmapRevisionResults[projectPath] = '';
          expandedRoadmapRevisionProjectPath = '';
          vscode.postMessage(buildSidebarRoadmapRevisionRequest(projectPath, draft));
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-source-panel]').forEach(bindProjectSourcePanel);
      portfolioBindingRoot.querySelectorAll('[data-refresh-project-path]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const projectPath = button.getAttribute('data-refresh-project-path') || '';
          if (!projectPath || projectRefreshPaths.has(projectPath)) return;
          projectRefreshPaths.add(projectPath);
          deliveryActionMessage = '';
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath, true, projectPath);
          vscode.postMessage({
            command: 'project.refreshExternalData',
            projectPath
          });
          requestSidebarProjectConversationSnapshot(projectPath, true);
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-toggle-delivery-panel]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          deliveryActionPanelExpanded = !deliveryActionPanelExpanded;
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-open-delivery-run]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const url = button.getAttribute('data-open-delivery-run') || '';
          if (!url) return;
          vscode.postMessage({ command: 'external.open', url });
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-open-security-audit]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const url = button.getAttribute('data-open-security-audit') || '';
          if (!url) return;
          vscode.postMessage({ command: 'external.open', url });
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-open-pr-url]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const url = button.getAttribute('data-open-pr-url') || '';
          if (!url) return;
          vscode.postMessage({ command: 'external.open', url });
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-refresh-delivery-project-path]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const projectPath = button.getAttribute('data-refresh-delivery-project-path') || '';
          if (!projectPath || projectRefreshPaths.has(projectPath)) return;
          projectRefreshPaths.add(projectPath);
          deliveryActionMessage = '';
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath, true, projectPath);
          vscode.postMessage({ command: 'project.refreshExternalData', projectPath });
          requestSidebarProjectConversationSnapshot(projectPath, true);
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-agent-fix-delivery-project-path]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const projectPath = button.getAttribute('data-agent-fix-delivery-project-path') || '';
          const project = (currentProjects.portfolio || []).find(item => item.path === projectPath);
          if (!projectPath || !project) return;
          const launchActionId = beginSidebarAgentAction(button, projectPath);
          if (!launchActionId) return;
          const targetId = projectSoloTargetId(projectPath);
          const agentCli = composerAgent(targetId);
          const model = getTargetModelValue(targetId, agentCli);
          projectConversationModes[projectPath] = 'solo';
          deliveryActionMessage = t('deliveryActionStarted');
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          SoloMapWebview.postAcknowledgedMessage(message => vscode.postMessage(message), {
            command: 'conversation.runSolo',
            ...conversationActionEnvelope(),
            launchActionId,
            projectPath,
            userMessage: buildDeliveryActionPrompt(project),
            agentCli,
            model,
            supplementFiles: []
          }, launchActionId);
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-agent-fix-security-project-path]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const projectPath = button.getAttribute('data-agent-fix-security-project-path') || '';
          const project = (currentProjects.portfolio || []).find(item => item.path === projectPath);
          if (!projectPath || !project) return;
          const launchActionId = beginSidebarAgentAction(button, projectPath);
          if (!launchActionId) return;
          const targetId = projectSoloTargetId(projectPath);
          const agentCli = composerAgent(targetId);
          const model = getTargetModelValue(targetId, agentCli);
          const remediation = securityActionRemediation(project.security);
          projectConversationModes[projectPath] = 'solo';
          SoloMapWebview.postAcknowledgedMessage(message => vscode.postMessage(message), {
            command: 'conversation.runSolo',
            ...conversationActionEnvelope(),
            launchActionId,
            projectPath,
            userMessage: buildSecurityActionPrompt(project),
            securityRemediationBatchId: String(remediation.batchId || ''),
            securityRemediationFingerprint: String(remediation.fingerprint || ''),
            securityRemediationRepo: String(project.security && project.security.repo || ''),
            securityRemediationAlertIds: (project.security && project.security.alerts || [])
              .filter(alert => ['high', 'critical'].includes(String(alert.severity || '').toLowerCase()) && String(alert.state || '').toLowerCase() === 'open')
              .map(alert => String(alert.alertId || '')).filter(Boolean),
            agentCli,
            model,
            supplementFiles: []
          }, launchActionId);
          deliveryActionMessage = t('deliveryActionStarted');
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-agent-review-pr]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const projectPath = button.getAttribute('data-project-path') || currentProjects.selectedProjectPath;
          const project = (currentProjects.portfolio || []).find(item => item.path === projectPath);
          const prNumber = Number(button.getAttribute('data-agent-review-pr') || 0);
          const pullRequest = (project && project.pullRequests && Array.isArray(project.pullRequests.items))
            ? project.pullRequests.items.find(item => Number(item.number || 0) === prNumber)
            : null;
          if (!projectPath || !project || !pullRequest) return;
          const launchActionId = beginSidebarAgentAction(button, projectPath);
          if (!launchActionId) return;
          const targetId = projectSoloTargetId(projectPath);
          const agentCli = composerAgent(targetId);
          const model = getTargetModelValue(targetId, agentCli);
          projectConversationModes[projectPath] = 'solo';
          deliveryActionMessage = t('pullRequestActionStarted');
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          SoloMapWebview.postAcknowledgedMessage(message => vscode.postMessage(message), {
            command: 'conversation.runSolo',
            ...conversationActionEnvelope(),
            launchActionId,
            projectPath,
            userMessage: buildPullRequestReviewPrompt(project, pullRequest),
            agentCli,
            model,
            supplementFiles: []
          }, launchActionId);
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-close-pr]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          vscode.postMessage({
            command: 'pullRequest.close',
            projectPath: button.getAttribute('data-project-path') || currentProjects.selectedProjectPath,
            pullRequestNumber: Number(button.getAttribute('data-close-pr') || 0)
          });
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-agent-fix-foundation-project-path]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const projectPath = button.getAttribute('data-agent-fix-foundation-project-path') || '';
          const project = (currentProjects.portfolio || []).find(item => item.path === projectPath);
          if (!projectPath || !project) return;
          const launchActionId = beginSidebarAgentAction(button, projectPath);
          if (!launchActionId) return;
          const targetId = projectSoloTargetId(projectPath);
          const agentCli = composerAgent(targetId);
          const model = getTargetModelValue(targetId, agentCli);
          projectConversationModes[projectPath] = 'solo';
          deliveryActionMessage = t('deliveryActionStarted');
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          SoloMapWebview.postAcknowledgedMessage(message => vscode.postMessage(message), {
            command: 'conversation.runSolo',
            ...conversationActionEnvelope(),
            launchActionId,
            projectPath,
            userMessage: buildFoundationActionPrompt(project),
            agentCli,
            model,
            supplementFiles: []
          }, launchActionId);
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-toggle-pin-project-path]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const projectPath = button.getAttribute('data-toggle-pin-project-path') || '';
          if (!projectPath) return;
          applyLocalPinnedState(projectPath);
          renderProjects(currentProjects.projects, currentProjects.selectedProjectPath);
          renderGlobalFocus(currentProjects.portfolio, currentProjects.selectedProjectPath);
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
          vscode.postMessage({
            command: 'project.togglePinned',
            projectPath
          });
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-open-issue-url]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const url = button.getAttribute('data-open-issue-url') || '';
          if (url) {
            vscode.postMessage({ command: 'external.open', url });
          }
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-toggle-issue-form]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const panel = button.closest('[data-issue-panel]');
          const quickInput = panel ? panel.querySelector('[data-quick-issue-input]') : null;
          const quickValue = quickInput ? quickInput.value.trim() : '';
          if (quickValue) {
            vscode.postMessage({
              command: 'issue.create',
              projectPath: button.getAttribute('data-project-path') || currentProjects.selectedProjectPath,
              title: quickValue,
              body: '',
              category: 'quick-note',
              priority: ''
            });
            quickIssueDraftTitle = '';
            if (quickInput) {
              quickInput.value = '';
            }
          } else {
            issueFormOpen = !issueFormOpen;
            issuePanelExpanded = true;
            issueActionMessage = '';
            renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
          }
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-quick-issue-input]').forEach(input => {
        input.addEventListener('input', () => {
          quickIssueDraftTitle = input.value;
        });
        input.addEventListener('click', (event) => event.stopPropagation());
        input.addEventListener('keydown', (event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            const value = input.value.trim();
            if (value) {
              vscode.postMessage({
                command: 'issue.create',
                projectPath: input.getAttribute('data-project-path') || currentProjects.selectedProjectPath,
                title: value,
                body: '',
                category: 'quick-note',
                priority: ''
              });
              quickIssueDraftTitle = '';
              input.value = '';
            }
          }
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-toggle-issue-panel]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          issuePanelExpanded = !issuePanelExpanded;
          if (!issuePanelExpanded) {
            expandedIssueNumber = 0;
            issueDetails = null;
            issueDetailsRequestId = '';
          }
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-cancel-issue-form]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          issueFormOpen = false;
          issueDraftTitle = '';
          issueDraftBody = '';
          issueDraftCategory = 'bug';
          issueDraftPriority = '';
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-issue-title]').forEach(input => {
        input.addEventListener('input', () => {
          issueDraftTitle = input.value;
        });
        input.addEventListener('click', (event) => event.stopPropagation());
      });
      portfolioBindingRoot.querySelectorAll('[data-issue-body]').forEach(input => {
        input.addEventListener('input', () => {
          issueDraftBody = input.value;
        });
        input.addEventListener('click', (event) => event.stopPropagation());
      });
      portfolioBindingRoot.querySelectorAll('[data-issue-category]').forEach(select => {
        bindSoloSelect(select, (value) => {
          issueDraftCategory = value || 'bug';
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-issue-priority]').forEach(select => {
        bindSoloSelect(select, (value) => {
          issueDraftPriority = value || '';
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-create-issue]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const form = button.closest('[data-issue-create-form]');
          const title = form ? form.querySelector('[data-issue-title]') : null;
          const body = form ? form.querySelector('[data-issue-body]') : null;
          const category = form ? form.querySelector('[data-issue-category]') : null;
          const priority = form ? form.querySelector('[data-issue-priority]') : null;
          if (!title || !title.value.trim()) return;
          issueDraftTitle = title.value.trim();
          issueDraftBody = body ? body.value.trim() : '';
          issueDraftCategory = getSoloSelectValue(category) || issueDraftCategory || 'bug';
          issueDraftPriority = getSoloSelectValue(priority) || issueDraftPriority || '';
          issueActionMessage = '';
          vscode.postMessage({
            command: 'issue.create',
            projectPath: button.getAttribute('data-project-path') || currentProjects.selectedProjectPath,
            title: issueDraftTitle,
            body: issueDraftBody,
            category: issueDraftCategory,
            priority: issueDraftPriority
          });
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-expand-issue-number]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const issueNumber = Number(button.getAttribute('data-expand-issue-number') || 0);
          if (!issueNumber) return;
          if (expandedIssueNumber === issueNumber && issueDetails) {
            expandedIssueNumber = 0;
            issueDetails = null;
            issueDetailsRequestId = '';
            renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
            return;
          }
          expandedIssueNumber = issueNumber;
          issueDetails = null;
          issueDetailsRequestId = 'issue-details:' + Date.now() + ':' + Math.random().toString(36).slice(2);
          renderPortfolio(currentProjects.portfolio, currentProjects.selectedProjectPath);
          vscode.postMessage({
            command: 'issue.getDetails',
            projectPath: button.getAttribute('data-project-path') || currentProjects.selectedProjectPath,
            issueNumber,
            requestId: issueDetailsRequestId
          });
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-close-issue]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          vscode.postMessage({
            command: 'issue.close',
            projectPath: button.getAttribute('data-project-path') || currentProjects.selectedProjectPath,
            issueNumber: Number(button.getAttribute('data-close-issue') || 0)
          });
        });
      });
      portfolioBindingRoot.querySelectorAll('[data-agent-fix-issue]').forEach(button => {
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const projectPath = button.getAttribute('data-project-path') || currentProjects.selectedProjectPath;
          const project = (currentProjects.portfolio || []).find(item => item.path === projectPath);
          const issueNumber = Number(button.getAttribute('data-agent-fix-issue') || 0);
          if (!projectPath || !project || !issueNumber || !issueDetails || issueDetails.error) return;
          const launchActionId = beginSidebarAgentAction(button, projectPath);
          if (!launchActionId) return;
          const targetId = projectSoloTargetId(projectPath);
          const agentCli = composerAgent(targetId);
          const model = getTargetModelValue(targetId, agentCli);
          projectConversationModes[projectPath] = 'solo';
          issueActionMessage = t('issueAgentStarted');
          renderPortfolioFromAsyncUpdate(currentProjects.portfolio, currentProjects.selectedProjectPath);
          SoloMapWebview.postAcknowledgedMessage(message => vscode.postMessage(message), {
            command: 'conversation.runSolo',
            ...conversationActionEnvelope(),
            launchActionId,
            projectPath,
            userMessage: buildIssueActionPrompt(project, issueDetails),
            agentCli,
            model,
            supplementFiles: []
          }, launchActionId);
        });
      });
      bindProjectContinueComposer(portfolioBindingRoot);
      updateSidebarAgentActionButtons();
      if (preserveComposerInput) restoreProjectConversationInputState(preservedComposerState);
      if (updatedProjectPath && previouslyFocused && previouslyFocused.isConnected && previouslyFocused !== document.activeElement) {
        previouslyFocused.focus();
      }
    }

    function selectProjectInSidebar(projectPath, preservePortfolioFilter = false) {
      if (!projectPath) return;
      pendingProjectSelectionPath = projectPath;
      pendingProjectSelectionInteractionId = 'sidebar-project-' + projectSelectionClientId + '-' + (++projectSelectionRequestSequence);
      activateProjectInSidebar(projectPath, preservePortfolioFilter);
      vscode.postMessage({ command: 'project.select', projectPath, interactionId: pendingProjectSelectionInteractionId });
    }

    function activateProjectInSidebar(projectPath, preservePortfolioFilter = false) {
      if (!projectPath) return;
      const previousProjectPath = currentProjects.selectedProjectPath;
      pendingAsyncPortfolioRender = null;
      projectComposerComposing = false;
      if (projectPath !== activeProjectPath) {
        resetProjectScopedState(projectPath, true);
      }
      currentProjects.selectedProjectPath = projectPath;
      sidebarSoloConversations = sidebarSoloConversationsByProject[projectPath] || [];
      setSoloSelectValue(projectSelect, projectPath);
      updateScheduledTasksTarget();
      if (!preservePortfolioFilter) {
        activePortfolioFilter = 'all';
      }
      renderPortfolioFilters();
      renderGlobalFocus(currentProjects.portfolio, projectPath);
      renderPortfolio(currentProjects.portfolio, projectPath);
      if (previousProjectPath !== projectPath) loadSidebarUiState(projectPath);
      setTimeout(() => {
        const selectedCard = portfolioList && portfolioList.querySelector ? portfolioList.querySelector('.portfolio-card.is-selected') : null;
        if (selectedCard && typeof selectedCard.scrollIntoView === 'function') {
          selectedCard.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }, 0);
    }

    function renderSidebar(nodes) {
      if (!tasksList || !progressBar || !progressText) {
        return;
      }
      tasksList.innerHTML = '';

      if (!nodes || nodes.length === 0) {
        const emptyState = document.createElement('div');
        emptyState.style.color = 'var(--text-muted)';
        emptyState.style.fontSize = '11px';
        emptyState.style.textAlign = 'center';
        emptyState.style.padding = '20px 0';
        emptyState.textContent = t('empty');
        tasksList.appendChild(emptyState);

        progressBar.style.width = '0%';
        progressText.textContent = '0 / 0 ' + t('tasks');
        return;
      }

      // Calculate progress metrics
      const total = nodes.length;
      const completed = nodes.filter(n => n.status === 'Completed').length;
      const percent = Math.round((completed / total) * 100);

      progressBar.style.width = percent + '%';
      progressText.textContent = completed + ' / ' + total + ' ' + t('tasks') + ' (' + percent + '%)';

      nodes.forEach(node => {
        const card = document.createElement('div');
        card.className = 'node-card status-' + statusClass(node.status);
        card.addEventListener('click', (e) => {
          // Prevent triggers clicking the run button itself
          if (e.target.closest('button')) return;
          // Open full visual editor on clicking the card
          vscode.postMessage({ command: 'showFullRoadmap' });
        });

        // Small run button if applicable
        const actionHtml = (node.status === 'Pending' || node.status === 'Failed' || node.status === 'In Progress')
          ? '<button class="btn-run-small" data-run-node-id="' + node.id + '"><span class="codicon codicon-comment-discussion"></span>' + t('run') + '</button>'
          : '';

        const cleanStage = node.stage.replace(/[^a-zA-Z0-9]/g, '-');

        card.innerHTML = \`
          <div class="node-meta">
            <span class="node-title">\${node.title}</span>
            <span class="node-badge stage-\${cleanStage}">\${node.stage}</span>
          </div>
          <div class="node-action-bar">
            <span class="status-lbl \${statusClass(node.status)}">\${statusText(node.status)}</span>
            \${actionHtml}
          </div>
        \`;

        const runButton = card.querySelector('[data-run-node-id]');
        if (runButton) {
          runButton.addEventListener('click', () => {
            runNodeAgent(currentProjects.selectedProjectPath, node.id, '', node.agentCli || '', '', []);
          });
        }

        tasksList.appendChild(card);
      });
    }

    function bindOnboardingActions(container) {
      SoloMapWebview.bindOnboardingActions(container, message => vscode.postMessage(message));
    }

    function runNodeAgent(projectPath, nodeId, userMessage, agentCli, model, supplementFiles, draftTargetId) {
      const launchActionId = 'launch-' + Date.now() + '-' + Math.random().toString(36).slice(2);
      const targetId = draftTargetId || nodeId || getProjectContinueDraftKey(projectPath);
      const submittedFiles = supplementFiles || [];
      pendingConversationDraftClears.set(launchActionId, {
        mode: 'continue', projectPath, targetId, draft: userMessage || '', files: [...submittedFiles]
      });
      SoloMapWebview.postAcknowledgedMessage(message => vscode.postMessage(message), {
        command: 'conversation.runStep',
        ...conversationActionEnvelope(),
        launchActionId,
        projectPath: projectPath,
        nodeId: nodeId,
        userMessage: userMessage || '',
        agentCli: agentCli || '',
        model: model || '',
        supplementFiles: submittedFiles
      }, launchActionId);
    }
    vscode.postMessage({ command: 'automationSoundReady', pageId: automationSoundPageId });
  </script>
</body>
</html>`;
  
}
