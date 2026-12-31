// A region needs a tab stop only while keyboard users can scroll its contents.
export function scrollFocus(node: HTMLElement | null) {
  if (!node) return
  const update = () => {
    const overflow = node.scrollHeight > node.clientHeight || node.scrollWidth > node.clientWidth
    if (overflow) node.tabIndex = 0
    else node.removeAttribute('tabindex')
  }
  const size = new ResizeObserver(update)
  const content = new MutationObserver(update)
  size.observe(node)
  content.observe(node, { childList: true, subtree: true, characterData: true })
  update()
  return () => {
    size.disconnect()
    content.disconnect()
  }
}
