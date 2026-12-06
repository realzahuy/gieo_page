import { Image } from '@tiptap/extension-image';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';

/**
 * Inline images stay in the text flow. A wrapped image floats to one side without changing
 * its position in the document, so the same editing commands work in either layout.
 */
export const EditorImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      wrap: {
        default: null,
        parseHTML: (element) => {
          const wrap = element.getAttribute('data-image-wrap');
          return wrap === 'left' || wrap === 'right' ? wrap : null;
        },
        renderHTML: ({ wrap }) => (wrap ? { 'data-image-wrap': wrap } : {}),
      },
    };
  },

  addNodeView() {
    const createView = this.parent?.();
    if (!createView) return null;

    return (props) => {
      const view = createView(props);
      const update = view.update?.bind(view);
      const image = (view.dom as HTMLElement).querySelector('img');
      if (!update || !image) return view;

      // A click on a floating image can resolve to the surrounding text in ProseMirror.
      image.addEventListener('click', (event) => {
        if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
        const position = props.getPos();
        if (position !== undefined) props.editor.chain().setNodeSelection(position).focus().run();
      });

      // Tiptap applies dimensions at mount and during a drag. Keep them in sync on undo/redo.
      view.update = (node, decorations, innerDecorations) => {
        if (!update(node, decorations, innerDecorations)) return false;
        image.style.width = node.attrs.width ? node.attrs.width + 'px' : '';
        image.style.height = node.attrs.height ? node.attrs.height + 'px' : '';
        return true;
      };
      return view;
    };
  },

  addKeyboardShortcuts() {
    const { editor, type } = this;
    const moveCaret = (edge: 'from' | 'to') => () => {
      const { selection, doc, tr } = editor.state;
      if (!(selection instanceof NodeSelection) || selection.node.type !== type) return false;
      editor.view.dispatch(tr.setSelection(TextSelection.create(doc, selection[edge])));
      return true;
    };
    return { ArrowLeft: moveCaret('from'), ArrowRight: moveCaret('to') };
  },
}).configure({
  inline: true,
  resize: {
    enabled: true,
    directions: [
      'top-left',
      'top',
      'top-right',
      'right',
      'bottom-right',
      'bottom',
      'bottom-left',
      'left',
    ],
    minWidth: 32,
    minHeight: 32,
    alwaysPreserveAspectRatio: true,
  },
});
