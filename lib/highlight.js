// ----------------------------------------------------------------------------
// This code is released into the public domain.
// Alexander Hübert, 22nd of March 2025
// ----------------------------------------------------------------------------
//

export function highlightSyntax(document) {
    const codeBlocks = document.querySelectorAll('pre code');

    if (!codeBlocks.length) return;

    // search patterns ---------------------------------------------------------
    const _keywords = [
        'function', 'func', 'fn', 'def',
        'class', 'constructor', 'extends', 'super',
        'const', 'let', 'var',
        'if', 'else', 'for', 'while',
        'int', 'float', 'string',
        'import', 'export', 'from', 'in',
        'undefined'
    ].join('|');
    const keywords = new RegExp(`\\b(?:${_keywords})\\b`);

    const numbers = /\d+(?:\.\d+)?/;
    const functions = /\b[\w-]+\s*(?=\()/;
    const xmlTags = /(?<=&lt;\/?)\w+/;
    const comments = /(?:\/\/|#).*?(?=\n|$)/;
    const blockComments = /\/\*[\s\S]*?\*\//;
    const regx = /\/.+\//;
    const strings = /'.*?'|".*?"|`.*?`|true|false|return|this|new|async|await/;

    const templVars = /\${.*?}/;

    const combinedPattern = new RegExp(
        `(${keywords.source})|` +
        `(${numbers.source})|` +
        `(${functions.source})|` +
        `(${xmlTags.source})|` +
        `(${comments.source})|` +
        `(${blockComments.source})|` +
        `(${regx.source})|` +
        `(${strings.source})|` +
        `(${templVars.source})`, 'gi'
    );

    // matching and applying styles and colors ---------------------------------
    codeBlocks.forEach((codeBlock) => {
        const preElement = codeBlock.parentElement;

        if (preElement.tagName === 'PRE') preElement.classList.add('code');

        let content = codeBlock.innerHTML;

        content = content.replace(combinedPattern, (match, keywords, numbers, functions, xmlTags, comments, blockComments, regx, strings, templVarsMatch) => {
            if (keywords) return `<span class="blue">${keywords}</span>`;
            if (numbers) return `<span class="green">${numbers}</span>`;
            if (functions) return `<span class="blue">${functions}</span>`;
            if (xmlTags) return `<span class="blue">${xmlTags}</span>`;
            if (comments) return `<span class="grey">${comments}</span>`;
            if (blockComments) return `<span class="grey">${blockComments}</span>`;
            if (regx) return `<span class="grey">${regx}</span>`;
            if (strings) return `<span class="pink">${strings}</span>`;
            if (templVarsMatch) return `\${<span class="blue">${templVarsMatch.slice(2, -1)}</span>}`;
            return match;
        });

        codeBlock.innerHTML = content;
    });
}
