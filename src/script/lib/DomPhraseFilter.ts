// Applies PhraseFilter to a page. Sentences are analyzed over a whole paragraph,
// even when it is split across several nodes (bold, links, italics...).
import PhraseFilter from './PhraseFilter';

interface Chunk {
  node: Text | null; // null: content that must not be modified, kept as context
  text: string;
  isProtected: boolean;
}

const IGNORED = 'script, style, noscript, template';
const PROTECTED = 'code, pre, [contenteditable]:not([contenteditable="false"])';
const OPAQUE = 'img, input, textarea, select, svg, video, audio, canvas, iframe';

export default class DomPhraseFilter {
  static clean(root: Node) {
    const element = root instanceof Element ? root : null;
    if (element && (element.closest(IGNORED) || element.closest(PROTECTED))) return;

    let paragraph: Chunk[] = [];
    const flush = () => {
      this.apply(paragraph);
      paragraph = [];
    };

    const walk = (parent: Node) => {
      for (const child of parent.childNodes) {
        if (child instanceof Text) {
          const whiteSpace = child.parentElement ? getComputedStyle(child.parentElement).whiteSpace : 'normal';
          const text = whiteSpace.startsWith('pre') ? child.data : child.data.replace(/[\r\n\t]/g, ' ');
          paragraph.push({ node: child, text, isProtected: false });
        } else if (child instanceof Element) {
          if (child.matches(IGNORED)) continue;
          if (child.shadowRoot) {
            flush();
            walk(child.shadowRoot);
            flush();
          }
          if (child.tagName === 'BR') {
            paragraph.push({ node: null, text: '\n', isProtected: false });
          } else if (child.matches(OPAQUE)) {
            paragraph.push({ node: null, text: 'x', isProtected: true });
          } else if (child.matches(PROTECTED)) {
            paragraph.push({ node: null, text: child.textContent || '', isProtected: true });
          } else if (this.isInline(child)) {
            walk(child);
          } else {
            flush();
            walk(child);
            flush();
          }
        }
      }
    };

    if (element?.shadowRoot) walk(element.shadowRoot);
    walk(root);
    flush();
  }

  // The paragraph (or block) containing this node
  static blockOf(node: Node): Node {
    let current: Node = node;
    while (current.parentNode && (!(current instanceof Element) || this.isInline(current))) {
      current = current.parentNode;
    }
    return current;
  }

  static isInline(element: Element): boolean {
    const display = getComputedStyle(element).display;
    return display === 'inline' || display === 'contents';
  }

  static apply(chunks: Chunk[]) {
    const ranges = PhraseFilter.ranges(chunks.map((chunk) => chunk.text).join(''));
    // From the end, so that earlier positions remain valid
    for (const [start, end] of ranges.reverse()) {
      let position = 0;
      const overlaps = chunks
        .map((chunk) => {
          const offset = position;
          position += chunk.text.length;
          return { chunk, from: Math.max(start - offset, 0), to: Math.min(end - offset, chunk.text.length) };
        })
        .filter(({ from, to }) => from < to);

      // A removal that would take away code or user input is dropped
      if (overlaps.some(({ chunk }) => chunk.isProtected)) continue;

      for (const { chunk, from, to } of overlaps) {
        if (chunk.node) chunk.node.deleteData(from, to - from);
      }
    }
  }
}
