# SlopSentry

SlopSentry is a powerful Chrome extension designed to detect and highlight AI-generated content ("AI Slop") on Dev.to, Hashnode, and Medium. It helps you reclaim your reading experience by providing real-time visual indicators of content authenticity.

<img src="https://i.ibb.co/Y4Q6dM67/Screenshot-at-Mar-15-19-49-17.png" alt="Screenshot at Mar 15 19 49 17" border="0">
<img src="https://i.ibb.co/8DS1Fp0G/Screenshot-at-Mar-15-19-49-07.png" alt="Screenshot at Mar 15 19 49 07" border="0">
<img src="https://i.ibb.co/vx0Y1sm3/Screenshot-at-Mar-15-19-26-17.png" alt="Screenshot at Mar 15 19 26 17" border="0">
<img src="https://i.ibb.co/MrCDc5T/Screenshot-at-Mar-15-19-24-34.png" alt="Screenshot at Mar 15 19 24 34" border="0">

## Features

- **Real-time Detection**: Automatically scans articles and comments as you scroll using a `MutationObserver`.
- **Multi-Platform Support**: Custom selectors for Dev.to, Hashnode, and Medium.
- **Sticky Badge**: The detection score follows you as you read long articles.
- **Detailed Insights**: Click on any badge to see the specific reasoning behind the AI score.
- **BYOK (Bring Your Own Key)**: Support for OpenAI, Claude (Anthropic), OpenRouter, AIsa.one, and Ollama.
- **Visual Indicators**:
  - 🟢 **Green (< 20%)**: Likely human-written.
  - 🟡 **Yellow (20-50%)**: Potential AI assistance or "slop" patterns.
  - 🔴 **Red (> 50%)**: High probability of AI generation.
- **Privacy First**: No user data is stored or transmitted. All API calls are made directly from your browser to the provider.
- **Developer Friendly**: Built with modern web technologies and fully open-source.

## Tech Stack

- **Framework**: React 19
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Build Tool**: Vite
- **Animations**: Motion (Framer Motion)
- **Icons**: Lucide React
- **Extension API**: Manifest V3

## Architecture

```mermaid
graph TD
    A[Content Script] -->|MutationObserver| B[DOM Detection]
    B -->|Post Found| C[Extract Text]
    C -->|Message| D[Background Service Worker]
    D -->|API Request| E[AI Provider - OpenAI/Claude/etc.]
    E -->|JSON Response| D
    D -->|Detection Result| A
    A -->|Inject CSS| F[Visual Feedback - Borders/Badges]
    G[Popup UI] -->|chrome.storage| H[Settings]
    H -->|Sync| D
    H -->|Sync| A
```

## Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/harishkotra/slopsentry.git
   cd slopsentry
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Build the extension**:
   ```bash
   npm run build
   ```

4. **Load in Chrome**:
   - Open `chrome://extensions/`
   - Enable **Developer mode** (top right).
   - Click **Load unpacked** and select the `dist` folder.

## Contributing

We welcome contributions! Here are some ideas for new features:

- **Batch Analysis**: Analyze all visible posts at once with a single button click.
- **History Log**: Keep a local history of analyzed posts and their scores.
- **Custom Thresholds**: Allow users to set their own percentage ranges for color indicators.
- **Support for more platforms**: Add support for Facebook, Reddit, or Threads.
- **Local LLM Support**: Integrate with Ollama or local WebLLM for offline detection.

### How to contribute:
1. Fork the project.
2. Create your feature branch (`git checkout -b feature/AmazingFeature`).
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.
