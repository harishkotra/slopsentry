console.log('SlopSentry: Content script loaded');

// Constants
const PLATFORM_SELECTORS = {
  devto: {
    post: '.crayons-story, article.crayons-article, .comment.single-comment-node',
    text: '.crayons-story__description, .crayons-story__title, #article-body, .comment__body',
    container: '.crayons-story, article.crayons-article, .comment.single-comment-node',
  },
  hashnode: {
    post: 'div[data-testid="post-card"], .feed-post-card',
    text: 'p[data-testid="post-card-excerpt"], h2[data-testid="post-card-title"], .post-card-excerpt',
    container: 'div[data-testid="post-card"], .feed-post-card',
  },
  medium: {
    post: 'article',
    text: 'p, h2, h3, .section-content',
    container: 'article',
  }
};

// Types
type Provider = 'openai' | 'claude' | 'openrouter' | 'aisa' | 'ollama';

interface Settings {
  provider: Provider;
  apiKey: string;
  model: string;
  enabled: boolean;
  refreshOnSave: boolean;
}

const DEFAULT_SETTINGS: Settings = {
  provider: 'ollama',
  apiKey: '',
  model: 'gemma3:4b',
  enabled: true,
  refreshOnSave: true,
};

let settings: Settings = DEFAULT_SETTINGS;

// Load settings
console.log('SlopSentry: Requesting settings from storage...');
let settingsLoaded = false;

chrome.storage.sync.get(['settings'], (result) => {
  if (settingsLoaded) return;
  settingsLoaded = true;
  console.log('SlopSentry: Settings loaded from storage', result.settings);
  if (result.settings && typeof result.settings === 'object') {
    settings = { ...DEFAULT_SETTINGS, ...result.settings };
  } else {
    console.log('SlopSentry: Using default settings (no storage data)');
  }
  
  if (settings.enabled) {
    console.log('SlopSentry: Extension enabled, initializing...');
    init();
  } else {
    console.log('SlopSentry: Extension disabled in settings');
  }
});

// Fallback if storage is slow or fails
setTimeout(() => {
  if (!settingsLoaded) {
    console.log('SlopSentry: Storage timeout, using default settings');
    settingsLoaded = true;
    if (settings.enabled) {
      init();
    }
  }
}, 1000);

function init() {
  const platform = getPlatform();
  console.log('SlopSentry: Platform detected:', platform);
  if (!platform) {
    console.log('SlopSentry: No supported platform detected for host:', window.location.hostname);
    return;
  }

  const selectors = PLATFORM_SELECTORS[platform as keyof typeof PLATFORM_SELECTORS];
  console.log('SlopSentry: Using selectors:', selectors);
  
  // Initial scan
  console.log('SlopSentry: Running initial scan...');
  scanPosts(selectors);

  // Fallback: periodic scan every 3 seconds
  setInterval(() => {
    scanPosts(selectors);
  }, 3000);

  // Observe for new posts with debouncing
  let scanTimeout: any;
  const observer = new MutationObserver((mutations) => {
    const addedNodes = mutations.some(m => m.addedNodes.length > 0);
    if (addedNodes) {
      clearTimeout(scanTimeout);
      scanTimeout = setTimeout(() => {
        // console.log('SlopSentry: Scanning for new content...');
        scanPosts(selectors);
      }, 500);
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
}

function getPlatform() {
  const host = window.location.hostname;
  if (host.includes('dev.to')) return 'devto';
  if (host.includes('hashnode.com') || host.includes('hashnode.dev')) return 'hashnode';
  if (host.includes('medium.com')) return 'medium';
  return null;
}

function scanPosts(selectors: any) {
  const posts = document.querySelectorAll(selectors.post);
  
  if (posts.length === 0) {
    // Only log occasionally to avoid console spam
    if (Math.random() < 0.05) {
      console.log('SlopSentry: No posts found with selector:', selectors.post);
    }
    return;
  }

  let foundCount = 0;
  let skippedCount = 0;
  let noTextCount = 0;

  posts.forEach((post) => {
    const element = post as HTMLElement;
    
    // Skip if already marked
    if (element.hasAttribute('data-slop-checked')) {
      skippedCount++;
      return;
    }

    // Skip if this is a nested element that shouldn't be a post container
    if (element.parentElement?.closest('[data-slop-container]')) {
      skippedCount++;
      return;
    }
    
    // Find text element
    let textElement = element.querySelector(selectors.text) as HTMLElement;
    
    // Fallback 1: Any span with break-words (very common for LinkedIn post text)
    if (!textElement) {
      textElement = element.querySelector('.break-words') as HTMLElement;
    }

    // Fallback 2: Look for the largest text block inside the element
    if (!textElement) {
      const allSpans = Array.from(element.querySelectorAll('span'));
      let longestSpan: HTMLElement | null = null;
      let maxLen = 0;
      
      allSpans.forEach(span => {
        // Skip spans that are likely just metadata or buttons
        if (span.closest('button, a, .update-components-actor, .feed-shared-actor')) return;
        
        const len = span.textContent?.trim().length || 0;
        if (len > maxLen) {
          maxLen = len;
          longestSpan = span as HTMLElement;
        }
      });
      
      if (maxLen > 40) {
        textElement = longestSpan;
      }
    }

    if (!textElement) {
      noTextCount++;
      // Mark as checked even if no text found to avoid re-scanning
      element.setAttribute('data-slop-checked', 'true');
      return;
    }

    element.setAttribute('data-slop-container', 'true');
    element.setAttribute('data-slop-checked', 'true');
    processPost(element, textElement, selectors);
    foundCount++;
  });

  if (foundCount > 0) {
    console.log(`SlopSentry: Found ${posts.length} potential posts, processing ${foundCount} new ones. (Skipped: ${skippedCount}, No Text: ${noTextCount})`);
  } else if (posts.length > 0 && skippedCount < posts.length && Math.random() < 0.1) {
    console.log(`SlopSentry Debug: Found ${posts.length} potential posts, but none had detectable text. (No Text: ${noTextCount})`);
  }
}

async function processPost(post: HTMLElement, textElement: HTMLElement, selectors: any) {
  // Skip if inside navigation or clearly not a post
  if (post.closest('nav, #global-nav, .global-nav, #header, header')) return;

  // Prevent duplicate processing if already has an indicator or badge
  if (post.querySelector('.slop-sentry-indicator, .slop-sentry-badge')) return;

  const text = textElement.textContent?.trim();
  if (!text || text.length < 50) {
    return;
  }

  console.log(`SlopSentry: Analyzing post text (${text.length} chars): "${text.substring(0, 50)}..."`);

  // Add loading indicator
  const indicator = document.createElement('div');
  indicator.className = 'slop-sentry-indicator';
  indicator.textContent = '🔍 Checking for AI slop...';
  indicator.style.cssText = `
    font-size: 12px;
    padding: 8px;
    margin: 8px;
    background-color: #f3f4f6;
    border-radius: 6px;
    border: 1px solid #e5e7eb;
    color: #374151;
    font-weight: 500;
    display: inline-block;
    z-index: 1000;
    position: relative;
  `;
  
  // Insert at the top of the post or before text
  if (textElement) {
    textElement.parentNode?.insertBefore(indicator, textElement);
  } else {
    post.prepend(indicator);
  }

  console.log('SlopSentry: Sending request to background script');
  chrome.runtime.sendMessage({ type: 'DETECT_AI', text, settings }, (response) => {
    console.log('SlopSentry: Received response from background:', response);
    indicator.remove();
    
    if (!response) {
      console.error('SlopSentry: No response from background script');
      return;
    }

    if (response.error) {
      console.error('SlopSentry API Error:', response.error);
      // Show error briefly on the post
      const errorMsg = document.createElement('div');
      errorMsg.textContent = `⚠️ Error: ${response.error}`;
      errorMsg.style.cssText = 'color: #ef4444; font-size: 11px; padding: 4px;';
      post.prepend(errorMsg);
      setTimeout(() => errorMsg.remove(), 5000);
      return;
    }

    applyVisuals(post, response.percentage, response.reason);
  });
}

function applyVisuals(post: HTMLElement, percentage: number, reason?: string) {
  let color = '#22c55e'; // Green
  if (percentage > 50) {
    color = '#ef4444'; // Red
  } else if (percentage >= 20) {
    color = '#eab308'; // Yellow
  }

  post.style.border = `2px solid ${color}`;
  post.style.borderRadius = '8px';
  post.style.transition = 'border 0.3s ease';
  post.style.position = 'relative';

  const badge = document.createElement('div');
  badge.className = 'slop-sentry-badge';
  badge.style.backgroundColor = color;
  badge.style.color = 'white';
  badge.style.padding = '6px 12px';
  badge.style.borderRadius = '6px';
  badge.style.fontSize = '14px';
  badge.style.fontWeight = '800';
  badge.style.position = 'sticky';
  badge.style.top = '10px';
  badge.style.float = 'right';
  badge.style.marginRight = '10px';
  badge.style.marginTop = '10px';
  badge.style.zIndex = '1000';
  badge.style.display = 'inline-flex';
  badge.style.alignItems = 'center';
  badge.style.gap = '4px';
  badge.textContent = `AI: ${percentage}%`;
  
  if (reason) {
    const infoIcon = document.createElement('span');
    infoIcon.textContent = 'ⓘ';
    infoIcon.style.fontSize = '12px';
    infoIcon.style.opacity = '0.8';
    badge.appendChild(infoIcon);
    
    badge.onclick = (e) => {
      e.stopPropagation();
      showReasonModal(percentage, reason, color);
    };
  }

  // Ensure post is relative for badge positioning
  if (window.getComputedStyle(post).position === 'static') {
    post.style.position = 'relative';
  }

  // Insert at the very beginning of the post container
  post.prepend(badge);
}

function showReasonModal(percentage: number, reason: string, color: string) {
  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 99999;
    backdrop-filter: blur(4px);
    animation: slop-fade-in 0.2s ease-out;
  `;

  const modal = document.createElement('div');
  modal.style.cssText = `
    background: white;
    color: #1f2937;
    padding: 24px;
    border-radius: 16px;
    max-width: 400px;
    width: 90%;
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
    position: relative;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  `;

  modal.innerHTML = `
    <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 16px;">
      <div style="background: ${color}; color: white; padding: 4px 12px; border-radius: 999px; font-weight: 800; font-size: 18px;">
        ${percentage}% AI
      </div>
      <h3 style="margin: 0; font-size: 18px; font-weight: 700;">Analysis Result</h3>
    </div>
    <p style="font-size: 15px; line-height: 1.6; color: #4b5563; margin-bottom: 24px;">
      ${reason}
    </p>
    <button id="slop-close-modal" style="
      width: 100%;
      padding: 10px;
      background: #f3f4f6;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      color: #374151;
      cursor: pointer;
      transition: background 0.2s;
    ">Close</button>
  `;

  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  overlay.onclick = (e) => { if (e.target === overlay) close(); };
  modal.querySelector('#slop-close-modal')?.addEventListener('click', close);
}
