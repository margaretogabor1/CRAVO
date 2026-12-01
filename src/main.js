import './style.css'

import {
  createIcons,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CakeSlice,
  ChefHat,
  Clock3,
  CupSoda,
  Drumstick,
  Flame,
  Heart,
  Menu,
  Minus,
  MousePointerClick,
  Plus,
  Search,
  Sandwich,
  ShoppingBag,
  Star,
  Truck,
  Trash2,
  Utensils,
  User,
  X,
} from 'lucide'

const icons = {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CakeSlice,
  ChefHat,
  Clock3,
  CupSoda,
  Drumstick,
  Flame,
  Heart,
  Menu,
  Minus,
  MousePointerClick,
  Plus,
  Search,
  Sandwich,
  ShoppingBag,
  Star,
  Truck,
  Trash2,
  Utensils,
  User,
  X,
}

createIcons({
  icons,
})

const menuToggle = document.querySelector('#mobile-menu-toggle')
const mobileNavigation = document.querySelector('#mobile-navigation')

function setMobileMenuOpen(isOpen) {
  mobileNavigation.classList.toggle('hidden', !isOpen)
  menuToggle.setAttribute('aria-expanded', String(isOpen))
  menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu')
  menuToggle.innerHTML = `<i data-lucide="${isOpen ? 'x' : 'menu'}" class="size-5" aria-hidden="true"></i>`
  createIcons({ icons })
}

menuToggle.addEventListener('click', () => {
  setMobileMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true')
})

mobileNavigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMobileMenuOpen(false)
})

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    setMobileMenuOpen(false)
    menuToggle.focus()
  }
})

window.matchMedia('(min-width: 768px)').addEventListener('change', (event) => {
  if (event.matches) setMobileMenuOpen(false)
})

const menuCards = [...document.querySelectorAll('[data-menu-category]')]
const menuFilters = [...document.querySelectorAll('[data-filter]')]

function filterMenu(category) {
  menuCards.forEach((card) => {
    card.hidden = category !== 'all' && card.dataset.menuCategory !== category
  })

  menuFilters.forEach((filter) => {
    const isActive = filter.dataset.filter === category
    filter.setAttribute('aria-pressed', String(isActive))
    filter.classList.toggle('bg-[#f5a623]', isActive)
    filter.classList.toggle('text-[#21180c]', isActive)
    filter.classList.toggle('border', !isActive)
    filter.classList.toggle('border-white/15', !isActive)
    filter.classList.toggle('text-white/70', !isActive)
  })
}

menuFilters.forEach((filter) => {
  filter.addEventListener('click', () => filterMenu(filter.dataset.filter))
})

document.querySelectorAll('[data-category-link]').forEach((link) => {
  link.addEventListener('click', () => {
    filterMenu(link.dataset.categoryLink)
  })
})

const cart = new Map()
const cartStorageKey = 'cravo-cart-v1'
const superComboComponents = [
  'Classic Burger',
  'Golden Fries',
  'Chocolate Milkshake',
  'Chocolate Cake',
]
let feedbackTimeout
let cartIsOpen = false
let cartTrigger = null
let cartCloseTimeout
const cartCountLabel = document.querySelector('#cart-count')
const cartLink = document.querySelector('#cart-link')
const cartFeedback = document.createElement('p')
const cartDrawer = document.querySelector('#cart-drawer')
const cartOverlay = document.querySelector('#cart-overlay')
const cartItemsContainer = document.querySelector('#cart-items')
const cartItemCount = document.querySelector('#cart-item-count')
const cartSubtotalLabel = document.querySelector('#cart-subtotal')
const cartTotalLabel = document.querySelector('#cart-total')
const checkoutButton = document.querySelector('#checkout-button')
const checkoutMessage = document.querySelector('#checkout-message')
const cartCloseButton = document.querySelector('#cart-close')

cartFeedback.className = 'fixed bottom-4 left-4 z-50 max-w-[calc(100%-2rem)] translate-y-3 rounded-xl border border-white/10 bg-[#17212d] px-4 py-3 text-sm text-white opacity-0 shadow-xl shadow-black/30 transition duration-200 sm:bottom-6 sm:left-6'
cartFeedback.setAttribute('role', 'status')
cartFeedback.setAttribute('aria-live', 'polite')
document.body.append(cartFeedback)

function formatCurrency(amount) {
  return String.fromCharCode(8358) + amount.toLocaleString('en-NG')
}

function escapeHtml(value) {
  const element = document.createElement('span')
  element.textContent = value
  return element.innerHTML
}

function getCartQuantity() {
  return [...cart.values()].reduce((total, item) => total + item.quantity, 0)
}

function getCartSubtotal() {
  return [...cart.values()].reduce((total, item) => total + item.price * item.quantity, 0)
}

function saveCartToStorage() {
  try {
    const savedCart = {
      version: 1,
      items: [...cart.values()],
    }

    window.localStorage.setItem(cartStorageKey, JSON.stringify(savedCart))
  } catch (error) {
    console.warn('CRAVO could not save the cart in this browser.', error)
  }
}

function normalizeStoredCartItem(item) {
  if (!item || typeof item.name !== 'string' || !item.name.trim()) return null
  if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) return null

  if (item.name === 'Super Combo') {
    return {
      name: 'Super Combo',
      price: 12000,
      quantity: item.quantity,
      image: '/images/food/combo-banner.png',
      imageAlt: 'The CRAVO Super Combo bundle',
      components: [...superComboComponents],
    }
  }

  if (!Number.isFinite(item.price) || item.price <= 0) return null
  if (typeof item.image !== 'string' || !item.image.startsWith('/images/')) return null
  if (typeof item.imageAlt !== 'string') return null
  if (!Array.isArray(item.components) || !item.components.every((component) => typeof component === 'string')) return null

  return {
    name: item.name,
    price: item.price,
    quantity: item.quantity,
    image: item.image,
    imageAlt: item.imageAlt,
    components: item.components,
  }
}

function restoreCartFromStorage() {
  let storedValue

  try {
    storedValue = window.localStorage.getItem(cartStorageKey)
  } catch (error) {
    console.warn('CRAVO could not access this browser’s saved cart.', error)
    return
  }

  if (!storedValue) return

  try {
    const savedCart = JSON.parse(storedValue)
    if (savedCart?.version !== 1 || !Array.isArray(savedCart.items)) {
      throw new TypeError('Saved cart has an unsupported format.')
    }

    cart.clear()
    savedCart.items.forEach((item) => {
      const normalizedItem = normalizeStoredCartItem(item)
      if (normalizedItem) cart.set(normalizedItem.name, normalizedItem)
    })
  } catch (error) {
    cart.clear()
    try {
      window.localStorage.removeItem(cartStorageKey)
    } catch (storageError) {
      console.warn('CRAVO could not clear invalid saved cart data.', storageError)
    }
    console.warn('CRAVO ignored invalid saved cart data.', error)
  }
}

function renderCart() {
  saveCartToStorage()

  const items = [...cart.values()]
  const quantity = getCartQuantity()
  const subtotal = getCartSubtotal()

  cartCountLabel.textContent = String(quantity)
  cartCountLabel.classList.toggle('hidden', quantity === 0)
  cartItemCount.textContent = `(${quantity})`
  cartSubtotalLabel.textContent = formatCurrency(subtotal)
  cartTotalLabel.textContent = formatCurrency(subtotal)
  cartLink.setAttribute(
    'aria-label',
    `Open shopping cart, ${quantity} ${quantity === 1 ? 'item' : 'items'}, total ${formatCurrency(subtotal)}`,
  )
  checkoutButton.disabled = items.length === 0

  if (items.length === 0) {
    cartItemsContainer.innerHTML = '<div class="flex h-full min-h-56 flex-col items-center justify-center text-center"><i data-lucide="shopping-bag" class="size-10 text-[#f5a623]" aria-hidden="true"></i><h3 class="mt-4 text-lg font-extrabold">Your cart is empty</h3><p class="mt-2 max-w-xs text-sm leading-6 text-white/55">Add a CRAVO favourite and it will show up here.</p></div>'
  } else {
    cartItemsContainer.innerHTML = items.map((item) => {
      const name = escapeHtml(item.name)
      const key = encodeURIComponent(item.name)
      const image = escapeHtml(item.image)
      const imageAlt = escapeHtml(item.imageAlt)
      const components = item.components.length
        ? `<ul class="mt-2 list-inside list-disc space-y-1 text-xs text-white/50" aria-label="Included in ${name}">${item.components.map((component) => `<li>${escapeHtml(component)}</li>`).join('')}</ul>`
        : ''

      return `<article class="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-3 sm:gap-4 sm:p-4"><img class="size-20 shrink-0 rounded-xl object-cover sm:size-24" src="${image}" alt="${imageAlt}" loading="lazy"><div class="min-w-0 flex-1"><div class="flex items-start justify-between gap-2"><div class="min-w-0"><h3 class="truncate text-sm font-extrabold sm:text-base">${name}</h3><p class="mt-1 text-xs text-white/55">Unit price: ${formatCurrency(item.price)}</p></div><button class="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-[#ffc15a] focus-visible:outline-2 focus-visible:outline-[#f5a623]" type="button" data-cart-action="remove" data-product-key="${key}" aria-label="Remove ${name} from cart"><i data-lucide="trash-2" class="size-4" aria-hidden="true"></i></button></div>${components}<div class="mt-3 flex flex-wrap items-center justify-between gap-3"><div class="inline-flex items-center rounded-full border border-white/10"><button class="inline-flex size-9 items-center justify-center rounded-l-full text-white/75 transition hover:bg-white/10 hover:text-[#ffc15a] focus-visible:outline-2 focus-visible:outline-[#f5a623]" type="button" data-cart-action="decrease" data-product-key="${key}" aria-label="Decrease quantity of ${name}"><i data-lucide="minus" class="size-4" aria-hidden="true"></i></button><span class="min-w-9 text-center text-sm font-bold tabular-nums" aria-label="Quantity">${item.quantity}</span><button class="inline-flex size-9 items-center justify-center rounded-r-full text-white/75 transition hover:bg-white/10 hover:text-[#ffc15a] focus-visible:outline-2 focus-visible:outline-[#f5a623]" type="button" data-cart-action="increase" data-product-key="${key}" aria-label="Increase quantity of ${name}"><i data-lucide="plus" class="size-4" aria-hidden="true"></i></button></div><p class="text-sm font-extrabold text-[#ffc15a]">${formatCurrency(item.price * item.quantity)}</p></div></div></article>`
    }).join('')
  }

  createIcons({ icons })
}

function openCart() {
  window.clearTimeout(cartCloseTimeout)
  if (menuToggle.getAttribute('aria-expanded') === 'true') setMobileMenuOpen(false)
  cartTrigger = cartLink
  cartIsOpen = true
  cartOverlay.hidden = false
  cartDrawer.hidden = false
  cartDrawer.style.display = 'flex'
  cartDrawer.setAttribute('aria-hidden', 'false')
  document.body.classList.add('overflow-hidden')

  requestAnimationFrame(() => {
    cartOverlay.classList.replace('opacity-0', 'opacity-100')
    cartDrawer.classList.replace('translate-x-full', 'translate-x-0')
  })

  cartCloseButton.focus()
}

function closeCart({ returnToMenu = false } = {}) {
  if (!cartIsOpen) return
  cartIsOpen = false
  cartDrawer.setAttribute('aria-hidden', 'true')
  cartOverlay.classList.replace('opacity-100', 'opacity-0')
  cartDrawer.classList.replace('translate-x-0', 'translate-x-full')
  document.body.classList.remove('overflow-hidden')
  window.clearTimeout(cartCloseTimeout)
  cartCloseTimeout = window.setTimeout(() => {
    cartDrawer.hidden = true
    cartDrawer.style.display = 'none'
    cartOverlay.hidden = true
    if (returnToMenu) {
      const menu = document.querySelector('#menu')
      menu.setAttribute('tabindex', '-1')
      menu.scrollIntoView({ behavior: 'smooth', block: 'start' })
      menu.focus({ preventScroll: true })
    } else {
      cartTrigger?.focus()
    }
  }, 300)
}

function addProductToCart(product, sourceButton) {
  const productName = product.dataset.productName
  const isSuperCombo = productName === 'Super Combo'
  const productPrice = isSuperCombo ? 12000 : Number(product.dataset.productPrice)
  const components = isSuperCombo
    ? [...superComboComponents]
    : product.dataset.productComponents?.split(', ') ?? []
  const imageElement = product.querySelector('img') ?? sourceButton.closest('article')?.querySelector('img')

  if (!productName || !Number.isFinite(productPrice) || !imageElement) return

  const existingItem = cart.get(productName)

  if (existingItem) {
    existingItem.quantity += 1
  } else {
    cart.set(productName, {
      name: productName,
      price: productPrice,
      quantity: 1,
      image: imageElement.getAttribute('src'),
      imageAlt: imageElement.getAttribute('alt') || productName,
      components,
    })
  }

  renderCart()
  const bundleNote = components.length
    ? ` Bundle includes ${components.join(', ')}; components are not charged separately.`
    : ''
  cartFeedback.textContent = `${productName} added to your cart for ${formatCurrency(productPrice)}.${bundleNote}`
  cartFeedback.classList.remove('translate-y-3', 'opacity-0')
  cartFeedback.classList.add('translate-y-0', 'opacity-100')
  window.clearTimeout(feedbackTimeout)
  feedbackTimeout = window.setTimeout(() => {
    cartFeedback.classList.add('translate-y-3', 'opacity-0')
    cartFeedback.classList.remove('translate-y-0', 'opacity-100')
  }, 3000)
}

cartItemsContainer.addEventListener('click', (event) => {
  const actionButton = event.target.closest('[data-cart-action]')
  if (!actionButton) return

  const productName = decodeURIComponent(actionButton.dataset.productKey)
  const item = cart.get(productName)
  if (!item) return

  if (actionButton.dataset.cartAction === 'increase') item.quantity += 1
  if (actionButton.dataset.cartAction === 'decrease') {
    if (item.quantity > 1) item.quantity -= 1
    else cart.delete(productName)
  }
  if (actionButton.dataset.cartAction === 'remove') cart.delete(productName)

  renderCart()
})

cartLink.addEventListener('click', openCart)
cartCloseButton.addEventListener('click', () => closeCart())
cartOverlay.addEventListener('click', () => closeCart())
document.querySelector('#continue-shopping').addEventListener('click', () => closeCart({ returnToMenu: true }))
checkoutButton.addEventListener('click', () => {
  checkoutMessage.textContent = 'Checkout is a frontend demo. Payment processing is not available yet.'
  checkoutMessage.classList.remove('hidden')
})

document.addEventListener('keydown', (event) => {
  if (!cartIsOpen) return
  if (event.key === 'Escape') {
    closeCart()
    return
  }
  if (event.key !== 'Tab') return

  const focusableElements = [...cartDrawer.querySelectorAll('button:not(:disabled)')]
  const firstElement = focusableElements[0]
  const lastElement = focusableElements.at(-1)

  if (event.shiftKey && document.activeElement === firstElement) {
    event.preventDefault()
    lastElement.focus()
  } else if (!event.shiftKey && document.activeElement === lastElement) {
    event.preventDefault()
    firstElement.focus()
  }
})

document.querySelectorAll('.add-to-cart').forEach((button) => {
  button.addEventListener('click', () => {
    const product = button.closest('[data-product-name]') ?? button
    addProductToCart(product, button)
  })
})

restoreCartFromStorage()
renderCart()
document.querySelector('#current-year').textContent = new Date().getFullYear()
