'use strict';

/* ==========================================================================
   Mayar Tech Chef — Main JavaScript
   Features: Nav, Cart, Filters, Counters, Form, Animations, Scroll
   ========================================================================== */

const API_URL = 'backend.php';

document.addEventListener('DOMContentLoaded', () => {
    initNavbar();
    initSmoothScroll();
    initMenuFilter();
    initCart();
    loadMenu();
    initAnimatedCounters();
    initContactForm();
    initScrollReveal();
    initOrderNow();
    initBackToTop();
    initSpecialDeal();
});

/* ---------- Shopping Cart State ---------- */
const cart = [];

/* ==========================================================================
   API Helper
   ========================================================================== */
async function apiRequest(action, options = {}) {
    const url = `${API_URL}?action=${action}`;
    const fetchOptions = {
        method: options.method || 'GET',
        headers: { 'Content-Type': 'application/json' },
    };

    if (options.body) {
        fetchOptions.body = JSON.stringify(options.body);
    }

    const response = await fetch(url, fetchOptions);
    const data = await response.json();

    if (!response.ok && !data.message) {
        throw new Error('Network error. Please try again.');
    }

    return data;
}

/* ==========================================================================
   Menu — Load from backend
   ========================================================================== */
async function loadMenu() {
    const menuGrid = document.getElementById('menu-grid');
    if (!menuGrid) return;

    try {
        const result = await apiRequest('get_menu');

        if (!result.success || !result.data || result.data.length === 0) {
            return;
        }

        menuGrid.innerHTML = result.data.map(item => `
            <article class="food-card reveal" data-category="${item.category}" data-id="${item.id}" data-name="${item.name}" data-price="${item.price}" data-image="${item.image}">
                <div class="food-card__image">
                    <img src="${item.image}" alt="${item.name}" loading="lazy">
                </div>
                <div class="food-card__body">
                    <h3 class="food-card__name">${item.name}</h3>
                    <p class="food-card__desc">${item.description}</p>
                    <div class="food-card__footer">
                        <div class="food-card__meta">
                            <span class="food-card__price">$${parseFloat(item.price).toFixed(2)}</span>
                            <span class="food-card__rating">★ ${parseFloat(item.rating).toFixed(1)}</span>
                        </div>
                        <button class="btn btn--sm btn--primary add-to-cart">Add to Cart</button>
                    </div>
                </div>
            </article>
        `).join('');

        initScrollReveal();
    } catch (err) {
        console.warn('Could not load menu from backend. Using static HTML fallback.', err);
    }
}

/* ==========================================================================
   1. Navbar — Sticky header, hamburger menu, active links
   ========================================================================== */
function initNavbar() {
    const header = document.getElementById('header');
    const navToggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');
    const navLinks = document.querySelectorAll('.nav__link');

    window.addEventListener('scroll', () => {
        header.classList.toggle('scrolled', window.scrollY > 50);
        updateActiveNavLink();
    });

    navToggle.addEventListener('click', () => {
        navToggle.classList.toggle('active');
        navMenu.classList.toggle('active');
        document.body.style.overflow = navMenu.classList.contains('active') ? 'hidden' : '';
    });

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navToggle.classList.remove('active');
            navMenu.classList.remove('active');
            document.body.style.overflow = '';
        });
    });
}

function updateActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav__link');

    let current = '';
    sections.forEach(section => {
        const top = section.offsetTop - 100;
        if (window.scrollY >= top) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
    });
}

/* ==========================================================================
   2. Smooth Scrolling
   ========================================================================== */
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', (e) => {
            const targetId = anchor.getAttribute('href');
            if (targetId === '#') return;

            const target = document.querySelector(targetId);
            if (!target) return;

            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth' });
        });
    });
}

/* ==========================================================================
   3. Menu Category Filtering
   ========================================================================== */
function initMenuFilter() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    const menuGrid = document.getElementById('menu-grid');

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const category = btn.dataset.category;

            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            menuGrid.querySelectorAll('.food-card').forEach(card => {
                const cardCategory = card.dataset.category;
                const show = category === 'all' || cardCategory === category;
                card.classList.toggle('hidden', !show);
            });
        });
    });
}

/* ==========================================================================
   4–7. Shopping Cart — Add, remove, quantity, total
   ========================================================================== */
function initCart() {
    const cartBtn = document.getElementById('cart-btn');
    const cartOverlay = document.getElementById('cart-overlay');
    const cartClose = document.getElementById('cart-close');
    const checkoutBtn = document.getElementById('checkout-btn');
    const menuGrid = document.getElementById('menu-grid');

    cartBtn.addEventListener('click', openCart);
    cartOverlay.addEventListener('click', closeCart);
    cartClose.addEventListener('click', closeCart);

    menuGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.add-to-cart');
        if (!btn) return;

        const card = btn.closest('.food-card');
        addToCart({
            id: card.dataset.id,
            name: card.dataset.name,
            price: parseFloat(card.dataset.price),
            image: card.dataset.image
        });
        showToast(`${card.dataset.name} added to cart!`);
    });

    checkoutBtn.addEventListener('click', () => {
        if (cart.length === 0) {
            showToast('Your cart is empty!');
            return;
        }
        showCheckoutForm();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeCart();
            closeCheckoutForm();
        }
    });
}

function openCart() {
    document.getElementById('cart-panel').classList.add('active');
    document.getElementById('cart-overlay').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeCart() {
    document.getElementById('cart-panel').classList.remove('active');
    document.getElementById('cart-overlay').classList.remove('active');
    document.body.style.overflow = '';
}

function addToCart(item) {
    const existing = cart.find(i => i.id === item.id);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ ...item, qty: 1 });
    }
    renderCart();
}

function removeFromCart(id) {
    const index = cart.findIndex(i => i.id === id);
    if (index > -1) cart.splice(index, 1);
    renderCart();
}

function updateQuantity(id, change) {
    const item = cart.find(i => i.id === id);
    if (!item) return;

    item.qty += change;
    if (item.qty <= 0) {
        removeFromCart(id);
    } else {
        renderCart();
    }
}

function renderCart() {
    const cartItems = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');
    const cartCount = document.getElementById('cart-count');

    const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    cartCount.textContent = totalItems;
    cartTotal.textContent = `$${totalPrice.toFixed(2)}`;

    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="cart-panel__empty">Your cart is empty</p>';
        return;
    }

    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item" data-id="${item.id}">
            <div class="cart-item__image">
                <img src="${item.image}" alt="${item.name}">
            </div>
            <div class="cart-item__info">
                <p class="cart-item__name">${item.name}</p>
                <p class="cart-item__price">$${(item.price * item.qty).toFixed(2)}</p>
                <div class="cart-item__controls">
                    <button class="qty-btn" data-action="decrease" data-id="${item.id}" aria-label="Decrease quantity">−</button>
                    <span class="cart-item__qty">${item.qty}</span>
                    <button class="qty-btn" data-action="increase" data-id="${item.id}" aria-label="Increase quantity">+</button>
                    <button class="cart-item__remove" data-action="remove" data-id="${item.id}">Remove</button>
                </div>
            </div>
        </div>
    `).join('');

    cartItems.querySelectorAll('[data-action]').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            const action = btn.dataset.action;
            if (action === 'increase') updateQuantity(id, 1);
            else if (action === 'decrease') updateQuantity(id, -1);
            else if (action === 'remove') removeFromCart(id);
        });
    });
}

/* ==========================================================================
   Checkout — Customer form & backend order
   ========================================================================== */
function showCheckoutForm() {
    let overlay = document.getElementById('checkout-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'checkout-overlay';
        overlay.className = 'cart-overlay active';
        overlay.innerHTML = `
            <div class="checkout-modal" id="checkout-modal">
                <div class="checkout-modal__header">
                    <h2>Complete Your Order</h2>
                    <button class="cart-panel__close" id="checkout-close" aria-label="Close checkout">&times;</button>
                </div>
                <form class="contact__form" id="checkout-form" novalidate>
                    <div class="form-group">
                        <label for="checkout-name">Name</label>
                        <input type="text" id="checkout-name" name="customer_name" placeholder="Your full name" required>
                        <span class="form-error" id="checkout-name-error"></span>
                    </div>
                    <div class="form-group">
                        <label for="checkout-email">Email</label>
                        <input type="email" id="checkout-email" name="customer_email" placeholder="your@email.com" required>
                        <span class="form-error" id="checkout-email-error"></span>
                    </div>
                    <div class="form-group">
                        <label for="checkout-phone">Phone</label>
                        <input type="tel" id="checkout-phone" name="customer_phone" placeholder="+1 (555) 000-0000" required>
                        <span class="form-error" id="checkout-phone-error"></span>
                    </div>
                    <button type="submit" class="btn btn--primary btn--full" id="place-order-btn">Place Order</button>
                </form>
            </div>
        `;
        document.body.appendChild(overlay);

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeCheckoutForm();
        });
        document.getElementById('checkout-close').addEventListener('click', closeCheckoutForm);
        document.getElementById('checkout-form').addEventListener('submit', handleCheckoutSubmit);
    } else {
        overlay.classList.add('active');
    }
}

function closeCheckoutForm() {
    const overlay = document.getElementById('checkout-overlay');
    if (overlay) overlay.classList.remove('active');
}

async function handleCheckoutSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('checkout-name');
    const email = document.getElementById('checkout-email');
    const phone = document.getElementById('checkout-phone');
    const placeBtn = document.getElementById('place-order-btn');

    let valid = true;
    clearCheckoutErrors();

    if (name.value.trim().length < 2) {
        setCheckoutError(name, 'Please enter your full name.');
        valid = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
        setCheckoutError(email, 'Please enter a valid email address.');
        valid = false;
    }
    if (!/^[\d\s\-+()]{7,20}$/.test(phone.value.trim())) {
        setCheckoutError(phone, 'Please enter a valid phone number.');
        valid = false;
    }
    if (!valid) return;

    placeBtn.disabled = true;
    placeBtn.textContent = 'Placing Order...';

    try {
        const result = await apiRequest('add_order', {
            method: 'POST',
            body: {
                customer_name: name.value.trim(),
                customer_email: email.value.trim(),
                customer_phone: phone.value.trim(),
                items: cart.map(item => ({
                    menu_item_id: parseInt(item.id, 10),
                    quantity: item.qty
                }))
            }
        });

        if (result.success) {
            const total = result.data.total_price.toFixed(2);
            const orderId = result.data.order_id;
            showToast(`Order #${orderId} placed! Total: $${total}. Thank you!`);
            cart.length = 0;
            renderCart();
            closeCheckoutForm();
            closeCart();
            document.getElementById('checkout-form').reset();
        } else {
            showToast(result.message || 'Failed to place order.');
        }
    } catch (err) {
        showToast('Could not connect to server. Is XAMPP running?');
    } finally {
        placeBtn.disabled = false;
        placeBtn.textContent = 'Place Order';
    }
}

function setCheckoutError(field, msg) {
    field.classList.add('error');
    const errorEl = document.getElementById(`${field.id}-error`);
    if (errorEl) errorEl.textContent = msg;
}

function clearCheckoutErrors() {
    ['checkout-name', 'checkout-email', 'checkout-phone'].forEach(id => {
        const field = document.getElementById(id);
        if (field) field.classList.remove('error');
        const errorEl = document.getElementById(`${id}-error`);
        if (errorEl) errorEl.textContent = '';
    });
}

/* ==========================================================================
   8. Animated Counters (About section)
   ========================================================================== */
function initAnimatedCounters() {
    const stats = document.querySelectorAll('.stat__number');
    let animated = false;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !animated) {
                animated = true;
                stats.forEach(stat => animateCounter(stat));
            }
        });
    }, { threshold: 0.3 });

    const aboutSection = document.getElementById('about');
    if (aboutSection) observer.observe(aboutSection);
}

function animateCounter(element) {
    const target = parseInt(element.dataset.target, 10);
    const suffix = element.dataset.suffix || '';
    const duration = 2000;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.floor(eased * target);

        element.textContent = current + suffix;

        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            element.textContent = target + suffix;
        }
    }

    requestAnimationFrame(update);
}

/* ==========================================================================
   9–10. Contact Form Validation & Backend Submission
   ========================================================================== */
function initContactForm() {
    const form = document.getElementById('contact-form');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!validateForm()) return;

        const submitBtn = form.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';

        try {
            const result = await apiRequest('send_message', {
                method: 'POST',
                body: {
                    name: document.getElementById('name').value.trim(),
                    email: document.getElementById('email').value.trim(),
                    phone: document.getElementById('phone').value.trim(),
                    message: document.getElementById('message').value.trim()
                }
            });

            if (result.success) {
                form.reset();
                clearErrors();
                showToast(result.message || 'Message sent successfully!');
            } else {
                showToast(result.message || 'Failed to send message.');
            }
        } catch (err) {
            showToast('Could not connect to server. Is XAMPP running?');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Send Message';
        }
    });

    form.querySelectorAll('input, textarea').forEach(field => {
        field.addEventListener('input', () => {
            field.classList.remove('error');
            const errorEl = document.getElementById(`${field.id}-error`);
            if (errorEl) errorEl.textContent = '';
        });
    });
}

function validateForm() {
    let valid = true;
    clearErrors();

    const name = document.getElementById('name');
    const email = document.getElementById('email');
    const phone = document.getElementById('phone');
    const message = document.getElementById('message');

    if (name.value.trim().length < 2) {
        setError(name, 'Please enter your full name (at least 2 characters).');
        valid = false;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.value.trim())) {
        setError(email, 'Please enter a valid email address.');
        valid = false;
    }

    const phonePattern = /^[\d\s\-+()]{7,20}$/;
    if (!phonePattern.test(phone.value.trim())) {
        setError(phone, 'Please enter a valid phone number.');
        valid = false;
    }

    if (message.value.trim().length < 10) {
        setError(message, 'Message must be at least 10 characters.');
        valid = false;
    }

    return valid;
}

function setError(field, msg) {
    field.classList.add('error');
    const errorEl = document.getElementById(`${field.id}-error`);
    if (errorEl) errorEl.textContent = msg;
}

function clearErrors() {
    document.querySelectorAll('.form-error').forEach(el => el.textContent = '');
    document.querySelectorAll('.form-group input, .form-group textarea').forEach(el => {
        el.classList.remove('error');
    });
}

/* ==========================================================================
   11. Scroll Reveal Animations
   ========================================================================== */
function initScrollReveal() {
    const reveals = document.querySelectorAll('.reveal:not(.visible)');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    reveals.forEach(el => observer.observe(el));
}

/* ==========================================================================
   12. Order Now Button Interaction
   ========================================================================== */
function initOrderNow() {
    document.querySelectorAll('[data-order-now]').forEach(btn => {
        btn.addEventListener('click', () => {
            const menuSection = document.getElementById('menu');
            menuSection.scrollIntoView({ behavior: 'smooth' });

            setTimeout(() => {
                menuSection.style.transition = 'box-shadow 0.5s ease';
                menuSection.style.boxShadow = 'inset 0 0 60px rgba(78, 205, 196, 0.08)';
                setTimeout(() => {
                    menuSection.style.boxShadow = 'none';
                }, 1500);
            }, 600);
        });
    });
}

/* ==========================================================================
   13. Back to Top Button
   ========================================================================== */
function initBackToTop() {
    const btn = document.getElementById('back-to-top');

    window.addEventListener('scroll', () => {
        btn.classList.toggle('visible', window.scrollY > 500);
    });

    btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

/* ==========================================================================
   Special Deal — Add combo to cart (menu item ID 9 in database)
   ========================================================================== */
function initSpecialDeal() {
    const dealBtn = document.getElementById('deal-btn');

    dealBtn.addEventListener('click', () => {
        addToCart({
            id: '9',
            name: 'Tech Burger Combo',
            price: 19.99,
            image: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=400&h=300&fit=crop&q=80'
        });
        showToast('Tech Burger Combo added to cart!');
        openCart();
    });
}

/* ==========================================================================
   Toast Notification Utility
   ========================================================================== */
let toastTimeout;

function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');

    toastMessage.textContent = message;
    toast.classList.add('show');

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}
