import { chipText } from './colors.js';

let palette = new Map();
const tint = color => {
    if (color === '-' || color === '...') return 'dim';
    const name = `c-${color.toLowerCase().replace('#', '')}`;
    if (!palette.has(name)) palette.set(name, `.${name}{--c:${color};--chip-fg:${chipText(color)}}`);
    return name;
};
const fill = (color, ...extra) => `class="${[tint(color), ...extra].join(' ')}"`;
const hex = b => b.toString(16).padStart(2, '0');
const chr = b => b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '.';
const esc = s => s.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
const format = text => text.trim().replace(/`([^`]+)`/g, '<code>$1</code>');

function typeSize(text) {
    const m = text.match(/^(?<count>\d+)\*(?:char|u?int(?<bits>8|16|32|64)|float(?<fbits>32|64))$/);
    return m && m.groups.count * (m.groups.bits ?? m.groups.fbits ?? 8) / 8;
}

function renderInfo(el) {
    const groups = el.innerHTML.trim().split(/\n\s*\n/);
    const html = groups.map(group => {
        const rows = group.split('\n').filter(line => line.trim()).map(line => `<p>${format(line)}</p>`);
        return `<div>${rows.join('')}</div>`;
    });
    el.replaceWith(Object.assign(el.ownerDocument.createElement('div'), {
        className: 'info',
        innerHTML: html.join(''),
    }));
}

function renderLegend(el) {
    const [head, ...lines] = el.innerHTML.split('\n').filter(line => line.trim());
    const titles = head.split('|').slice(1).map(format);
    const fields = [];
    for (const line of lines) {
        if (!line.includes('|')) {
            const text = format(line);
            fields.at(-1)?.values.push(text.match(/^(.*?)\s+=\s+(.*)$/)?.slice(1) ?? ['', text]);
            continue;
        }
        const [meta, ...cells] = line.split('|').map(format);
        const [color, length] = meta.split(/\s+/);
        fields.push({
            color,
            cells: titles.map((_, i) => cells[i] ?? ''),
            values: [],
            name: (cells[0] ?? '').replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''),
            size: length !== undefined ? +length : cells.map(typeSize).find(Boolean),
        });
    }

    const refer = (text, at) => text.replace(/\[([^\]]+)\]/g, (match, name) => {
        let best = -1;
        fields.forEach((g, j) => {
            if (g.name === name && (best < 0 || Math.abs(j - at) < Math.abs(best - at))) best = j;
        });
        return best < 0 ? `<span class="error">${match}</span>` : `<span ${fill(fields[best].color)}>${name}</span>`;
    });

    const last = titles.length - 1;
    const cell = (f, at, text, i) => {
        if (i === 0) return `<span ${fill(f.color)}>${text}</span>`;
        if (i < last) return text;
        text = refer(text, at);
        if (!f.values.length) return text;
        const code = value => /^[\da-fx -]+$/i.test(value) ? `<code>${value}</code>` : value;
        const list = f.values.map(([value, meaning]) => `<dt>${code(value)}</dt><dd>${refer(meaning, at)}</dd>`).join('');
        const left = f.values.some(([value]) => /^[\da-f]{2}( [\da-f]{2})+$/i.test(value) || /^<code>[^<]*<\/code>$/.test(value));
        return `${text && `<div>${text}</div>`}<dl${left ? ' class="left"' : ''}>${list}</dl>`;
    };
    const header = `<tr>${titles.map(title => `<th>${title}</th>`).join('')}</tr>`;
    const body = fields.map((f, at) => `<tr>${f.cells.map((text, i) => `<td>${cell(f, at, text, i)}</td>`).join('')}</tr>`);
    el.replaceWith(Object.assign(el.ownerDocument.createElement('div'), {
        className: 'legend',
        innerHTML: `<table>${header}${body.join('')}</table>`,
    }));
    return fields;
}

function renderDump(el, fields) {
    const errors = [];
    let bytes = null;
    const digits = el.textContent.replace(/\s+/g, '');
    if (/^(?:[\da-f]{2})*$/i.test(digits)) {
        bytes = Uint8Array.from(digits.match(/../g) ?? [], pair => parseInt(pair, 16));
    } else {
        errors.push('the dump is not valid hex (a non-hex character, or an odd number of digits)');
    }
    if (!fields) errors.push('no legend directly after this dump');
    fields ??= [];
    if (!fields.length && bytes) fields = [{ color: '-', size: bytes.length }];

    const middles = fields.flatMap((f, index) => f.color === '...' && f.size === undefined ? [index] : []);
    if (middles.length > 1) errors.push('only one "..." without a length is allowed, it marks the variable middle');
    for (const f of fields) {
        if (f.size === undefined && f.color !== '...') errors.push(`"${f.name}" has no fixed size, add its length after the color`);
    }
    const middle = middles[0] ?? -1;

    const layout = (indexes, start) => indexes.map(index => {
        const span = { index, start, end: start + (fields[index].size ?? 0), skipped: fields[index].color === '...' };
        start = span.end;
        return span;
    });
    const all = fields.map((_, index) => index);
    let regions;
    if (middle < 0) {
        const spans = layout(all, 0);
        regions = [{ spans, min: 0, max: spans.at(-1)?.end ?? 0 }];
    } else {
        const tail = all.slice(middle + 1);
        const tailSize = tail.reduce((n, index) => n + (fields[index].size ?? 0), 0);
        regions = [
            { spans: layout(all.slice(0, middle), 0), min: 0, max: Infinity },
            { spans: layout(tail, -tailSize), min: -Infinity, max: 0 },
        ];
    }
    for (const region of regions) {
        const visible = new Set();
        for (const s of region.spans) {
            if (s.skipped || s.start === s.end) continue;
            for (let r = Math.floor(s.start / 16); r <= Math.floor((s.end - 1) / 16); r++) visible.add(r);
        }
        region.rows = [...visible].sort((a, b) => a - b);
        region.offsets = r => {
            const offsets = [];
            for (let o = Math.max(r * 16, region.min); o < Math.min(r * 16 + 16, region.max); o++) offsets.push(o);
            return offsets;
        };
    }
    const shown = regions.reduce((n, region) => n + region.rows.reduce((m, r) => m + region.offsets(r).length, 0), 0);
    if (bytes && shown !== bytes.length) {
        errors.push(`the visible rows hold ${shown} bytes, the dump has ${bytes.length}`);
    }
    bytes ??= new Uint8Array();

    const renderRow = (base, row) => {
        const runs = [];
        for (let i = 0; i < row.length; ) {
            let j = i + 1;
            while (j < row.length && row[j].field === row[i].field) j++;
            const wraps = [row[i].first ? null : 'wrap-l', row[j - 1].last ? null : 'wrap-r'].filter(Boolean);
            runs.push({ attr: fill(fields[row[i].field].color, ...wraps), bytes: row.slice(i, j).map(item => item.byte) });
            i = j;
        }
        const hexColumn = runs.map(r => `<span ${r.attr}>${r.bytes.map(hex).join(' ')}</span>`).join(' ');
        const textColumn = runs.map(r => `<span ${r.attr}>${esc(r.bytes.map(chr).join(''))}</span>`).join('');
        const padding = '   '.repeat(16 - row.length);
        const label = base < 0 ? '-' + hex(-base).padStart(7, '0') : hex(base).padStart(8, '0');
        return `${label}   <span class="bytes">${hexColumn}</span>${padding}   <span class="ascii">${textColumn}</span>`;
    };

    const gap = '........';
    const lines = [];
    let next = 0;
    regions.forEach((region, i) => {
        if (i > 0 && (region.rows.length || lines.length)) lines.push(gap);
        let previous = Number.isFinite(region.min) ? Math.floor(region.min / 16) - 1 : null;
        for (const r of region.rows) {
            if (previous !== null && r !== previous + 1) lines.push(gap);
            previous = r;
            const row = [];
            for (const offset of region.offsets(r)) {
                if (next >= bytes.length) break;
                const span = region.spans.find(s => s.start <= offset && offset < s.end);
                row.push({
                    field: span ? span.index : middle,
                    byte: bytes[next++],
                    first: !span || offset === span.start,
                    last: !span || offset === span.end - 1,
                });
            }
            if (row.length) lines.push(renderRow(r * 16, row));
        }
        if (Number.isFinite(region.max) && previous !== null && previous < Math.ceil(region.max / 16) - 1) lines.push(gap);
    });
    el.innerHTML = [...errors.map(e => `<span class="error">${esc(e)}</span>`), ...lines].join('\n');
}

export function renderSigs(document) {
    if (!document.querySelector('pre.info, pre.hexdump, pre.legend')) return;
    palette = new Map();
    const toc = document.querySelector('nav#toc ol');
    if (toc && !toc.children.length) {
        const headings = [...document.querySelectorAll('main h2[id]:not(#resources)')];
        toc.innerHTML = headings.map(h => `<li><a href="#${h.id}">${esc(h.textContent)}</a></li>`).join('');
        const count = document.createElement('span');
        count.className = 'count';
        count.textContent = headings.length;
        document.querySelector('nav#toc summary')?.append(' ', count);
    }
    for (const el of document.querySelectorAll('pre.info')) {
        renderInfo(el);
    }
    for (const el of document.querySelectorAll('pre.hexdump')) {
        const legend = el.nextElementSibling;
        renderDump(el, legend?.matches('pre.legend') ? renderLegend(legend) : null);
    }
    for (const el of document.querySelectorAll('pre.legend')) {
        renderLegend(el);
    }

    if (palette.size) {
        const style = document.createElement('style');
        style.textContent = [...palette.values()].join('');
        document.head.append(style);
    }

    const errors = [...document.querySelectorAll('.error')].map(el => {
        let block = el.closest('.hexdump, .legend');
        while (block && block.tagName !== 'H2') block = block.previousElementSibling;
        return `${block?.id ?? '?'}: ${el.textContent}`;
    });
    if (errors.length) throw new Error(`sigs: ${errors.length} error(s)\n${errors.join('\n')}`);
}
