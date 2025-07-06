// Advanced bot detection and logging system
class BotDetector {
    constructor() {
        this.botIndicators = [];
        this.humanIndicators = [];
        this.logEndpoint = '/log-activity';
    }

    // Detect bot characteristics
    detectBot() {
        const userAgent = navigator.userAgent.toLowerCase();
        const isBot = this.checkUserAgent(userAgent) ||
                     this.checkWebDriver() ||
                     this.checkAutomation() ||
                     this.checkBrowserFeatures();
        
        this.logActivity('bot_detection', { isBot, userAgent });
        return isBot;
    }

    checkUserAgent(ua) {
        const botKeywords = [
            'bot', 'crawler', 'spider', 'scraper', 'automated',
            'googlebot', 'bingbot', 'slurp', 'duckduckbot',
            'facebookexternalhit', 'twitterbot', 'linkedinbot',
            'whatsapp', 'telegram', 'curl', 'wget', 'python',
            'scrapy', 'selenium', 'phantomjs', 'headless'
        ];
        
        return botKeywords.some(keyword => ua.includes(keyword));
    }

    checkWebDriver() {
        return navigator.webdriver === true ||
               window.navigator.webdriver === true ||
               window.callPhantom !== undefined ||
               window._phantom !== undefined;
    }

    checkAutomation() {
        // Check for automation indicators
        return window.chrome && window.chrome.runtime && window.chrome.runtime.onConnect ||
               window.Buffer !== undefined ||
               window.emit !== undefined ||
               window.spawn !== undefined;
    }

    checkBrowserFeatures() {
        // Headless browsers often lack certain features
        const missingFeatures = [
            !window.outerHeight,
            !window.outerWidth,
            navigator.plugins.length === 0,
            navigator.languages.length === 0
        ];
        
        return missingFeatures.filter(Boolean).length >= 2;
    }

    // Log suspicious activity
    logActivity(type, data) {
        const logData = {
            timestamp: new Date().toISOString(),
            type: type,
            data: data,
            url: window.location.href,
            referrer: document.referrer,
            userAgent: navigator.userAgent,
            ip: null, // Will be filled by server
            fingerprint: this.generateFingerprint()
        };

        // Store locally for now (in real implementation, send to server)
        const logs = JSON.parse(localStorage.getItem('honeypot_logs') || '[]');
        logs.push(logData);
        localStorage.setItem('honeypot_logs', JSON.stringify(logs));
        
        console.log('Honeypot Activity:', logData);
    }

    generateFingerprint() {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        ctx.textBaseline = 'top';
        ctx.font = '14px Arial';
        ctx.fillText('Honeypot fingerprint', 2, 2);
        
        return {
            canvas: canvas.toDataURL(),
            screen: `${screen.width}x${screen.height}`,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            language: navigator.language,
            platform: navigator.platform,
            cookieEnabled: navigator.cookieEnabled,
            doNotTrack: navigator.doNotTrack
        };
    }

    // Set up honeypot traps
    setupTraps() {
        // Monitor for clicks on hidden elements
        document.querySelectorAll('.hidden-link a').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.logActivity('honeypot_click', { 
                    url: link.href, 
                    text: link.textContent 
                });
                
                // Redirect to honeypot page
                window.location.href = '/honeypot-triggered';
            });
        });

        // Monitor form submissions
        document.querySelectorAll('form').forEach(form => {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const formData = new FormData(form);
                this.logActivity('honeypot_form', { 
                    action: form.action,
                    data: Object.fromEntries(formData)
                });
            });
        });

        // Monitor for rapid navigation (bot behavior)
        let pageLoadTime = Date.now();
        window.addEventListener('beforeunload', () => {
            const timeOnPage = Date.now() - pageLoadTime;
            if (timeOnPage < 1000) { // Less than 1 second
                this.logActivity('rapid_navigation', { timeOnPage });
            }
        });
    }

    // Initialize the detector
    init() {
        this.setupTraps();
        
        if (this.detectBot()) {
            document.body.classList.add('bot-detected');
            this.logActivity('bot_access', { allowed: true });
        } else {
            // Human detected - show warning and redirect
            this.logActivity('human_access', { blocked: true });
            this.blockHuman();
        }
    }

    blockHuman() {
        setTimeout(() => {
            document.body.innerHTML = `
                <div style="color: #ff0000; text-align: center; margin-top: 100px; font-family: monospace;">
                    <h1>🚫 ACCESS DENIED 🚫</h1>
                    <p>Human presence detected.</p>
                    <p>This area is restricted to automated systems only.</p>
                    <p>Redirecting in 3 seconds...</p>
                </div>
            `;
            
            setTimeout(() => {
                window.location.href = 'https://www.google.com/search?q=robots+only+area';
            }, 3000);
        }, 2000);
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    const detector = new BotDetector();
    detector.init();
});