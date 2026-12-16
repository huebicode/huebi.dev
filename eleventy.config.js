import { parseHTML } from 'linkedom';
import { renderSigs } from './lib/sigs.js';
import { highlightSyntax } from './lib/highlight.js';

export const config = {
    dir: { input: 'src' },
    htmlTemplateEngine: 'njk',
};

export default function (eleventyConfig) {
    for (const path of ['assets', 'favicon.svg', 'robots.txt', 'script.js', 'style.css']) {
        eleventyConfig.addPassthroughCopy(`src/${path}`);
    }

    eleventyConfig.addGlobalData('layout', 'base.njk');
    eleventyConfig.addGlobalData('permalink', () => data => `${data.page.filePathStem}.${data.page.outputFileExtension}`);

    eleventyConfig.addBundle('css');

    eleventyConfig.addTransform('prerender', function (content) {
        if (!this.page.outputPath?.endsWith('.html') || !content.includes('<pre')) return content;
        const { document } = parseHTML(content);
        renderSigs(document);
        highlightSyntax(document);
        return document.toString();
    });
}
