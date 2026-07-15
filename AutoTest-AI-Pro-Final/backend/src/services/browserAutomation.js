const { chromium, firefox, webkit } = require('playwright');
const fs = require('fs');
const path = require('path');

class BrowserAutomation {
    constructor() {
        this.browser = null;
        this.page = null;
    }
    
    async init(browserType = 'chromium') {
        const browsers = { chromium, firefox, webkit };
        this.browser = await browsers[browserType].launch({
            headless: false,
            slowMo: 100
        });
        this.page = await this.browser.newPage();
        return this.page;
    }
    
    async navigate(url) {
        await this.page.goto(url, { waitUntil: 'networkidle' });
        return this.page.url();
    }
    
    async click(selector) {
        await this.page.waitForSelector(selector);
        await this.page.click(selector);
    }
    
    async type(selector, text) {
        await this.page.waitForSelector(selector);
        await this.page.fill(selector, text);
    }
    
    async getText(selector) {
        await this.page.waitForSelector(selector);
        return this.page.textContent(selector);
    }
    
    async takeScreenshot(name) {
        const screenshotPath = path.join('reports/screenshots', `${name}-${Date.now()}.png`);
        await this.page.screenshot({ path: screenshotPath, fullPage: true });
        return screenshotPath;
    }
    
    async executeTest(steps) {
        const results = [];
        const startTime = Date.now();
        
        for (const step of steps) {
            try {
                switch (step.action) {
                    case 'navigate':
                        await this.navigate(step.url);
                        results.push({ step: step.step, status: 'passed' });
                        break;
                    case 'click':
                        await this.click(step.selector);
                        results.push({ step: step.step, status: 'passed' });
                        break;
                    case 'type':
                        await this.type(step.selector, step.value);
                        results.push({ step: step.step, status: 'passed' });
                        break;
                    case 'verify':
                        const text = await this.getText(step.selector);
                        const passed = text.includes(step.expected);
                        results.push({ step: step.step, status: passed ? 'passed' : 'failed' });
                        if (!passed) throw new Error(`Verification failed`);
                        break;
                }
            } catch (error) {
                await this.takeScreenshot(`error-step-${step.step}`);
                results.push({ step: step.step, status: 'failed', error: error.message });
                throw error;
            }
        }
        
        const duration = Date.now() - startTime;
        return { results, duration, passed: results.every(r => r.status === 'passed') };
    }
    
    async close() {
        if (this.browser) await this.browser.close();
    }
}

module.exports = BrowserAutomation;