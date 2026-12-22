// A change event may run between pointerdown on the next field and its
// click. Keep matching form controls alive so focus and tab order survive
// validation, dependent values and the autosave status updating.
export function patchFields(current: Element, updated: Element) {
  const before = Array.from(current.childNodes)
  const after = Array.from(updated.childNodes)
  for (const [i, node] of after.entries()) {
    const old = before[i]
    if (!old) current.append(node)
    else if (old.nodeName !== node.nodeName) old.replaceWith(node)
    else if (old instanceof Element && node instanceof Element) {
      if (old.getAttribute('data-field') !== node.getAttribute('data-field')) {
        old.replaceWith(node)
        continue
      }
      if (!old.isEqualNode(node)) {
        for (const name of old.getAttributeNames()) if (!node.hasAttribute(name)) old.removeAttribute(name)
        for (const name of node.getAttributeNames()) {
          const value = node.getAttribute(name)!
          if (old.getAttribute(name) !== value) old.setAttribute(name, value)
        }
        patchFields(old, node)
      }
      if (old instanceof HTMLInputElement && node instanceof HTMLInputElement && old.value !== node.value)
        old.value = node.value
      if (old instanceof HTMLSelectElement && node instanceof HTMLSelectElement) {
        const index = Array.from(old.options).findIndex((opt) => opt.hasAttribute('selected'))
        old.selectedIndex = Math.max(0, index)
      }
    } else if (old.textContent !== node.textContent) old.textContent = node.textContent
  }
  for (const node of before.slice(after.length)) node.remove()
}
